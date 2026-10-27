CREATE TABLE public.approved_repair_photos (path text PRIMARY KEY, user_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.approved_repair_photos TO authenticated;
GRANT ALL ON public.approved_repair_photos TO service_role;
ALTER TABLE public.approved_repair_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY approved_photo_owner_read ON public.approved_repair_photos FOR SELECT TO authenticated USING (user_id=auth.uid());