ALTER TABLE public.orders ADD COLUMN workflow_stage text NOT NULL DEFAULT 'pending_collection', ADD COLUMN workflow_updated_at timestamptz NOT NULL DEFAULT now();
UPDATE public.orders o SET workflow_stage=CASE WHEN status='delivered' THEN 'completed' WHEN status='out_for_delivery' THEN 'out_for_delivery' WHEN status='in_repair' THEN 'repairing' WHEN EXISTS(SELECT 1 FROM public.delivery_tasks t WHERE t.order_id=o.id AND t.leg='pickup' AND t.state='completed') THEN 'at_fundi' WHEN status='picked_up' THEN 'collected' WHEN EXISTS(SELECT 1 FROM public.delivery_tasks t WHERE t.order_id=o.id AND t.leg='pickup' AND t.state='assigned') THEN 'pickup_assigned' ELSE 'pending_collection' END, workflow_updated_at=created_at;
ALTER TABLE public.orders ADD CONSTRAINT shona_workflow_stage CHECK(workflow_stage IN ('pending_collection','pickup_assigned','rider_to_customer','collected','at_fundi','receipt_confirmed','repairing','repair_complete','ready_dispatch','return_assigned','handed_to_rider','return_collected','out_for_delivery','completed'));
CREATE TABLE public.order_activity(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),order_id text NOT NULL REFERENCES public.orders(id),event_key text NOT NULL UNIQUE,stage text NOT NULL,actor_id uuid,actor_name text NOT NULL,actor_kind text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.order_activity TO authenticated; GRANT ALL ON public.order_activity TO service_role;
ALTER TABLE public.order_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY activity_participant ON public.order_activity FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.orders o WHERE o.id=order_id AND o.user_id=auth.uid()) OR public.shona_order_provider_access(order_id) OR public.is_shona_staff());
CREATE INDEX order_activity_timeline ON public.order_activity(order_id,created_at);
CREATE TABLE public.order_issues(id uuid PRIMARY KEY,order_id text NOT NULL REFERENCES public.orders(id),reporter_id uuid NOT NULL,reporter_name text NOT NULL,kind text NOT NULL CHECK(kind IN ('delay','failed_pickup','failed_delivery','other')),description text NOT NULL,state text NOT NULL DEFAULT 'open' CHECK(state IN ('open','resolved')),created_at timestamptz NOT NULL DEFAULT now(),resolved_at timestamptz,resolved_by uuid,resolution text);
GRANT SELECT ON public.order_issues TO authenticated; GRANT ALL ON public.order_issues TO service_role;
ALTER TABLE public.order_issues ENABLE ROW LEVEL SECURITY;
CREATE POLICY operational_issue_participant ON public.order_issues FOR SELECT TO authenticated USING(public.shona_order_provider_access(order_id) OR public.is_shona_staff());
CREATE INDEX order_issues_open ON public.order_issues(order_id,state);
CREATE FUNCTION public.shona_next_order_stage(p_stage text,p_action text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path='' AS $$ SELECT CASE
 WHEN p_action='pickup_assigned' AND p_stage IN ('pending_collection','pickup_assigned','rider_to_customer') THEN 'pickup_assigned'
 WHEN p_action='travel' AND p_stage='pickup_assigned' THEN 'rider_to_customer'
 WHEN p_action='pickup_collect' AND p_stage='rider_to_customer' THEN 'collected'
 WHEN p_action='pickup_complete' AND p_stage='collected' THEN 'at_fundi'
 WHEN p_action='receive' AND p_stage='at_fundi' THEN 'receipt_confirmed'
 WHEN p_action='repair' AND p_stage='receipt_confirmed' THEN 'repairing'
 WHEN p_action='finish' AND p_stage='repairing' THEN 'repair_complete'
 WHEN p_action='ready' AND p_stage='repair_complete' THEN 'ready_dispatch'
 WHEN p_action='return_assigned' AND p_stage IN ('ready_dispatch','return_assigned') THEN 'return_assigned'
 WHEN p_action='handover' AND p_stage='return_assigned' THEN 'handed_to_rider'
 WHEN p_action='return_collect' AND p_stage='handed_to_rider' THEN 'return_collected'
 WHEN p_action='depart' AND p_stage='return_collected' THEN 'out_for_delivery'
 WHEN p_action='return_complete' AND p_stage='out_for_delivery' THEN 'completed' ELSE NULL END $$;
REVOKE ALL ON FUNCTION public.shona_next_order_stage(text,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.shona_next_order_stage(text,text) TO authenticated,service_role;
CREATE FUNCTION public.shona_record_order_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n text; k text; a uuid:=auth.uid(); e uuid; u uuid;
BEGIN
IF TG_OP='UPDATE' AND NEW.workflow_stage IS NOT DISTINCT FROM OLD.workflow_stage THEN RETURN NEW; END IF;
SELECT p.name,p.kind INTO n,k FROM public.provider_applications p WHERE p.user_id=a AND (p.id=NEW.tailor_id OR p.id=NEW.delivery_partner_id) LIMIT 1;
IF n IS NULL THEN n:=CASE WHEN a IS NULL THEN 'Shona system' WHEN public.is_shona_staff() THEN 'Shona operations' ELSE coalesce(NEW.customer_name,'Customer') END; k:=CASE WHEN a IS NULL THEN 'system' WHEN public.is_shona_staff() THEN 'staff' ELSE 'customer' END; END IF;
INSERT INTO public.order_activity(order_id,event_key,stage,actor_id,actor_name,actor_kind) VALUES(NEW.id,'stage:'||NEW.id||':'||NEW.workflow_stage,NEW.workflow_stage,a,n,k) ON CONFLICT(event_key) DO NOTHING RETURNING id INTO e;
IF e IS NULL THEN RETURN NEW; END IF;
FOR u IN SELECT DISTINCT uid FROM (SELECT NEW.user_id uid UNION SELECT user_id FROM public.provider_applications WHERE id IN (NEW.tailor_id,NEW.delivery_partner_id) UNION SELECT user_id FROM public.user_roles WHERE role IN ('admin','staff')) q WHERE uid IS NOT NULL LOOP
INSERT INTO public.provider_alerts(user_id,event_key,title,order_id) VALUES(u,'activity:'||e||':'||u,replace(NEW.workflow_stage,'_',' ')||' · '||n,NEW.id) ON CONFLICT DO NOTHING;
END LOOP;
RETURN NEW;
END $$;
CREATE TRIGGER shared_order_activity AFTER INSERT OR UPDATE OF workflow_stage ON public.orders FOR EACH ROW EXECUTE FUNCTION public.shona_record_order_activity();
CREATE FUNCTION public.shona_assignment_stage() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE s text; nxt text;
BEGIN
IF NEW.state='assigned' AND (OLD.state IS DISTINCT FROM NEW.state OR OLD.rider_id IS DISTINCT FROM NEW.rider_id) THEN
SELECT workflow_stage INTO s FROM public.orders WHERE id=NEW.order_id FOR UPDATE;
nxt:=public.shona_next_order_stage(s,NEW.leg||'_assigned'); IF nxt IS NULL THEN RAISE EXCEPTION 'Delivery assignment is not available at this stage'; END IF;
UPDATE public.orders SET delivery_partner_id=NEW.rider_id,workflow_stage=nxt,workflow_updated_at=now() WHERE id=NEW.order_id;
END IF;
RETURN NEW;
END $$;
CREATE TRIGGER shared_delivery_assignment AFTER UPDATE OF state,rider_id ON public.delivery_tasks FOR EACH ROW EXECUTE FUNCTION public.shona_assignment_stage();
REVOKE ALL ON FUNCTION public.shona_record_order_activity(),public.shona_assignment_stage() FROM PUBLIC,anon,authenticated;
COMMENT ON COLUMN public.orders.workflow_stage IS 'Shared operational lifecycle. Existing status remains the coarse customer and reporting status; legacy history is not fabricated.';