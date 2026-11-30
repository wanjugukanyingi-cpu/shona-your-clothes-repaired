CREATE TABLE public.email_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL UNIQUE,
  user_id uuid,
  recipient text NOT NULL,
  template text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','failed')),
  attempts integer NOT NULL DEFAULT 0,
  error text,
  provider_message_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
CREATE INDEX email_outbox_status_idx ON public.email_outbox(status, updated_at);
CREATE INDEX email_outbox_user_idx ON public.email_outbox(user_id);
GRANT ALL ON public.email_outbox TO service_role;
ALTER TABLE public.email_outbox ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.shona_enqueue_email(p_key text, p_user uuid, p_template text, p_data jsonb, p_recipient text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r text := nullif(trim(coalesce(p_recipient,'')),''); ue text; un text;
BEGIN
  IF p_user IS NOT NULL THEN
    SELECT email, coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name') INTO ue, un FROM auth.users WHERE id=p_user;
  END IF;
  r := coalesce(r, ue);
  IF r IS NULL OR p_key IS NULL THEN RETURN; END IF;
  INSERT INTO public.email_outbox(event_key,user_id,recipient,template,data)
  VALUES (p_key, p_user, lower(r), p_template, coalesce(p_data,'{}'::jsonb) || jsonb_build_object('account_name', un))
  ON CONFLICT (event_key) DO NOTHING;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'email enqueue failed for %: %', p_key, SQLERRM;
END $$;

CREATE FUNCTION public.shona_enqueue_welcome(p_user uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u record;
BEGIN
  SELECT id, email, email_confirmed_at, created_at, raw_app_meta_data->>'provider' AS provider INTO u FROM auth.users WHERE id=p_user;
  IF u.id IS NULL OR u.email IS NULL OR u.email_confirmed_at IS NULL OR u.created_at < now() - interval '7 days' THEN RETURN; END IF;
  PERFORM public.shona_enqueue_email('welcome:'||u.id, u.id, 'welcome', jsonb_build_object('provider', u.provider));
END $$;

CREATE FUNCTION public.shona_claim_emails(p_limit integer)
RETURNS SETOF public.email_outbox LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
  UPDATE public.email_outbox e SET status='sending', attempts=e.attempts+1, updated_at=now()
  WHERE e.id IN (
    SELECT id FROM public.email_outbox
    WHERE status='pending'
       OR (status='sending' AND updated_at < now() - interval '5 minutes')
       OR (status='failed' AND attempts < 5 AND updated_at < now() - make_interval(mins => attempts*2))
    ORDER BY created_at LIMIT greatest(1, least(coalesce(p_limit,10), 25))
    FOR UPDATE SKIP LOCKED)
  RETURNING e.*;
$$;

CREATE FUNCTION public.shona_email_orders() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE f record; base jsonb;
BEGIN
  BEGIN
    base := jsonb_build_object('order_id',NEW.id,'name',NEW.customer_name,'tailor',NEW.requested_tailor,'service',NEW.service_type,
      'pickup_date',NEW.pickup_date,'pickup_time',NEW.pickup_time,'delivery_date',NEW.delivery_date,'neighborhood',NEW.neighborhood,'status',NEW.status);
    SELECT user_id, email, name INTO f FROM public.provider_applications WHERE id=NEW.tailor_id AND kind='tailor';
    IF TG_OP='INSERT' THEN
      PERFORM public.shona_enqueue_email('booking:'||NEW.id, NEW.user_id, 'booking_confirmed', base);
      IF f.user_id IS NOT NULL THEN
        PERFORM public.shona_enqueue_email('fundi-job:'||NEW.id, f.user_id, 'fundi_new_job', base || jsonb_build_object('name', f.name), f.email);
      END IF;
    ELSE
      IF NEW.status IS DISTINCT FROM OLD.status THEN
        PERFORM public.shona_enqueue_email('order:'||NEW.id||':'||NEW.status, NEW.user_id, 'order_status', base);
      END IF;
      IF NEW.fundi_status IS DISTINCT FROM OLD.fundi_status AND NEW.fundi_status IN ('accepted','declined') THEN
        PERFORM public.shona_enqueue_email('order:'||NEW.id||':fundi:'||NEW.fundi_status, NEW.user_id, 'fundi_response', base || jsonb_build_object('fundi_status', NEW.fundi_status));
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'order email trigger failed: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER shona_email_orders AFTER INSERT OR UPDATE OF status, fundi_status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.shona_email_orders();

CREATE FUNCTION public.shona_email_tasks() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.orders; r record; f record; base jsonb;
BEGIN
  BEGIN
    SELECT * INTO o FROM public.orders WHERE id=NEW.order_id;
    base := jsonb_build_object('order_id',NEW.order_id,'leg',NEW.leg,'neighborhood',o.neighborhood,'customer',o.customer_name,'tailor',o.requested_tailor);
    IF NEW.offer_rider_id IS NOT NULL AND (TG_OP='INSERT' OR NEW.offer_rider_id IS DISTINCT FROM OLD.offer_rider_id) THEN
      SELECT user_id, email, name INTO r FROM public.provider_applications WHERE id=NEW.offer_rider_id;
      PERFORM public.shona_enqueue_email('offer:'||NEW.id||':'||NEW.offer_rider_id, r.user_id, 'rider_offer', base || jsonb_build_object('name', r.name), r.email);
    END IF;
    IF TG_OP='UPDATE' AND NEW.state IS DISTINCT FROM OLD.state AND NEW.rider_id IS NOT NULL AND NEW.state IN ('assigned','collected','completed') THEN
      SELECT user_id, email, name INTO r FROM public.provider_applications WHERE id=NEW.rider_id;
      PERFORM public.shona_enqueue_email('task:'||NEW.id||':'||NEW.state||':'||NEW.rider_id, r.user_id, 'rider_'||NEW.state, base || jsonb_build_object('name', r.name), r.email);
      IF NEW.state='assigned' THEN
        PERFORM public.shona_enqueue_email('task:'||NEW.id||':customer-assigned:'||NEW.rider_id, o.user_id, 'rider_assigned_customer', base || jsonb_build_object('name', o.customer_name, 'rider', r.name));
      ELSE
        SELECT user_id, email, name INTO f FROM public.provider_applications WHERE id=o.tailor_id AND kind='tailor';
        IF f.user_id IS NOT NULL THEN
          PERFORM public.shona_enqueue_email('task:'||NEW.id||':fundi:'||NEW.state, f.user_id, 'fundi_'||NEW.leg||'_'||NEW.state, base || jsonb_build_object('name', f.name, 'rider', r.name), f.email);
        END IF;
      END IF;
    END IF;
    IF TG_OP='INSERT' AND NEW.leg='return' THEN
      PERFORM public.shona_enqueue_email('repair-ready:'||NEW.order_id, o.user_id, 'repair_ready', base || jsonb_build_object('name', o.customer_name));
    END IF;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'task email trigger failed: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER shona_email_tasks AFTER INSERT OR UPDATE OF state, offer_rider_id, rider_id ON public.delivery_tasks FOR EACH ROW EXECUTE FUNCTION public.shona_email_tasks();

CREATE FUNCTION public.shona_email_support() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE base jsonb;
BEGIN
  BEGIN
    base := jsonb_build_object('order_id',NEW.order_id,'concern',NEW.concern,'status',NEW.status,'support_id',NEW.id);
    IF TG_OP='INSERT' THEN
      PERFORM public.shona_enqueue_email('support:'||NEW.id, NEW.user_id, 'support_received', base);
    ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
      PERFORM public.shona_enqueue_email('support:'||NEW.id||':'||NEW.status, NEW.user_id, 'support_update', base);
    END IF;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'support email trigger failed: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER shona_email_support AFTER INSERT OR UPDATE OF status ON public.support_requests FOR EACH ROW EXECUTE FUNCTION public.shona_email_support();

CREATE FUNCTION public.shona_email_applications() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE base jsonb;
BEGIN
  BEGIN
    base := jsonb_build_object('kind',NEW.kind,'name',NEW.name,'reason',NEW.reason);
    IF TG_OP='INSERT' OR (NEW.status='pending' AND OLD.status IS DISTINCT FROM 'pending') THEN
      PERFORM public.shona_enqueue_email('app:'||NEW.id||':received:'||floor(extract(epoch FROM now()))::bigint, NEW.user_id, 'provider_received', base, NEW.email);
    ELSIF NEW.status='approved' AND OLD.status IS DISTINCT FROM 'approved' THEN
      PERFORM public.shona_enqueue_email('app:'||NEW.id||':approved:'||coalesce(NEW.reviewed_at,now()), NEW.user_id, 'provider_approved', base, NEW.email);
    ELSIF NEW.status='rejected' AND OLD.status IS DISTINCT FROM 'rejected' THEN
      PERFORM public.shona_enqueue_email('app:'||NEW.id||':rejected:'||coalesce(NEW.reviewed_at,now()), NEW.user_id, 'provider_rejected', base, NEW.email);
    ELSIF NEW.activation_status='suspended' AND OLD.activation_status IS DISTINCT FROM 'suspended' THEN
      PERFORM public.shona_enqueue_email('app:'||NEW.id||':suspended:'||coalesce(NEW.reviewed_at,now()), NEW.user_id, 'provider_suspended', base, NEW.email);
    END IF;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'application email trigger failed: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER shona_email_applications AFTER INSERT OR UPDATE OF status, activation_status ON public.provider_applications FOR EACH ROW EXECUTE FUNCTION public.shona_email_applications();

REVOKE ALL ON FUNCTION public.shona_enqueue_email(text,uuid,text,jsonb,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.shona_enqueue_welcome(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.shona_claim_emails(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.shona_enqueue_welcome(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.shona_claim_emails(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.shona_enqueue_email(text,uuid,text,jsonb,text) TO service_role;
REVOKE ALL ON FUNCTION public.shona_email_orders() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.shona_email_tasks() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.shona_email_support() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.shona_email_applications() FROM PUBLIC, anon, authenticated;