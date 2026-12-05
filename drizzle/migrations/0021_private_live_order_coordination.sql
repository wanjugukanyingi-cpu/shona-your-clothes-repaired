CREATE TABLE public.order_communications(id uuid PRIMARY KEY,order_id text NOT NULL REFERENCES public.orders(id),sender_id uuid NOT NULL,sender_name text NOT NULL,body text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.order_communications TO authenticated; GRANT ALL ON public.order_communications TO service_role;
ALTER TABLE public.order_communications ENABLE ROW LEVEL SECURITY;
CREATE POLICY operational_messages ON public.order_communications FOR SELECT TO authenticated USING(public.shona_order_provider_access(order_id) OR public.is_shona_staff());
CREATE INDEX order_communications_timeline ON public.order_communications(order_id,created_at);
CREATE FUNCTION public.shona_notify_operations(p_order text,p_key text,p_title text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid;
BEGIN
FOR u IN SELECT DISTINCT uid FROM (SELECT p.user_id uid FROM public.provider_applications p JOIN public.orders o ON p.id IN(o.tailor_id,o.delivery_partner_id) WHERE o.id=p_order UNION SELECT user_id FROM public.user_roles WHERE role IN('admin','staff')) q WHERE uid IS NOT NULL LOOP
INSERT INTO public.provider_alerts(user_id,event_key,title,order_id) VALUES(u,p_key||':'||u,p_title,p_order) ON CONFLICT DO NOTHING;
END LOOP;
END $$;
CREATE FUNCTION public.shona_report_order_issue(p_id uuid,p_order text,p_kind text,p_description text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n text;
BEGIN
PERFORM 1 FROM public.orders WHERE id=p_order FOR UPDATE;
IF NOT FOUND OR NOT(public.shona_order_provider_access(p_order) OR public.is_shona_staff()) THEN RAISE EXCEPTION 'Assigned provider or staff access required'; END IF;
IF p_kind NOT IN ('delay','failed_pickup','failed_delivery','other') OR length(trim(coalesce(p_description,''))) NOT BETWEEN 5 AND 1000 THEN RAISE EXCEPTION 'Choose an issue and add details'; END IF;
IF EXISTS(SELECT 1 FROM public.order_issues WHERE id=p_id AND (reporter_id<>auth.uid() OR order_id<>p_order OR kind<>p_kind OR description<>trim(p_description))) THEN RAISE EXCEPTION 'Issue reference already used'; END IF;
SELECT p.name INTO n FROM public.provider_applications p JOIN public.orders o ON p.id IN(o.tailor_id,o.delivery_partner_id) WHERE o.id=p_order AND p.user_id=auth.uid() LIMIT 1;
INSERT INTO public.order_issues(id,order_id,reporter_id,reporter_name,kind,description) VALUES(p_id,p_order,auth.uid(),coalesce(n,'Shona operations'),p_kind,trim(p_description)) ON CONFLICT(id) DO NOTHING;
PERFORM public.shona_notify_operations(p_order,'issue:'||p_id,'Order issue: '||replace(p_kind,'_',' ')||' · '||coalesce(n,'Shona operations'));
END $$;
CREATE FUNCTION public.shona_resolve_order_issue(p_id uuid,p_resolution text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o text;
BEGIN
IF NOT public.is_shona_staff() OR length(trim(coalesce(p_resolution,''))) NOT BETWEEN 5 AND 1000 THEN RAISE EXCEPTION 'Staff access and resolution required'; END IF;
UPDATE public.order_issues SET state='resolved',resolved_at=now(),resolved_by=auth.uid(),resolution=trim(p_resolution) WHERE id=p_id AND state='open' RETURNING order_id INTO o;
IF o IS NOT NULL THEN PERFORM public.shona_notify_operations(o,'resolved:'||p_id,'Issue resolved · Shona operations');
ELSIF NOT EXISTS(SELECT 1 FROM public.order_issues WHERE id=p_id AND state='resolved') THEN RAISE EXCEPTION 'Issue not found'; END IF;
END $$;
CREATE FUNCTION public.shona_send_order_note(p_id uuid,p_order text,p_body text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n text;
BEGIN
PERFORM 1 FROM public.orders WHERE id=p_order FOR UPDATE;
IF NOT FOUND OR NOT(public.shona_order_provider_access(p_order) OR public.is_shona_staff()) THEN RAISE EXCEPTION 'Assigned provider or staff access required'; END IF;
IF length(trim(coalesce(p_body,''))) NOT BETWEEN 1 AND 2000 THEN RAISE EXCEPTION 'Write a message'; END IF;
IF EXISTS(SELECT 1 FROM public.order_communications WHERE id=p_id AND (sender_id<>auth.uid() OR order_id<>p_order OR body<>trim(p_body))) THEN RAISE EXCEPTION 'Message reference already used'; END IF;
SELECT p.name INTO n FROM public.provider_applications p JOIN public.orders o ON p.id IN(o.tailor_id,o.delivery_partner_id) WHERE o.id=p_order AND p.user_id=auth.uid() LIMIT 1;
INSERT INTO public.order_communications(id,order_id,sender_id,sender_name,body) VALUES(p_id,p_order,auth.uid(),coalesce(n,'Shona operations'),trim(p_body)) ON CONFLICT(id) DO NOTHING;
PERFORM public.shona_notify_operations(p_order,'note:'||p_id,'Order message · '||coalesce(n,'Shona operations'));
END $$;
CREATE FUNCTION public.shona_order_operations(p_order text,p_internal boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.orders; result jsonb; staff boolean:=public.is_shona_staff();
BEGIN
SELECT * INTO o FROM public.orders WHERE id=p_order;
IF auth.uid() IS NULL OR o.id IS NULL OR NOT(o.user_id=auth.uid() OR public.shona_order_provider_access(p_order) OR staff) THEN RAISE EXCEPTION 'Order access required'; END IF;
IF p_internal AND NOT(public.shona_order_provider_access(p_order) OR staff) THEN RAISE EXCEPTION 'Operational access required'; END IF;
result:=jsonb_build_object('order',jsonb_build_object('id',o.id,'reference',coalesce(o.order_reference,o.id),'stage',o.workflow_stage,'updated_at',o.workflow_updated_at,'fundi_status',o.fundi_status),'events',coalesce((SELECT jsonb_agg(to_jsonb(a) ORDER BY a.created_at,a.id) FROM public.order_activity a WHERE a.order_id=p_order),'[]'::jsonb));
IF NOT p_internal THEN RETURN result; END IF;
RETURN result||jsonb_build_object(
 'tasks',coalesce((SELECT jsonb_agg(jsonb_build_object('id',t.id,'leg',t.leg,'state',t.state,'rider_id',t.rider_id,'rider_name',p.name,'offer_expires_at',t.offer_expires_at) ORDER BY t.created_at) FROM public.delivery_tasks t LEFT JOIN public.provider_applications p ON p.id=t.rider_id WHERE t.order_id=p_order),'[]'::jsonb),
 'contacts',coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'kind',p.kind,'phone',p.phone,'area',p.neighborhood,'latitude',p.latitude,'longitude',p.longitude)) FROM public.provider_applications p WHERE p.id=o.tailor_id OR p.id IN(SELECT rider_id FROM public.delivery_tasks WHERE order_id=p_order AND (staff OR state IN('assigned','collected')))),'[]'::jsonb),
 'garments',coalesce((SELECT jsonb_agg(jsonb_build_object('issue',g.issue,'location',g.location,'notes',g.notes,'brief',g.repair_brief)) FROM public.order_garments g WHERE g.order_id=p_order),'[]'::jsonb),
 'issues',coalesce((SELECT jsonb_agg(to_jsonb(i) ORDER BY i.created_at) FROM public.order_issues i WHERE i.order_id=p_order),'[]'::jsonb),
 'communications',coalesce((SELECT jsonb_agg(to_jsonb(c) ORDER BY c.created_at,c.id) FROM public.order_communications c WHERE c.order_id=p_order),'[]'::jsonb),
 'audit',CASE WHEN staff THEN coalesce((SELECT jsonb_agg(to_jsonb(a)||jsonb_build_object('actor_name',coalesce(p.name,CASE WHEN a.actor_id IS NULL THEN 'Shona system' ELSE 'Shona operations' END)) ORDER BY a.created_at) FROM public.provider_audit a LEFT JOIN public.provider_applications p ON p.id=a.provider_id WHERE a.order_id=p_order),'[]'::jsonb) ELSE '[]'::jsonb END,
 'customer',jsonb_build_object('name',o.customer_name,'phone',o.customer_phone,'address',o.pickup_address));
END $$;
REVOKE ALL ON FUNCTION public.shona_notify_operations(text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.shona_report_order_issue(uuid,text,text,text),public.shona_resolve_order_issue(uuid,text),public.shona_send_order_note(uuid,text,text),public.shona_order_operations(text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.shona_report_order_issue(uuid,text,text,text),public.shona_resolve_order_issue(uuid,text),public.shona_send_order_note(uuid,text,text),public.shona_order_operations(text,boolean) TO authenticated;
CREATE POLICY shona_private_operations_bell ON realtime.messages FOR SELECT TO authenticated USING(realtime.topic()='shona-operations:'||auth.uid()::text);
CREATE FUNCTION public.shona_ring_operations() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE rows jsonb; changed_orders text[]; recipients uuid[]; u uuid;
BEGIN
IF TG_OP='INSERT' THEN EXECUTE 'SELECT coalesce(jsonb_agg(to_jsonb(n)),''[]''::jsonb) FROM new_rows n' INTO rows;
ELSIF TG_OP='DELETE' THEN EXECUTE 'SELECT coalesce(jsonb_agg(to_jsonb(n)),''[]''::jsonb) FROM old_rows n' INTO rows;
ELSE EXECUTE 'SELECT coalesce(jsonb_agg(r),''[]''::jsonb) FROM (SELECT to_jsonb(n) r FROM new_rows n UNION ALL SELECT to_jsonb(o) r FROM old_rows o) q' INTO rows; END IF;
IF jsonb_array_length(rows)=0 THEN RETURN NULL; END IF;
SELECT array_agg(DISTINCT CASE WHEN TG_TABLE_NAME='orders' THEN r->>'id' ELSE r->>'order_id' END) INTO changed_orders FROM jsonb_array_elements(rows) r;
SELECT array_agg(DISTINCT uid) INTO recipients FROM (
 SELECT (r->>'user_id')::uuid uid FROM jsonb_array_elements(rows) r WHERE r->>'user_id' IS NOT NULL
 UNION SELECT o.user_id FROM public.orders o WHERE o.id=ANY(changed_orders)
 UNION SELECT p.user_id FROM public.provider_applications p JOIN public.orders o ON p.id=o.tailor_id WHERE o.id=ANY(changed_orders)
 UNION SELECT p.user_id FROM public.provider_applications p JOIN public.delivery_tasks t ON p.id IN(t.rider_id,t.offer_rider_id) WHERE t.order_id=ANY(changed_orders)
 UNION SELECT user_id FROM public.user_roles WHERE role IN('admin','staff')
 ) q WHERE uid IS NOT NULL;
FOREACH u IN ARRAY coalesce(recipients,'{}'::uuid[]) LOOP PERFORM realtime.send('{}'::jsonb,'changed','shona-operations:'||u::text,true); END LOOP;
RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.shona_ring_operations() FROM PUBLIC,anon,authenticated;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['orders','delivery_tasks','provider_alerts','provider_applications','order_issues','order_communications'] LOOP
EXECUTE format('CREATE TRIGGER shona_bell_insert AFTER INSERT ON public.%I REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.shona_ring_operations()',t);
EXECUTE format('CREATE TRIGGER shona_bell_update AFTER UPDATE ON public.%I REFERENCING NEW TABLE AS new_rows OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.shona_ring_operations()',t);
EXECUTE format('CREATE TRIGGER shona_bell_delete AFTER DELETE ON public.%I REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.shona_ring_operations()',t);
END LOOP; END $$;