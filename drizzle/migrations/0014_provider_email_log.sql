CREATE TABLE public.provider_email_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL,
  event text NOT NULL,
  recipient text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (application_id, event)
);
GRANT ALL ON public.provider_email_log TO service_role;
ALTER TABLE public.provider_email_log ENABLE ROW LEVEL SECURITY;