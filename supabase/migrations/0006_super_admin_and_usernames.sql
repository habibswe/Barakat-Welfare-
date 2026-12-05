-- 0006_super_admin_and_usernames.sql
-- Adds 3-tier RBAC (single SUPER_ADMIN, multiple ADMIN, MEMBER),
-- optional unique usernames on profiles for username+password login,
-- and Super Admin-only governance RPCs.

-- 1. Expand group_members.role to support SUPER_ADMIN, ADMIN, MEMBER
DO $$
DECLARE
  v_con RECORD;
BEGIN
  FOR v_con IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.group_members'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE public.group_members DROP CONSTRAINT %I', v_con.conname);
  END LOOP;
END $$;

ALTER TABLE public.group_members
  ADD CONSTRAINT group_members_role_check CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'MEMBER'));

-- Enforce at most ONE Super Admin per group
CREATE UNIQUE INDEX IF NOT EXISTS uq_single_super_admin_per_group
  ON public.group_members (group_id)
  WHERE role = 'SUPER_ADMIN';

-- Promote existing primary admin (habibxswe@gmail.com preferred) to SUPER_ADMIN
DO $$
DECLARE
  v_group RECORD;
  v_target_member_id UUID;
BEGIN
  FOR v_group IN SELECT id FROM public.groups LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = v_group.id AND role = 'SUPER_ADMIN'
    ) THEN
      SELECT gm.id INTO v_target_member_id
      FROM public.group_members gm
      JOIN public.profiles p ON p.id = gm.user_id
      WHERE gm.group_id = v_group.id
        AND lower(p.email) = 'habibxswe@gmail.com'
      LIMIT 1;

      IF v_target_member_id IS NULL THEN
        SELECT gm.id INTO v_target_member_id
        FROM public.group_members gm
        WHERE gm.group_id = v_group.id
          AND gm.role = 'ADMIN'
        ORDER BY gm.created_at ASC
        LIMIT 1;
      END IF;

      IF v_target_member_id IS NOT NULL THEN
        UPDATE public.group_members
        SET role = 'SUPER_ADMIN',
            status = 'ACTIVE',
            activated_at = COALESCE(activated_at, now())
        WHERE id = v_target_member_id;
      END IF;
    END IF;
  END LOOP;
END $$;

-- 2. Add unique case-insensitive username column on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_profiles_username_format'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT chk_profiles_username_format CHECK (
        username IS NULL OR username ~ '^[a-zA-Z0-9_.-]{3,32}$'
      );
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_username_lower
  ON public.profiles (lower(username))
  WHERE username IS NOT NULL;

-- Update auth trigger so username metadata is persisted automatically
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username TEXT;
BEGIN
  v_username := NULLIF(lower(btrim(COALESCE(NEW.raw_user_meta_data ->> 'username', ''))), '');

  INSERT INTO public.profiles (id, email, full_name, phone, username)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NEW.raw_user_meta_data ->> 'phone',
    v_username
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = CASE
          WHEN NULLIF(btrim(EXCLUDED.full_name), '') IS NOT NULL THEN EXCLUDED.full_name
          ELSE public.profiles.full_name
        END,
        username = COALESCE(EXCLUDED.username, public.profiles.username);
  RETURN NEW;
END;
$$;

-- 3. Update admin authorization helpers to recognize both SUPER_ADMIN and ADMIN
CREATE OR REPLACE FUNCTION public.is_group_admin(p_group_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.group_members gm
    WHERE gm.group_id = p_group_id
      AND gm.user_id = auth.uid()
      AND gm.role IN ('SUPER_ADMIN', 'ADMIN')
      AND gm.status = 'ACTIVE'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(p_group_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.group_members gm
    WHERE gm.group_id = p_group_id
      AND gm.user_id = auth.uid()
      AND gm.role = 'SUPER_ADMIN'
      AND gm.status = 'ACTIVE'
  );
$$;

CREATE OR REPLACE FUNCTION public.require_admin_member_id(p_group_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id INTO v_member_id
  FROM public.group_members
  WHERE group_id = p_group_id
    AND user_id = auth.uid()
    AND role IN ('SUPER_ADMIN', 'ADMIN')
    AND status = 'ACTIVE';

  IF v_member_id IS NULL THEN
    RAISE EXCEPTION 'Administrator privileges required';
  END IF;

  RETURN v_member_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.require_super_admin_member_id(p_group_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id INTO v_member_id
  FROM public.group_members
  WHERE group_id = p_group_id
    AND user_id = auth.uid()
    AND role = 'SUPER_ADMIN'
    AND status = 'ACTIVE';

  IF v_member_id IS NULL THEN
    RAISE EXCEPTION 'Super Administrator privileges required';
  END IF;

  RETURN v_member_id;
END;
$$;

-- Restrict direct groups table UPDATE strictly to SUPER_ADMIN
DROP POLICY IF EXISTS groups_update_admin ON public.groups;
CREATE POLICY groups_update_super_admin ON public.groups
  FOR UPDATE TO authenticated
  USING (public.is_super_admin(id))
  WITH CHECK (public.is_super_admin(id));

-- 4. Restrict member status updates strictly to SUPER_ADMIN
CREATE OR REPLACE FUNCTION public.update_member_status(
  p_member_id UUID,
  p_new_status TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target RECORD;
BEGIN
  IF p_new_status NOT IN ('ACTIVE', 'INACTIVE') THEN
    RAISE EXCEPTION 'Invalid member status: %', p_new_status;
  END IF;

  SELECT *
  INTO v_target
  FROM public.group_members
  WHERE id = p_member_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member not found';
  END IF;

  PERFORM public.require_super_admin_member_id(v_target.group_id);

  IF v_target.role = 'SUPER_ADMIN' AND p_new_status = 'INACTIVE' THEN
    RAISE EXCEPTION 'Cannot deactivate the Super Admin account';
  END IF;

  UPDATE public.group_members
  SET status = p_new_status,
      activated_at = CASE
        WHEN p_new_status = 'ACTIVE' AND activated_at IS NULL THEN now()
        ELSE activated_at
      END
  WHERE id = v_target.id;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_target.group_id,
    auth.uid(),
    'MEMBER_STATUS_UPDATED',
    'group_members',
    v_target.id,
    jsonb_build_object(
      'previous_status', v_target.status,
      'new_status', p_new_status
    )
  );
END;
$$;

-- 5. Restrict society settings updates strictly to SUPER_ADMIN
CREATE OR REPLACE FUNCTION public.update_group_settings(
  p_group_id UUID,
  p_name TEXT,
  p_monthly_contribution_amount NUMERIC(14, 2)
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_name TEXT;
BEGIN
  PERFORM public.require_super_admin_member_id(p_group_id);

  v_clean_name := btrim(COALESCE(p_name, ''));
  IF length(v_clean_name) < 3 THEN
    RAISE EXCEPTION 'Group name must be at least 3 characters';
  END IF;

  IF p_monthly_contribution_amount IS NULL OR p_monthly_contribution_amount <= 0 THEN
    RAISE EXCEPTION 'Monthly contribution amount must be positive';
  END IF;

  UPDATE public.groups
  SET name = v_clean_name,
      monthly_contribution_amount = p_monthly_contribution_amount
  WHERE id = p_group_id;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_group_id,
    auth.uid(),
    'GROUP_SETTINGS_UPDATED',
    'groups',
    p_group_id,
    jsonb_build_object(
      'name', v_clean_name,
      'monthly_contribution_amount', p_monthly_contribution_amount
    )
  );
END;
$$;

-- 6. Super Admin-only role promotion/demotion between ADMIN and MEMBER
CREATE OR REPLACE FUNCTION public.update_member_role(
  p_member_id UUID,
  p_new_role TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target RECORD;
BEGIN
  IF p_new_role NOT IN ('ADMIN', 'MEMBER') THEN
    RAISE EXCEPTION 'Role must be ADMIN or MEMBER';
  END IF;

  SELECT *
  INTO v_target
  FROM public.group_members
  WHERE id = p_member_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member not found';
  END IF;

  PERFORM public.require_super_admin_member_id(v_target.group_id);

  IF v_target.role = 'SUPER_ADMIN' THEN
    RAISE EXCEPTION 'Cannot change the Super Admin role';
  END IF;

  IF v_target.role = p_new_role THEN
    RETURN;
  END IF;

  UPDATE public.group_members
  SET role = p_new_role
  WHERE id = v_target.id;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_target.group_id,
    auth.uid(),
    'MEMBER_ROLE_UPDATED',
    'group_members',
    v_target.id,
    jsonb_build_object(
      'previous_role', v_target.role,
      'new_role', p_new_role
    )
  );
END;
$$;

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated, service_role;
