-- Committee designations (organization titles) & monthly due day configuration
-- Does not alter 3-tier security RBAC (SUPER_ADMIN / ADMIN / MEMBER).

ALTER TABLE public.groups
  ADD COLUMN IF NOT EXISTS monthly_due_day INT NOT NULL DEFAULT 20;

ALTER TABLE public.groups
  DROP CONSTRAINT IF EXISTS chk_groups_monthly_due_day;

ALTER TABLE public.groups
  ADD CONSTRAINT chk_groups_monthly_due_day
  CHECK (monthly_due_day BETWEEN 1 AND 28);

ALTER TABLE public.group_members
  ADD COLUMN IF NOT EXISTS committee_role TEXT NOT NULL DEFAULT 'MEMBER',
  ADD COLUMN IF NOT EXISTS committee_term_end DATE;

ALTER TABLE public.group_members
  DROP CONSTRAINT IF EXISTS chk_group_members_committee_role;

ALTER TABLE public.group_members
  ADD CONSTRAINT chk_group_members_committee_role
  CHECK (
    committee_role IN (
      'PRESIDENT',
      'VICE_PRESIDENT',
      'GENERAL_SECRETARY',
      'JOINT_SECRETARY',
      'TREASURER',
      'AUDIT_SECRETARY',
      'RELIGIOUS_SECRETARY',
      'MEMBER'
    )
  );

-- Update group settings RPC to also support monthly_due_day
CREATE OR REPLACE FUNCTION public.update_group_settings(
  p_group_id UUID,
  p_name TEXT,
  p_monthly_contribution_amount NUMERIC(14, 2),
  p_monthly_due_day INT DEFAULT 20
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

  IF p_monthly_due_day IS NULL OR p_monthly_due_day NOT BETWEEN 1 AND 28 THEN
    RAISE EXCEPTION 'Monthly due day must be between 1 and 28';
  END IF;

  UPDATE public.groups
  SET name = v_clean_name,
      monthly_contribution_amount = p_monthly_contribution_amount,
      monthly_due_day = p_monthly_due_day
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
      'monthly_contribution_amount', p_monthly_contribution_amount,
      'monthly_due_day', p_monthly_due_day
    )
  );
END;
$$;

-- Super Admin-only organizational committee position assignment
CREATE OR REPLACE FUNCTION public.update_committee_role(
  p_member_id UUID,
  p_committee_role TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target RECORD;
BEGIN
  IF p_committee_role NOT IN (
    'PRESIDENT',
    'VICE_PRESIDENT',
    'GENERAL_SECRETARY',
    'JOINT_SECRETARY',
    'TREASURER',
    'AUDIT_SECRETARY',
    'RELIGIOUS_SECRETARY',
    'MEMBER'
  ) THEN
    RAISE EXCEPTION 'Invalid committee position';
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

  IF v_target.committee_role = p_committee_role THEN
    RETURN;
  END IF;

  UPDATE public.group_members
  SET committee_role = p_committee_role
  WHERE id = v_target.id;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_target.group_id,
    auth.uid(),
    'COMMITTEE_ROLE_UPDATED',
    'group_members',
    v_target.id,
    jsonb_build_object(
      'from', v_target.committee_role,
      'to', p_committee_role
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.update_committee_role(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_committee_role(UUID, TEXT) TO authenticated;
