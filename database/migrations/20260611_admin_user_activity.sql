BEGIN;

CREATE TABLE IF NOT EXISTS public.user_login_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  email TEXT,
  user_name TEXT,
  user_role TEXT,
  login_source TEXT DEFAULT 'backoffice',
  ip_address INET,
  user_agent TEXT,
  logged_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_login_events_user_id
  ON public.user_login_events(user_id);

CREATE INDEX IF NOT EXISTS idx_user_login_events_logged_in_at
  ON public.user_login_events(logged_in_at DESC);

ALTER TABLE public.user_login_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view login events" ON public.user_login_events;
CREATE POLICY "Admins can view login events"
  ON public.user_login_events
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM auth.users
      WHERE auth.users.id = auth.uid()
        AND auth.users.raw_user_meta_data->>'role' = 'Admin'
    )
  );

DROP POLICY IF EXISTS "Service role can manage login events" ON public.user_login_events;
CREATE POLICY "Service role can manage login events"
  ON public.user_login_events
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

COMMIT;

-- Notes:
-- 1. auth.users.last_sign_in_at fournit le dernier login.
-- 2. public.user_login_events conserve l'historique détaillé des connexions.
-- 3. public.audit_logs, déjà présent dans SECURITY_HARDENING.sql, alimente les stats d'utilisation par utilisateur.
