-- ====================================================================
-- VGM SKILL HUB - MIGRATION 002: STAFF RBAC & LEADS MANAGEMENT
-- Target: Supabase (PostgreSQL 15+)
-- ====================================================================

-- 1. ADMIN USERS (Super Admin & Staff)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id TEXT PRIMARY KEY DEFAULT ('usr-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  mobile TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('super_admin', 'staff')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  token_version INTEGER NOT NULL DEFAULT 1,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_admin_users_email ON public.admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_role_active ON public.admin_users(role, is_active);

-- 2. STAFF MENU-BASED PERMISSIONS
CREATE TABLE IF NOT EXISTS public.staff_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.admin_users(id) ON DELETE CASCADE,
  menu_key TEXT NOT NULL,
  can_view BOOLEAN NOT NULL DEFAULT false,
  can_create BOOLEAN NOT NULL DEFAULT false,
  can_edit BOOLEAN NOT NULL DEFAULT false,
  can_delete BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(user_id, menu_key)
);

CREATE INDEX IF NOT EXISTS idx_staff_permissions_user ON public.staff_permissions(user_id);

-- 3. LEAD UPLOADS HISTORY
CREATE TABLE IF NOT EXISTS public.lead_uploads (
  id TEXT PRIMARY KEY DEFAULT ('upl-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
  file_name TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('excel', 'pdf', 'google_form')),
  total INTEGER NOT NULL DEFAULT 0,
  imported INTEGER NOT NULL DEFAULT 0,
  duplicates INTEGER NOT NULL DEFAULT 0,
  invalid INTEGER NOT NULL DEFAULT 0,
  uploaded_by TEXT NOT NULL,
  uploaded_by_name TEXT NOT NULL DEFAULT 'Super Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_lead_uploads_created ON public.lead_uploads(created_at DESC);

-- 4. LEADS TABLE
CREATE TABLE IF NOT EXISTS public.leads (
  id TEXT PRIMARY KEY DEFAULT ('lead-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
  name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  normalized_mobile TEXT UNIQUE NOT NULL,
  email TEXT DEFAULT '',
  course_interest TEXT DEFAULT '',
  city TEXT DEFAULT '',
  source TEXT NOT NULL CHECK (source IN ('excel', 'pdf', 'google_form')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'converted')),
  assigned_to TEXT REFERENCES public.admin_users(id) ON DELETE SET NULL,
  contacted_by TEXT REFERENCES public.admin_users(id) ON DELETE SET NULL,
  contacted_by_name TEXT DEFAULT '',
  contacted_at TIMESTAMPTZ,
  converted_at TIMESTAMPTZ,
  student_id TEXT REFERENCES public.enrolments(id) ON DELETE SET NULL,
  upload_id TEXT REFERENCES public.lead_uploads(id) ON DELETE SET NULL,
  uploaded_by TEXT DEFAULT 'Super Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_normalized_mobile ON public.leads(normalized_mobile);
CREATE INDEX IF NOT EXISTS idx_leads_contacted_by ON public.leads(contacted_by);
CREATE INDEX IF NOT EXISTS idx_leads_assigned_to ON public.leads(assigned_to);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at DESC);

-- 5. LEAD NOTES TIMELINE
CREATE TABLE IF NOT EXISTS public.lead_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id TEXT NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  staff_id TEXT NOT NULL,
  staff_name TEXT NOT NULL DEFAULT 'Staff',
  note TEXT NOT NULL,
  follow_up_date DATE,
  outcome TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_lead_notes_lead_id ON public.lead_notes(lead_id, created_at DESC);

-- 6. ACTIVITY LOGS (Uploads, Contacts, Permission Changes)
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL DEFAULT 'System',
  actor_role TEXT NOT NULL DEFAULT 'staff',
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs(created_at DESC);

-- 7. ROW LEVEL SECURITY (Service role has full access; block direct anon access)
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
