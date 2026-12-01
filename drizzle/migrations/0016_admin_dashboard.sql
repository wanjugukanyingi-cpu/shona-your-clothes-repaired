CREATE TABLE public.order_impact(
  order_id text PRIMARY KEY REFERENCES public.orders(id) ON DELETE CASCADE,
  brand text,
  garment_value integer CHECK (garment_value IS NULL OR garment_value >= 0),
  restored_to_inventory boolean NOT NULL DEFAULT false,
  notes text NOT NULL DEFAULT '',
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.order_impact TO authenticated;
GRANT ALL ON public.order_impact TO service_role;
ALTER TABLE public.order_impact ENABLE ROW LEVEL SECURITY;
CREATE POLICY order_impact_staff_read ON public.order_impact FOR SELECT TO authenticated USING (public.is_shona_staff());
CREATE POLICY order_impact_staff_insert ON public.order_impact FOR INSERT TO authenticated WITH CHECK (public.is_shona_staff());
CREATE POLICY order_impact_staff_update ON public.order_impact FOR UPDATE TO authenticated USING (public.is_shona_staff()) WITH CHECK (public.is_shona_staff());

CREATE OR REPLACE FUNCTION public.shona_admin_customers()
RETURNS TABLE(id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz, confirmed boolean, provider text, account_type text, orders bigint, spend bigint, last_order_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_shona_staff() THEN RAISE EXCEPTION 'Staff access required'; END IF;
  RETURN QUERY
  SELECT u.id, u.email::text, u.created_at, u.last_sign_in_at, u.email_confirmed_at IS NOT NULL,
    coalesce(u.raw_app_meta_data->>'provider','email'),
    CASE WHEN EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=u.id) THEN 'staff'
         WHEN EXISTS(SELECT 1 FROM public.provider_applications p WHERE p.user_id=u.id AND p.kind='tailor') THEN 'fundi'
         WHEN EXISTS(SELECT 1 FROM public.provider_applications p WHERE p.user_id=u.id AND p.kind='delivery') THEN 'rider'
         ELSE 'customer' END,
    (SELECT count(*) FROM public.orders o WHERE o.user_id=u.id),
    (SELECT coalesce(sum(o.repair_cost+o.delivery_fee),0)::bigint FROM public.orders o WHERE o.user_id=u.id),
    (SELECT max(o.created_at) FROM public.orders o WHERE o.user_id=u.id)
  FROM auth.users u ORDER BY u.created_at DESC;
END $$;
REVOKE ALL ON FUNCTION public.shona_admin_customers() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.shona_admin_customers() TO authenticated;

CREATE OR REPLACE FUNCTION public.shona_revoke_provider_role() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.activation_status IN ('rejected','suspended') AND NEW.user_id IS NOT NULL THEN
    DELETE FROM public.provider_roles WHERE user_id=NEW.user_id AND kind=NEW.kind;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER shona_revoke_provider_role AFTER UPDATE OF activation_status ON public.provider_applications
FOR EACH ROW EXECUTE FUNCTION public.shona_revoke_provider_role();