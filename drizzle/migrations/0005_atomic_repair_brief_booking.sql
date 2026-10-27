CREATE FUNCTION public.create_shona_order_with_briefs(p_key uuid, p_data jsonb, p_garments jsonb) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE oid text; g jsonb; details jsonb:='[]';
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
oid:=public.create_shona_order(p_key,p_data,p_garments);
FOR g IN SELECT * FROM jsonb_array_elements(p_garments) LOOP
IF g ? 'image_paths' AND jsonb_typeof(g->'image_paths')='array' THEN
IF jsonb_array_length(g->'image_paths') NOT BETWEEN 1 AND 6 THEN RAISE EXCEPTION 'Invalid photo count'; END IF;
details:=details||jsonb_build_array(jsonb_build_object('image_path',g->>'image_path','image_paths',g->'image_paths','brief',g->'brief'));
END IF;
END LOOP;
PERFORM public.attach_shona_repair_details(oid,details);
RETURN oid;
END $$;
REVOKE ALL ON FUNCTION public.create_shona_order_with_briefs(uuid,jsonb,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_shona_order_with_briefs(uuid,jsonb,jsonb) TO authenticated;