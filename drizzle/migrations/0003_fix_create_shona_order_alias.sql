CREATE OR REPLACE FUNCTION public.create_shona_order(p_key uuid, p_data jsonb, p_garments jsonb)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE oid text; uid uuid:=auth.uid(); repair integer:=0; g jsonb; cost integer;
BEGIN
IF uid IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
SELECT id INTO oid FROM public.orders WHERE user_id=uid AND submission_key=p_key;
IF oid IS NOT NULL THEN RETURN oid; END IF;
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
INSERT INTO public.order_garments(order_id,issue,location,notes,image_path) SELECT oid,gr->>'issue',coalesce(gr->>'location',''),coalesce(gr->>'notes',''),gr->>'image_path' FROM jsonb_array_elements(p_garments) gr;
INSERT INTO public.notification_events(user_id,event_key,event_type) VALUES(uid,'booking:'||oid,'booking_requested'); RETURN oid;
END $$;

REVOKE ALL ON FUNCTION public.create_shona_order(uuid, jsonb, jsonb) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_shona_order(uuid, jsonb, jsonb) TO authenticated;