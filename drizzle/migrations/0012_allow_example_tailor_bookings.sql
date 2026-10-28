CREATE OR REPLACE FUNCTION public.create_shona_order_with_briefs(p_key uuid, p_data jsonb, p_garments jsonb)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$ DECLARE oid text; pid uuid; g jsonb; photo text; details jsonb:='[]'; tid uuid; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
SELECT id INTO oid FROM public.orders WHERE user_id=auth.uid() AND submission_key=p_key; IF oid IS NOT NULL THEN RETURN oid; END IF;
SELECT id INTO pid FROM public.provider_applications WHERE id::text=p_data->>'tailorId' AND kind='tailor' AND public.shona_provider_active(id);
-- Until approved fundis exist, example listings ('1'-'6') may be booked; Shona staff assign a fundi later.
IF pid IS NULL AND coalesce(p_data->>'tailorId','') NOT IN ('1','2','3','4','5','6') THEN RAISE EXCEPTION 'Choose an approved fundi'; END IF;
IF coalesce(p_data->>'customerName','')='' OR coalesce(p_data->>'customerPhone','') !~ '^\+[1-9][0-9]{7,14}$' OR length(trim(coalesce(p_data->>'pickupAddress','')))<5 OR (p_data->>'pickupLat') IS NULL OR (p_data->>'pickupLng') IS NULL OR (p_data->>'pickupLat')::float8 NOT BETWEEN -90 AND 90 OR (p_data->>'pickupLng')::float8 NOT BETWEEN -180 AND 180 THEN RAISE EXCEPTION 'Add your name, phone and pickup location'; END IF;
FOR g IN SELECT * FROM jsonb_array_elements(p_garments) LOOP
 IF NOT EXISTS(SELECT 1 FROM public.approved_repair_photos a WHERE a.path=g->>'image_path' AND a.user_id=auth.uid()) THEN RAISE EXCEPTION 'Use checked garment photos'; END IF;
 IF g ? 'image_paths' AND jsonb_typeof(g->'image_paths')='array' THEN
  FOR photo IN SELECT jsonb_array_elements_text(g->'image_paths') LOOP IF NOT EXISTS(SELECT 1 FROM public.approved_repair_photos a WHERE a.path=photo AND a.user_id=auth.uid()) THEN RAISE EXCEPTION 'Use checked garment photos'; END IF; END LOOP;
  IF jsonb_array_length(g->'image_paths') NOT BETWEEN 1 AND 6 THEN RAISE EXCEPTION 'Invalid photo count'; END IF;
  details:=details||jsonb_build_array(jsonb_build_object('image_path',g->>'image_path','image_paths',g->'image_paths','brief',g->'brief'));
 END IF;
END LOOP;
oid:=public.create_shona_order(p_key,p_data,p_garments);
PERFORM public.attach_shona_repair_details(oid,details);
UPDATE public.orders SET tailor_id=pid,customer_name=left(p_data->>'customerName',100),customer_phone=p_data->>'customerPhone',pickup_address=left(p_data->>'pickupAddress',500),pickup_latitude=(p_data->>'pickupLat')::float8,pickup_longitude=(p_data->>'pickupLng')::float8,neighborhood=left(p_data->>'neighborhood',150) WHERE id=oid;
IF pid IS NOT NULL THEN
 UPDATE public.provider_chats SET order_id=oid WHERE customer_id=auth.uid() AND provider_id=pid AND order_id IS NULL AND garment_key IN(SELECT garment_key FROM public.repair_conversations WHERE user_id=auth.uid());
 INSERT INTO public.delivery_tasks(order_id,leg,origin_latitude,origin_longitude) VALUES(oid,'pickup',(p_data->>'pickupLat')::float8,(p_data->>'pickupLng')::float8) RETURNING id INTO tid;
 PERFORM public.shona_dispatch_task(tid);
 INSERT INTO public.provider_alerts(user_id,event_key,title,order_id) SELECT user_id,'booking:'||oid,'New booking',oid FROM public.provider_applications WHERE id=pid ON CONFLICT DO NOTHING;
END IF;
RETURN oid; END $function$;