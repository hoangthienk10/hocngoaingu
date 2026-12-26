-- =============================================================================
-- Migration: Profiles, Learning Progress, Learning Events & Strict RLS Policies
-- Project: Tiếng anh cho bé (english-vocab-app)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. PROFILES TABLE (maps 1:1 to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE,
  email text NOT NULL,
  phone text,
  contact_type text NOT NULL DEFAULT 'email' CHECK (contact_type IN ('email', 'phone')),
  verified boolean NOT NULL DEFAULT true,
  verified_at timestamptz,
  name text NOT NULL DEFAULT 'Học viên',
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  estimated_level text CHECK (estimated_level IS NULL OR estimated_level IN ('Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1')),
  completed_lessons_count integer NOT NULL DEFAULT 0 CHECK (completed_lessons_count >= 0),
  stage text NOT NULL DEFAULT 'primary_1_2' CHECK (stage IN ('preschool', 'primary_1_2', 'primary_3_5')),
  mascot text NOT NULL DEFAULT 'bunny' CHECK (mascot IN ('bear', 'bunny', 'cat', 'fox', 'dino', 'panda')),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_active_at timestamptz NOT NULL DEFAULT now()
);

-- Ensure columns exist if profiles table was created previously
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username text UNIQUE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS contact_type text NOT NULL DEFAULT 'email';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT true;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS estimated_level text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS completed_lessons_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS stage text NOT NULL DEFAULT 'primary_1_2';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mascot text NOT NULL DEFAULT 'bunny';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_active_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS profiles_username_lower_idx
  ON public.profiles (lower(username))
  WHERE username IS NOT NULL;

CREATE INDEX IF NOT EXISTS profiles_role_idx
  ON public.profiles (role);

CREATE INDEX IF NOT EXISTS profiles_created_at_idx
  ON public.profiles (created_at DESC);

-- Helper function to check admin role without causing infinite RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin(check_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = check_uid AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, service_role;

-- Trigger: prevent non-admin users from escalating their own role
CREATE OR REPLACE FUNCTION public.prevent_self_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' AND NEW.role <> 'user' THEN
    RAISE EXCEPTION 'Forbidden: self-registration cannot assign role %', NEW.role;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
    IF NOT public.is_admin(auth.uid()) THEN
      RAISE EXCEPTION 'Forbidden: only admins can modify user roles';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_self_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_self_role_escalation
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_self_role_escalation();

-- Trigger: auto-create profile on Supabase Auth signup (always role = 'user')
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    email,
    name,
    role,
    verified,
    verified_at,
    created_at,
    last_active_at
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'name', ''), split_part(COALESCE(NEW.email, 'user'), '@', 1)),
    'user',
    NEW.email_confirmed_at IS NOT NULL,
    NEW.email_confirmed_at,
    COALESCE(NEW.created_at, now()),
    now()
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.profiles;
CREATE POLICY profiles_select_own_or_admin
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id AND role = 'user');

DROP POLICY IF EXISTS profiles_update_own_or_admin ON public.profiles;
CREATE POLICY profiles_update_own_or_admin
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = id OR public.is_admin(auth.uid()));

-- 2. USER LEARNING PROGRESS SNAPSHOT (1 row per user_id)
CREATE TABLE IF NOT EXISTS public.user_learning_progress (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  stars_by_lesson jsonb NOT NULL DEFAULT '{}'::jsonb,
  completed_slugs text[] NOT NULL DEFAULT '{}'::text[],
  total_stars integer NOT NULL DEFAULT 0 CHECK (total_stars >= 0),
  streak_days integer NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  last_studied_date text,
  review_sessions_count integer NOT NULL DEFAULT 0 CHECK (review_sessions_count >= 0),
  last_placement_level text CHECK (last_placement_level IS NULL OR last_placement_level IN ('Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1')),
  last_placement_score integer CHECK (last_placement_score IS NULL OR (last_placement_score >= 0 AND last_placement_score <= 100)),
  ai_lessons jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_learning_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS progress_select_own_or_admin ON public.user_learning_progress;
CREATE POLICY progress_select_own_or_admin
  ON public.user_learning_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS progress_insert_own ON public.user_learning_progress;
CREATE POLICY progress_insert_own
  ON public.user_learning_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS progress_update_own ON public.user_learning_progress;
CREATE POLICY progress_update_own
  ON public.user_learning_progress
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS progress_delete_own ON public.user_learning_progress;
CREATE POLICY progress_delete_own
  ON public.user_learning_progress
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 3. LEARNING EVENTS LOG (lesson_completed, review_session_completed, placement_completed)
CREATE TABLE IF NOT EXISTS public.learning_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (
    event_type IN (
      'lesson_completed',
      'review_session_completed',
      'placement_completed'
    )
  ),
  lesson_slug text,
  score integer CHECK (score IS NULL OR (score >= 0 AND score <= 100)),
  stars integer CHECK (stars IS NULL OR (stars >= 0 AND stars <= 3)),
  estimated_level text CHECK (estimated_level IS NULL OR estimated_level IN ('Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS learning_events_user_created_idx
  ON public.learning_events (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS learning_events_type_created_idx
  ON public.learning_events (event_type, created_at DESC);

ALTER TABLE public.learning_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS events_select_own_or_admin ON public.learning_events;
CREATE POLICY events_select_own_or_admin
  ON public.learning_events
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS events_insert_own ON public.learning_events;
CREATE POLICY events_insert_own
  ON public.learning_events
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Append-only: no UPDATE or DELETE policy for regular authenticated users on learning_events
