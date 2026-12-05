CREATE OR REPLACE FUNCTION public.shona_reassign_task(p_task uuid,p_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t public.delivery_tasks; s text;
BEGIN
IF NOT public.is_shona_staff() OR length(trim(coalesce(p_reason,''))) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'Staff access and reason required'; END IF;
SELECT * INTO t FROM public.delivery_tasks WHERE id=p_task FOR UPDATE;
SELECT workflow_stage INTO s FROM public.orders WHERE id=t.order_id FOR UPDATE;
IF t.id IS NULL OR t.state NOT IN ('waiting','offered','assigned') OR s IN ('handed_to_rider','return_collected','out_for_delivery','completed','collected') THEN RAISE EXCEPTION 'Cannot reassign after custody handover'; END IF;
UPDATE public.provider_chats SET closed_at=now() WHERE task_id=t.id;
UPDATE public.delivery_tasks SET state='waiting',rider_id=NULL,offer_rider_id=NULL,offer_expires_at=NULL WHERE id=t.id;
UPDATE public.orders SET delivery_partner_id=NULL WHERE id=t.order_id;
INSERT INTO public.provider_audit(actor_id,order_id,task_id,action,reason) VALUES(auth.uid(),t.order_id,t.id,'rider_reassigned',trim(p_reason));
PERFORM public.shona_dispatch_task(t.id);
END $$;
CREATE OR REPLACE FUNCTION public.shona_record_order_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n text; k text; a uuid:=auth.uid(); e uuid; u uuid; event text;
BEGIN
IF TG_OP='UPDATE' AND NEW.workflow_stage IS NOT DISTINCT FROM OLD.workflow_stage AND NEW.delivery_partner_id IS NOT DISTINCT FROM OLD.delivery_partner_id THEN RETURN NEW; END IF;
IF TG_OP='UPDATE' AND NEW.workflow_stage IS NOT DISTINCT FROM OLD.workflow_stage AND NEW.delivery_partner_id IS NULL THEN RETURN NEW; END IF;
SELECT p.name,p.kind INTO n,k FROM public.provider_applications p WHERE p.user_id=a AND (p.id=NEW.tailor_id OR p.id=NEW.delivery_partner_id) LIMIT 1;
IF n IS NULL THEN n:=CASE WHEN a IS NULL THEN 'Shona system' WHEN public.is_shona_staff() THEN 'Shona operations' ELSE coalesce(NEW.customer_name,'Customer') END; k:=CASE WHEN a IS NULL THEN 'system' WHEN public.is_shona_staff() THEN 'staff' ELSE 'customer' END; END IF;
event:='stage:'||NEW.id||':'||NEW.workflow_stage;
IF NEW.workflow_stage IN ('pickup_assigned','return_assigned') THEN event:=event||':'||coalesce(NEW.delivery_partner_id::text,'none'); END IF;
INSERT INTO public.order_activity(order_id,event_key,stage,actor_id,actor_name,actor_kind) VALUES(NEW.id,event,NEW.workflow_stage,a,n,k) ON CONFLICT(event_key) DO NOTHING RETURNING id INTO e;
IF e IS NULL THEN RETURN NEW; END IF;
FOR u IN SELECT DISTINCT uid FROM (SELECT NEW.user_id uid UNION SELECT user_id FROM public.provider_applications WHERE id IN (NEW.tailor_id,NEW.delivery_partner_id) UNION SELECT user_id FROM public.user_roles WHERE role IN ('admin','staff')) q WHERE uid IS NOT NULL LOOP
INSERT INTO public.provider_alerts(user_id,event_key,title,order_id) VALUES(u,'activity:'||e||':'||u,replace(NEW.workflow_stage,'_',' ')||' · '||n,NEW.id) ON CONFLICT DO NOTHING;
END LOOP;
RETURN NEW;
END $$;