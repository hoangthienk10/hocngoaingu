-- =============================================================================
-- Migration: Admin Controls (plan, status, admin_delete_user) & Announcements RLS
-- Project: Tiếng anh cho bé (english-vocab-app)
-- =============================================================================

-- 1. Add account tier (plan) and status columns to public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'free'
    CHECK (plan IN ('free', 'pro', 'vip'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended'));

CREATE INDEX IF NOT EXISTS profiles_plan_idx ON public.profiles (plan);
CREATE INDEX IF NOT EXISTS profiles_status_idx ON public.profiles (status);

-- 2. Extend trigger so non-admins cannot self-escalate role, plan, or status
CREATE OR REPLACE FUNCTION private.prevent_self_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
  active_role text := coalesce(current_setting('role', true), '');
  caller_uid uuid := (SELECT auth.uid());
  admin_count integer;
BEGIN
  IF jwt_role = 'service_role'
     OR (caller_uid IS NULL AND active_role IN ('postgres', 'supabase_admin', 'supabase_auth_admin', 'none', '')) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role <> 'user' THEN
      RAISE EXCEPTION 'Forbidden: self-registration cannot assign role %', NEW.role;
    END IF;
    IF NEW.plan <> 'free' THEN
      RAISE EXCEPTION 'Forbidden: self-registration cannot assign plan %', NEW.plan;
    END IF;
    IF NEW.status <> 'active' THEN
      RAISE EXCEPTION 'Forbidden: self-registration cannot assign status %', NEW.status;
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF (NEW.role IS DISTINCT FROM OLD.role
        OR NEW.plan IS DISTINCT FROM OLD.plan
        OR NEW.status IS DISTINCT FROM OLD.status) THEN
      IF NOT private.is_admin() THEN
        RAISE EXCEPTION 'Forbidden: only admins can modify role, plan, or account status';
      END IF;
    END IF;

    IF OLD.role = 'admin' AND (NEW.role = 'user' OR NEW.status = 'suspended') THEN
      SELECT count(*) INTO admin_count
      FROM public.profiles
      WHERE role = 'admin' AND status = 'active';

      IF admin_count <= 1 THEN
        RAISE EXCEPTION 'Cannot demote or suspend the last active admin account';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 3. Secure Admin RPC to delete a user account (cascades from auth.users -> profiles -> progress -> events)
CREATE OR REPLACE FUNCTION public.admin_delete_user(target_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller_uid uuid := (SELECT auth.uid());
  target_role text;
  admin_count integer;
BEGIN
  IF caller_uid IS NULL OR NOT private.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: only admins can delete user accounts';
  END IF;

  IF target_user_id = caller_uid THEN
    RAISE EXCEPTION 'Cannot delete your own admin account';
  END IF;

  SELECT role INTO target_role
  FROM public.profiles
  WHERE id = target_user_id;

  IF target_role IS NULL THEN
    RETURN false;
  END IF;

  IF target_role = 'admin' THEN
    SELECT count(*) INTO admin_count
    FROM public.profiles
    WHERE role = 'admin';

    IF admin_count <= 1 THEN
      RAISE EXCEPTION 'Cannot delete the last admin account';
    END IF;
  END IF;

  DELETE FROM auth.users WHERE id = target_user_id;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(uuid) TO authenticated, service_role;

-- 4. Broadcast Floating Announcements Table + RLS
CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  variant text NOT NULL DEFAULT 'info' CHECK (variant IN ('info', 'promo', 'warning', 'celebration')),
  target_audience text NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'logged_in', 'free', 'pro', 'vip')),
  cta_label text,
  cta_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz
);

CREATE INDEX IF NOT EXISTS announcements_active_created_idx
  ON public.announcements (is_active, created_at DESC);

GRANT SELECT ON TABLE public.announcements TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.announcements TO authenticated;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY announcements_select_active_public
  ON public.announcements
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true AND (expires_at IS NULL OR expires_at > now()));

CREATE POLICY announcements_select_admin_all
  ON public.announcements
  FOR SELECT
  TO authenticated
  USING (private.is_admin());

CREATE POLICY announcements_admin_insert
  ON public.announcements
  FOR INSERT
  TO authenticated
  WITH CHECK (private.is_admin());

CREATE POLICY announcements_admin_update
  ON public.announcements
  FOR UPDATE
  TO authenticated
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

CREATE POLICY announcements_admin_delete
  ON public.announcements
  FOR DELETE
  TO authenticated
  USING (private.is_admin());
