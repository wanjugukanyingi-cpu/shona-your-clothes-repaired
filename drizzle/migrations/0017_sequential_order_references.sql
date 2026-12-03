CREATE TABLE public.order_number_counter (id boolean PRIMARY KEY DEFAULT true CHECK(id), last_number bigint NOT NULL DEFAULT 0 CHECK(last_number>=0));
GRANT ALL ON public.order_number_counter TO service_role;
ALTER TABLE public.order_number_counter ENABLE ROW LEVEL SECURITY;
INSERT INTO public.order_number_counter(id,last_number) VALUES(true,0);
ALTER TABLE public.orders ADD COLUMN order_reference text;
CREATE UNIQUE INDEX orders_order_reference_unique ON public.orders(order_reference) WHERE order_reference IS NOT NULL;
COMMENT ON COLUMN public.orders.order_reference IS 'Immutable customer-facing sequential reference for new orders; NULL preserves legacy id references.';
CREATE FUNCTION public.shona_number_order() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n bigint;
BEGIN
 IF TG_OP='UPDATE' THEN
  IF NEW.order_reference IS DISTINCT FROM OLD.order_reference THEN RAISE EXCEPTION 'Order reference cannot be changed'; END IF;
  RETURN NEW;
 END IF;
 IF NEW.order_reference IS NOT NULL THEN RAISE EXCEPTION 'Order reference is generated automatically'; END IF;
 UPDATE public.order_number_counter SET last_number=last_number+1 WHERE id=true RETURNING last_number INTO n;
 IF n IS NULL THEN RAISE EXCEPTION 'Order numbering unavailable'; END IF;
 NEW.order_reference:=lpad(n::text,greatest(3,length(n::text)),'0');
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.shona_number_order() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER shona_order_number BEFORE INSERT OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.shona_number_order();
DO $$ DECLARE definition text; BEGIN
 SELECT pg_get_functiondef('public.create_shona_order(uuid,jsonb,jsonb)'::regprocedure) INTO definition;
 IF position('oid:=''SH-''||floor(10000+random()*90000)::text;' IN definition)=0 THEN RAISE EXCEPTION 'Unexpected order creation definition'; END IF;
 EXECUTE replace(definition,'oid:=''SH-''||floor(10000+random()*90000)::text;','oid:=gen_random_uuid()::text;');
END $$;
ALTER TABLE public.delivery_tasks ADD COLUMN order_reference text;
ALTER TABLE public.provider_chats ADD COLUMN order_reference text;
ALTER TABLE public.provider_alerts ADD COLUMN order_reference text;
ALTER TABLE public.support_requests ADD COLUMN order_reference text;
UPDATE public.delivery_tasks t SET order_reference=o.id FROM public.orders o WHERE o.id=t.order_id;
UPDATE public.provider_chats t SET order_reference=o.id FROM public.orders o WHERE o.id=t.order_id;
UPDATE public.provider_alerts t SET order_reference=o.id FROM public.orders o WHERE o.id=t.order_id;
UPDATE public.support_requests t SET order_reference=o.id FROM public.orders o WHERE o.id=t.order_id;
CREATE FUNCTION public.shona_copy_order_reference() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 SELECT coalesce(o.order_reference,o.id) INTO NEW.order_reference FROM public.orders o WHERE o.id=NEW.order_id;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.shona_copy_order_reference() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER shona_task_reference BEFORE INSERT OR UPDATE ON public.delivery_tasks FOR EACH ROW EXECUTE FUNCTION public.shona_copy_order_reference();
CREATE TRIGGER shona_chat_reference BEFORE INSERT OR UPDATE ON public.provider_chats FOR EACH ROW EXECUTE FUNCTION public.shona_copy_order_reference();
CREATE TRIGGER shona_alert_reference BEFORE INSERT OR UPDATE ON public.provider_alerts FOR EACH ROW EXECUTE FUNCTION public.shona_copy_order_reference();
CREATE TRIGGER shona_support_reference BEFORE INSERT OR UPDATE ON public.support_requests FOR EACH ROW EXECUTE FUNCTION public.shona_copy_order_reference();
CREATE FUNCTION public.shona_email_order_reference() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE ref text; BEGIN
 IF NEW.data->>'order_id' IS NOT NULL THEN
 SELECT coalesce(order_reference,id) INTO ref FROM public.orders WHERE id=NEW.data->>'order_id';
 IF ref IS NOT NULL THEN NEW.data:=NEW.data||jsonb_build_object('order_reference',ref); END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.shona_email_order_reference() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER shona_email_reference BEFORE INSERT ON public.email_outbox FOR EACH ROW EXECUTE FUNCTION public.shona_email_order_reference();