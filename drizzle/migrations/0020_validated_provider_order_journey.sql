CREATE OR REPLACE FUNCTION public.shona_provider_progress(p_order text,p_action text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.orders; p public.provider_applications; nxt text; tid uuid;
BEGIN
SELECT * INTO o FROM public.orders WHERE id=p_order FOR UPDATE;
SELECT * INTO p FROM public.provider_applications WHERE id=o.tailor_id AND user_id=auth.uid() AND kind='tailor';
IF p.id IS NULL OR NOT public.shona_provider_active(p.id) THEN RAISE EXCEPTION 'Assigned fundi access required'; END IF;
IF p_action='accept' AND o.fundi_status='accepted' THEN RETURN; END IF;
IF p_action IN ('accept','decline') THEN
IF o.fundi_status<>'awaiting_acceptance' THEN RAISE EXCEPTION 'Booking decision already recorded'; END IF;
IF p_action='decline' AND o.workflow_stage NOT IN ('pending_collection','pickup_assigned','rider_to_customer') THEN RAISE EXCEPTION 'Cannot decline garments already collected'; END IF;
UPDATE public.orders SET fundi_status=CASE WHEN p_action='accept' THEN 'accepted' ELSE 'declined' END WHERE id=o.id;
IF p_action='decline' THEN UPDATE public.delivery_tasks SET state='cancelled',rider_id=NULL,offer_rider_id=NULL,offer_expires_at=NULL WHERE order_id=o.id AND state IN ('waiting','offered','assigned'); UPDATE public.provider_chats SET closed_at=now() WHERE order_id=o.id; END IF;
ELSE
IF o.fundi_status<>'accepted' THEN RAISE EXCEPTION 'Accept the booking first'; END IF;
nxt:=public.shona_next_order_stage(o.workflow_stage,p_action);
IF nxt IS NULL THEN
IF EXISTS(SELECT 1 FROM public.provider_audit WHERE order_id=o.id AND actor_id=auth.uid() AND action='fundi:'||p_action) THEN RETURN; END IF;
RAISE EXCEPTION 'This update is not available at this stage'; END IF;
IF p_action='receive' AND NOT EXISTS(SELECT 1 FROM public.delivery_tasks WHERE order_id=o.id AND leg='pickup' AND state='completed') THEN RAISE EXCEPTION 'Rider must deliver to fundi first'; END IF;
IF p_action='handover' AND NOT EXISTS(SELECT 1 FROM public.delivery_tasks WHERE order_id=o.id AND leg='return' AND state='assigned') THEN RAISE EXCEPTION 'A return rider must accept first'; END IF;
UPDATE public.orders SET workflow_stage=nxt,workflow_updated_at=now(),status=CASE WHEN p_action='repair' THEN 'in_repair' ELSE status END WHERE id=o.id;
IF p_action='ready' THEN
INSERT INTO public.delivery_tasks(order_id,leg,origin_latitude,origin_longitude) VALUES(o.id,'return',p.latitude,p.longitude) ON CONFLICT(order_id,leg) DO NOTHING RETURNING id INTO tid;
IF tid IS NOT NULL THEN PERFORM public.shona_dispatch_task(tid); END IF;
END IF;
END IF;
INSERT INTO public.provider_audit(actor_id,provider_id,order_id,action,reason,acknowledged) VALUES(auth.uid(),p.id,o.id,'fundi:'||p_action,'Fundi confirmed '||p_action,p_action IN ('receive','handover'));
IF p_action IN ('accept','decline') THEN INSERT INTO public.provider_alerts(user_id,event_key,title,order_id) VALUES(o.user_id,'fundi:'||o.id||':'||p_action,'Fundi update: '||p_action,o.id) ON CONFLICT DO NOTHING; END IF;
END $$;
CREATE FUNCTION public.shona_rider_movement(p_task uuid,p_action text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE t public.delivery_tasks; o public.orders; nxt text;
BEGIN
SELECT * INTO t FROM public.delivery_tasks WHERE id=p_task FOR UPDATE;
SELECT * INTO o FROM public.orders WHERE id=t.order_id FOR UPDATE;
IF NOT EXISTS(SELECT 1 FROM public.provider_applications WHERE id=t.rider_id AND user_id=auth.uid() AND public.shona_provider_active(id)) THEN RAISE EXCEPTION 'Assigned rider access required'; END IF;
IF (p_action='travel' AND (t.leg<>'pickup' OR t.state<>'assigned')) OR (p_action='depart' AND (t.leg<>'return' OR t.state<>'collected')) OR p_action NOT IN ('travel','depart') THEN RAISE EXCEPTION 'Movement is not available at this stage'; END IF;
nxt:=public.shona_next_order_stage(o.workflow_stage,p_action);
IF nxt IS NULL THEN IF o.workflow_stage=(CASE WHEN p_action='travel' THEN 'rider_to_customer' ELSE 'out_for_delivery' END) THEN RETURN; END IF; RAISE EXCEPTION 'Movement is not available at this stage'; END IF;
UPDATE public.orders SET workflow_stage=nxt,workflow_updated_at=now(),status=CASE WHEN p_action='depart' THEN 'out_for_delivery' ELSE status END WHERE id=o.id;
INSERT INTO public.provider_audit(actor_id,provider_id,order_id,task_id,action,reason) VALUES(auth.uid(),t.rider_id,o.id,t.id,p_action,'Rider confirmed '||p_action);
END $$;
CREATE OR REPLACE FUNCTION public.shona_rider_progress(p_task uuid,p_action text,p_confirmation text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t public.delivery_tasks; p public.provider_applications; o public.orders; nxt text;
BEGIN
SELECT * INTO t FROM public.delivery_tasks WHERE id=p_task FOR UPDATE; SELECT * INTO o FROM public.orders WHERE id=t.order_id FOR UPDATE;
SELECT * INTO p FROM public.provider_applications WHERE id=t.rider_id AND user_id=auth.uid();
IF p.id IS NULL OR NOT public.shona_provider_active(p.id) OR length(trim(coalesce(p_confirmation,''))) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'Assigned rider and handover confirmation required'; END IF;
IF p_action NOT IN ('collect','complete') THEN RAISE EXCEPTION 'Unknown handover action'; END IF;
IF EXISTS(SELECT 1 FROM public.provider_audit WHERE task_id=t.id AND actor_id=auth.uid() AND action=t.leg||':'||p_action) THEN RETURN; END IF;
nxt:=public.shona_next_order_stage(o.workflow_stage,t.leg||'_'||p_action);
IF nxt IS NULL OR o.fundi_status<>'accepted' OR (p_action='collect' AND t.state<>'assigned') OR (p_action='complete' AND t.state<>'collected') THEN RAISE EXCEPTION 'This handover is not available yet'; END IF;
UPDATE public.delivery_tasks SET state=CASE WHEN p_action='collect' THEN 'collected' ELSE 'completed' END WHERE id=t.id;
UPDATE public.orders SET workflow_stage=nxt,workflow_updated_at=now(),status=CASE WHEN t.leg='pickup' AND p_action='collect' THEN 'picked_up' WHEN t.leg='return' AND p_action='complete' THEN 'delivered' ELSE status END WHERE id=o.id;
INSERT INTO public.provider_audit(actor_id,provider_id,order_id,task_id,action,reason) VALUES(auth.uid(),p.id,o.id,t.id,t.leg||':'||p_action,trim(p_confirmation));
END $$;
CREATE OR REPLACE FUNCTION public.shona_record_handover(p_task uuid,p_action text,p_confirmation text,p_condition text,p_receiver text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t public.delivery_tasks; o public.orders; rider_user uuid; fundi_user uuid;
BEGIN
IF length(trim(coalesce(p_condition,''))) NOT BETWEEN 2 AND 500 OR length(trim(coalesce(p_receiver,''))) NOT BETWEEN 2 AND 100 THEN RAISE EXCEPTION 'Add garment condition and person receiving'; END IF;
SELECT * INTO t FROM public.delivery_tasks WHERE id=p_task FOR UPDATE; SELECT * INTO o FROM public.orders WHERE id=t.order_id;
SELECT user_id INTO rider_user FROM public.provider_applications WHERE id=t.rider_id; SELECT user_id INTO fundi_user FROM public.provider_applications WHERE id=o.tailor_id;
IF rider_user IS DISTINCT FROM auth.uid() OR NOT public.shona_provider_active(t.rider_id) THEN RAISE EXCEPTION 'Assigned rider access required'; END IF;
IF EXISTS(SELECT 1 FROM public.provider_audit WHERE task_id=t.id AND actor_id=auth.uid() AND action=t.leg||':'||p_action) THEN RETURN; END IF;
PERFORM public.shona_rider_progress(p_task,p_action,p_confirmation);
UPDATE public.provider_audit SET handing_user_id=CASE WHEN p_action='complete' THEN rider_user WHEN t.leg='pickup' THEN o.user_id ELSE fundi_user END,receiving_user_id=CASE WHEN p_action='collect' THEN rider_user WHEN t.leg='pickup' THEN fundi_user ELSE o.user_id END,condition_note=trim(p_condition),receiver_name=trim(p_receiver) WHERE task_id=t.id AND actor_id=auth.uid() AND action=t.leg||':'||p_action;
END $$;
REVOKE EXECUTE ON FUNCTION public.shona_rider_progress(uuid,text,text) FROM authenticated,anon,PUBLIC;
REVOKE ALL ON FUNCTION public.shona_rider_movement(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.shona_rider_movement(uuid,text) TO authenticated;