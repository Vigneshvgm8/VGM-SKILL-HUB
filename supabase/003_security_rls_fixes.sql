-- ====================================================================
-- VGM SKILL HUB - MIGRATION 003: SECURITY & RLS HARDENING
-- Target: Supabase (PostgreSQL 15+)
-- ====================================================================

-- 1. Ensure auth_attempts table exists and enable RLS
CREATE TABLE IF NOT EXISTS public.auth_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier TEXT NOT NULL,
  route TEXT NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 1,
  last_attempt TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  locked_until TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_auth_attempts_identifier ON public.auth_attempts(identifier);

ALTER TABLE public.auth_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access auth_attempts" ON public.auth_attempts;
CREATE POLICY "Service role full access auth_attempts" ON public.auth_attempts
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 2. Restrict direct anon SELECT on certificates to prevent student_email PII harvesting
-- Public certificate verification is served through the backend API (/api/certificates/:id)
-- which strips studentEmail and enrolment PII.
DROP POLICY IF EXISTS "Public certificates read access" ON public.certificates;

DROP POLICY IF EXISTS "Service role full access certificates" ON public.certificates;
CREATE POLICY "Service role full access certificates" ON public.certificates
  FOR ALL TO service_role USING (true) WITH CHECK (true);
