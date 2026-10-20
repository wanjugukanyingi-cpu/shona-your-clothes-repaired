CREATE TYPE public.app_role AS ENUM ('admin','staff');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL, role public.app_role NOT NULL, UNIQUE(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_roles ON public.user_roles FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
CREATE FUNCTION public.is_shona_staff() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role IN ('admin','staff')) $$;
CREATE TABLE public.provider_applications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), kind text NOT NULL CHECK(kind IN ('tailor','delivery')), name text NOT NULL, phone text, neighborhood text, checks jsonb NOT NULL DEFAULT '{}', status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')), reviewer_id uuid, reason text, reviewed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE ON public.provider_applications TO authenticated; GRANT ALL ON public.provider_applications TO service_role;
ALTER TABLE public.provider_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY staff_providers ON public.provider_applications TO authenticated USING(public.is_shona_staff()) WITH CHECK(public.is_shona_staff());
CREATE TABLE public.orders (id text PRIMARY KEY, user_id uuid NOT NULL, submission_key uuid NOT NULL, requested_tailor text NOT NULL, tailor_id uuid REFERENCES public.provider_applications(id), delivery_partner_id uuid REFERENCES public.provider_applications(id), service_type text NOT NULL DEFAULT 'repair', pickup_date timestamptz NOT NULL, delivery_date timestamptz NOT NULL, pickup_time text NOT NULL, delivery_time text NOT NULL, neighborhood text, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','picked_up','in_repair','out_for_delivery','delivered')), repair_cost integer NOT NULL, delivery_fee integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,submission_key));
GRANT SELECT ON public.orders TO authenticated; GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY orders_owner ON public.orders FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY orders_staff ON public.orders FOR SELECT TO authenticated USING(public.is_shona_staff());
CREATE TABLE public.order_garments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id text REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL, issue text NOT NULL, location text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '', image_path text NOT NULL);
GRANT SELECT ON public.order_garments TO authenticated; GRANT ALL ON public.order_garments TO service_role;
ALTER TABLE public.order_garments ENABLE ROW LEVEL SECURITY;
CREATE POLICY garment_read ON public.order_garments FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.orders o WHERE o.id=order_id AND (o.user_id=auth.uid() OR public.is_shona_staff())));
CREATE TABLE public.support_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id text REFERENCES public.orders(id) NOT NULL, user_id uuid NOT NULL, concern text NOT NULL, description text NOT NULL DEFAULT '', image_paths jsonb NOT NULL DEFAULT '[]', status text NOT NULL DEFAULT 'under_review' CHECK(status IN ('under_review','redo_approved','refund_approved','resolved')), reviewer_id uuid, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(order_id));
GRANT SELECT ON public.support_requests TO authenticated; GRANT ALL ON public.support_requests TO service_role;
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY support_read ON public.support_requests FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.is_shona_staff());
CREATE TABLE public.support_history (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), request_id uuid REFERENCES public.support_requests(id) NOT NULL, actor_id uuid NOT NULL, outcome text NOT NULL, reason text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.support_history TO authenticated; GRANT ALL ON public.support_history TO service_role;
ALTER TABLE public.support_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY support_history_read ON public.support_history FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.support_requests r WHERE r.id=request_id AND (r.user_id=auth.uid() OR public.is_shona_staff())));
CREATE UNIQUE INDEX one_refund_approval ON public.support_history(request_id) WHERE outcome='refund_approved';
CREATE TABLE public.notification_preferences (user_id uuid PRIMARY KEY, marketing_opt_in boolean NOT NULL DEFAULT false, consent_at timestamptz, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE ON public.notification_preferences TO authenticated; GRANT ALL ON public.notification_preferences TO service_role;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY preferences_owner ON public.notification_preferences TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
CREATE TABLE public.notification_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, event_key text NOT NULL UNIQUE, event_type text NOT NULL, status text NOT NULL DEFAULT 'awaiting_email_setup', attempts integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.notification_events TO authenticated; GRANT ALL ON public.notification_events TO service_role;
ALTER TABLE public.notification_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY notification_read ON public.notification_events FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.is_shona_staff());
CREATE FUNCTION public.create_shona_order(p_key uuid,p_data jsonb,p_garments jsonb) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE oid text; uid uuid:=auth.uid(); repair integer:=0; g jsonb; cost integer;
BEGIN
IF uid IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
SELECT id INTO oid FROM public.orders WHERE user_id=uid AND submission_key=p_key; IF oid IS NOT NULL THEN RETURN oid; END IF;
IF jsonb_array_length(p_garments) NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'Add 1 to 20 garments'; END IF;
IF (p_data->>'deliveryDate')::timestamptz <= (p_data->>'pickupDate')::timestamptz OR (p_data->>'pickupDate')::timestamptz < date_trunc('day',now()) THEN RAISE EXCEPTION 'Invalid schedule'; END IF;
IF p_data->>'pickupTime' NOT IN ('08:00','12:30','15:30','17:30') OR p_data->>'deliveryTime' NOT IN ('08:00','12:30','15:30','17:30') THEN RAISE EXCEPTION 'Select an available time'; END IF;
FOR g IN SELECT * FROM jsonb_array_elements(p_garments) LOOP
IF g->>'image_path' NOT LIKE uid::text||'/%' THEN RAISE EXCEPTION 'Invalid image owner'; END IF;
IF NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='garment-images' AND name=g->>'image_path') THEN RAISE EXCEPTION 'Image missing'; END IF;
cost:=CASE g->>'issue' WHEN 'Hem adjustment' THEN 300 WHEN 'Torn seam' THEN 350 WHEN 'Zip repair' THEN 450 WHEN 'Too loose' THEN 600 WHEN 'Too tight' THEN 600 WHEN 'Restyling' THEN 900 WHEN 'Button replacement' THEN 200 WHEN 'Other' THEN 400 ELSE NULL END;
IF cost IS NULL THEN RAISE EXCEPTION 'Invalid repair'; END IF; repair:=repair+cost;
END LOOP;
oid:='SH-'||floor(10000+random()*90000)::text;
INSERT INTO public.orders(id,user_id,submission_key,requested_tailor,service_type,pickup_date,delivery_date,pickup_time,delivery_time,repair_cost,delivery_fee) VALUES(oid,uid,p_key,p_data->>'tailorId',coalesce(p_data->>'serviceType','repair'),(p_data->>'pickupDate')::timestamptz,(p_data->>'deliveryDate')::timestamptz,p_data->>'pickupTime',p_data->>'deliveryTime',repair,200);
INSERT INTO public.order_garments(order_id,issue,location,notes,image_path) SELECT oid,g->>'issue',coalesce(g->>'location',''),coalesce(g->>'notes',''),g->>'image_path' FROM jsonb_array_elements(p_garments) g;
INSERT INTO public.notification_events(user_id,event_key,event_type) VALUES(uid,'booking:'||oid,'booking_requested'); RETURN oid;
END $$;
REVOKE ALL ON FUNCTION public.create_shona_order(uuid,jsonb,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.create_shona_order(uuid,jsonb,jsonb) TO authenticated;
CREATE FUNCTION public.submit_shona_support(p_order text,p_concern text,p_description text,p_images jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE rid uuid; uid uuid:=auth.uid(); image text;
BEGIN
IF NOT EXISTS(SELECT 1 FROM public.orders WHERE id=p_order AND user_id=uid) THEN RAISE EXCEPTION 'Order unavailable'; END IF;
IF p_concern NOT IN ('poor_finishing','incorrect_outcome','garment_damaged','wrong_fit','logistics_concern','other') THEN RAISE EXCEPTION 'Invalid concern'; END IF;
IF p_concern <> 'logistics_concern' AND jsonb_array_length(p_images)=0 THEN RAISE EXCEPTION 'Photos required'; END IF;
FOR image IN SELECT jsonb_array_elements_text(p_images) LOOP
IF image NOT LIKE uid::text||'/%' OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='garment-images' AND name=image) THEN RAISE EXCEPTION 'Invalid evidence'; END IF;
END LOOP;
SELECT id INTO rid FROM public.support_requests WHERE order_id=p_order AND user_id=uid; IF rid IS NOT NULL THEN RETURN rid; END IF;
INSERT INTO public.support_requests(order_id,user_id,concern,description,image_paths) VALUES(p_order,uid,p_concern,p_description,p_images) RETURNING id INTO rid;
INSERT INTO public.support_history(request_id,actor_id,outcome,reason) VALUES(rid,uid,'under_review','Customer requested support');
INSERT INTO public.notification_events(user_id,event_key,event_type) VALUES(uid,'support:'||rid,'support_requested'); RETURN rid;
END $$;
REVOKE ALL ON FUNCTION public.submit_shona_support(text,text,text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.submit_shona_support(text,text,text,jsonb) TO authenticated;
CREATE FUNCTION public.resolve_shona_support(p_request uuid,p_outcome text,p_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.support_requests;
BEGIN
IF NOT public.is_shona_staff() THEN RAISE EXCEPTION 'Forbidden'; END IF;
IF p_outcome='refund_approved' AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin approval required'; END IF;
IF p_outcome NOT IN ('redo_approved','refund_approved','resolved') OR length(trim(p_reason))<5 THEN RAISE EXCEPTION 'Decision and reason required'; END IF;
SELECT * INTO r FROM public.support_requests WHERE id=p_request FOR UPDATE;
IF r.id IS NULL OR r.status='resolved' OR r.status=p_outcome THEN RAISE EXCEPTION 'Decision already recorded or unavailable'; END IF;
INSERT INTO public.support_history(request_id,actor_id,outcome,reason) VALUES(p_request,auth.uid(),p_outcome,p_reason);
UPDATE public.support_requests SET status=p_outcome,reviewer_id=auth.uid() WHERE id=p_request;
INSERT INTO public.notification_events(user_id,event_key,event_type) VALUES(r.user_id,'decision:'||p_request||':'||p_outcome,'support_decision');
END $$;
REVOKE ALL ON FUNCTION public.resolve_shona_support(uuid,text,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.resolve_shona_support(uuid,text,text) TO authenticated;