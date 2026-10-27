CREATE TABLE public.repair_conversations (user_id uuid PRIMARY KEY, messages jsonb NOT NULL DEFAULT '[]', brief jsonb, photo_paths jsonb NOT NULL DEFAULT '[]', tailor_id text, garment_key uuid NOT NULL DEFAULT gen_random_uuid(), reviewed_key uuid, ai_block_status integer, ai_block_message text, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.repair_conversations TO authenticated;
GRANT ALL ON public.repair_conversations TO service_role;
ALTER TABLE public.repair_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY repair_conversation_owner ON public.repair_conversations FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
ALTER TABLE public.order_garments ADD COLUMN image_paths jsonb NOT NULL DEFAULT '[]';
ALTER TABLE public.order_garments ADD COLUMN repair_brief jsonb;
CREATE FUNCTION public.attach_shona_repair_details(p_order text, p_details jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE d jsonb; path text;
BEGIN
IF NOT EXISTS(SELECT 1 FROM public.orders WHERE id=p_order AND user_id=auth.uid()) THEN RAISE EXCEPTION 'Unauthorized'; END IF;
FOR d IN SELECT * FROM jsonb_array_elements(p_details) LOOP
FOR path IN SELECT jsonb_array_elements_text(d->'image_paths') LOOP
IF path NOT LIKE auth.uid()::text||'/%' OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='garment-images' AND name=path) THEN RAISE EXCEPTION 'Invalid photo'; END IF;
END LOOP;
UPDATE public.order_garments SET image_paths=d->'image_paths',repair_brief=d->'brief' WHERE order_id=p_order AND image_path=d->>'image_path';
END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.attach_shona_repair_details(text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.attach_shona_repair_details(text,jsonb) TO authenticated;