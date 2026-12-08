-- Role-aware deposit self-approval rule:
-- - SUPER_ADMIN: can submit/auto-approve their own deposits and approve/reject their own pending deposits.
-- - ADMIN: cannot approve or reject their own deposits (another ADMIN or SUPER_ADMIN must review).
-- - MEMBER: deposits require ADMIN or SUPER_ADMIN approval.

-- 1. Replace static no-self-review check constraint with a role-aware trigger
ALTER TABLE public.deposits
  DROP CONSTRAINT IF EXISTS chk_deposits_no_self_review;

CREATE OR REPLACE FUNCTION public.enforce_deposit_role_aware_self_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.reviewed_by IS NOT NULL AND NEW.reviewed_by = NEW.submitted_by THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.group_members gm
      WHERE gm.group_id = NEW.group_id
        AND gm.user_id = NEW.reviewed_by
        AND gm.role = 'SUPER_ADMIN'
        AND gm.status = 'ACTIVE'
    ) THEN
      RAISE EXCEPTION 'Only Super Admin can review their own deposit';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_deposits_role_aware_self_review ON public.deposits;
CREATE TRIGGER trg_deposits_role_aware_self_review
BEFORE INSERT OR UPDATE ON public.deposits
FOR EACH ROW
EXECUTE FUNCTION public.enforce_deposit_role_aware_self_review();

-- 2. Update approve_deposit to allow SUPER_ADMIN self-approval while blocking ADMIN self-approval
CREATE OR REPLACE FUNCTION public.approve_deposit(
  p_deposit_id UUID,
  p_allocations JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deposit RECORD;
  v_reviewer_member_id UUID;
  v_reviewer_role TEXT;
  v_member_user_id UUID;
  v_ledger_id UUID;
  v_alloc_source JSONB;
  v_alloc_item JSONB;
  v_year INT;
  v_month INT;
  v_amt NUMERIC(14, 2);
  v_contribution_id UUID;
  v_alloc_total NUMERIC(14, 2) := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_deposit
  FROM public.deposits
  WHERE id = p_deposit_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Deposit not found';
  END IF;

  v_reviewer_member_id := public.require_admin_member_id(v_deposit.group_id);

  SELECT role INTO v_reviewer_role
  FROM public.group_members
  WHERE id = v_reviewer_member_id;

  IF v_deposit.status <> 'PENDING' THEN
    RAISE EXCEPTION 'Deposit has already been reviewed (status: %)', v_deposit.status;
  END IF;

  SELECT user_id INTO v_member_user_id
  FROM public.group_members
  WHERE id = v_deposit.member_id;

  -- Reject self-approval for regular ADMINs (SUPER_ADMIN may self-approve)
  IF v_reviewer_role <> 'SUPER_ADMIN' AND (
    v_deposit.submitted_by = auth.uid()
    OR v_member_user_id = auth.uid()
    OR v_deposit.member_id = v_reviewer_member_id
  ) THEN
    RAISE EXCEPTION 'Admins cannot approve their own deposit';
  END IF;

  UPDATE public.deposits
  SET status = 'APPROVED',
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      rejection_reason = NULL
  WHERE id = v_deposit.id;

  INSERT INTO public.ledger_entries (
    group_id,
    entry_type,
    direction,
    amount,
    deposit_id,
    description,
    effective_date,
    created_by
  )
  VALUES (
    v_deposit.group_id,
    'DEPOSIT_CREDIT',
    'CREDIT',
    v_deposit.amount,
    v_deposit.id,
    'Approved member deposit (' || v_deposit.bank_reference || ')',
    v_deposit.deposit_date,
    auth.uid()
  )
  RETURNING id INTO v_ledger_id;

  v_alloc_source := COALESCE(p_allocations, v_deposit.requested_allocations, '[]'::jsonb);

  IF jsonb_typeof(v_alloc_source) <> 'array' THEN
    RAISE EXCEPTION 'Allocations must be a JSON array';
  END IF;

  FOR v_alloc_item IN SELECT * FROM jsonb_array_elements(v_alloc_source)
  LOOP
    v_year := (v_alloc_item ->> 'year')::INT;
    v_month := (v_alloc_item ->> 'month')::INT;
    v_amt := (v_alloc_item ->> 'amount')::NUMERIC(14, 2);

    IF v_amt IS NULL OR v_amt <= 0 THEN
      RAISE EXCEPTION 'Allocation amount must be positive';
    END IF;

    v_alloc_total := v_alloc_total + v_amt;
    IF v_alloc_total > v_deposit.amount THEN
      RAISE EXCEPTION 'Total allocations exceed approved deposit amount';
    END IF;

    v_contribution_id := public.ensure_member_contribution_row(
      v_deposit.group_id,
      v_deposit.member_id,
      v_year,
      v_month
    );

    INSERT INTO public.contribution_allocations (
      group_id,
      deposit_id,
      contribution_id,
      member_id,
      allocated_amount,
      allocated_by
    )
    VALUES (
      v_deposit.group_id,
      v_deposit.id,
      v_contribution_id,
      v_deposit.member_id,
      v_amt,
      auth.uid()
    )
    ON CONFLICT (deposit_id, contribution_id) DO UPDATE
      SET allocated_amount = public.contribution_allocations.allocated_amount + EXCLUDED.allocated_amount;
  END LOOP;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_deposit.group_id,
    auth.uid(),
    'DEPOSIT_APPROVED',
    'deposits',
    v_deposit.id,
    jsonb_build_object(
      'amount', v_deposit.amount,
      'allocated_amount', v_alloc_total,
      'unallocated_credit', v_deposit.amount - v_alloc_total,
      'ledger_entry_id', v_ledger_id,
      'bank_reference', v_deposit.bank_reference
    )
  );

  RETURN v_ledger_id;
END;
$$;

-- 3. Update reject_deposit to allow SUPER_ADMIN self-review while blocking ADMIN self-review
CREATE OR REPLACE FUNCTION public.reject_deposit(
  p_deposit_id UUID,
  p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deposit RECORD;
  v_reviewer_member_id UUID;
  v_reviewer_role TEXT;
  v_member_user_id UUID;
  v_clean_reason TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_clean_reason := btrim(COALESCE(p_reason, ''));
  IF length(v_clean_reason) < 3 THEN
    RAISE EXCEPTION 'A rejection reason (at least 3 characters) is required';
  END IF;

  SELECT *
  INTO v_deposit
  FROM public.deposits
  WHERE id = p_deposit_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Deposit not found';
  END IF;

  v_reviewer_member_id := public.require_admin_member_id(v_deposit.group_id);

  SELECT role INTO v_reviewer_role
  FROM public.group_members
  WHERE id = v_reviewer_member_id;

  IF v_deposit.status <> 'PENDING' THEN
    RAISE EXCEPTION 'Deposit has already been reviewed (status: %)', v_deposit.status;
  END IF;

  SELECT user_id INTO v_member_user_id
  FROM public.group_members
  WHERE id = v_deposit.member_id;

  IF v_reviewer_role <> 'SUPER_ADMIN' AND (
    v_deposit.submitted_by = auth.uid()
    OR v_member_user_id = auth.uid()
    OR v_deposit.member_id = v_reviewer_member_id
  ) THEN
    RAISE EXCEPTION 'Admins cannot review their own deposit';
  END IF;

  UPDATE public.deposits
  SET status = 'REJECTED',
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      rejection_reason = v_clean_reason
  WHERE id = v_deposit.id;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_deposit.group_id,
    auth.uid(),
    'DEPOSIT_REJECTED',
    'deposits',
    v_deposit.id,
    jsonb_build_object(
      'amount', v_deposit.amount,
      'reason', v_clean_reason,
      'bank_reference', v_deposit.bank_reference
    )
  );
END;
$$;

-- 4. Update submit_deposit_for_member so SUPER_ADMIN proxy deposits auto-approve even for themselves
CREATE OR REPLACE FUNCTION public.submit_deposit_for_member(
  p_group_id UUID,
  p_target_member_id UUID,
  p_amount NUMERIC(14, 2),
  p_deposit_date DATE,
  p_bank_reference TEXT,
  p_note TEXT DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target_member RECORD;
  v_deposit_id UUID;
  v_ledger_id UUID;
  v_auto_approve BOOLEAN := TRUE;
  v_final_status TEXT := 'APPROVED';
BEGIN
  PERFORM public.require_super_admin_member_id(p_group_id);

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Deposit amount must be positive';
  END IF;

  IF length(btrim(COALESCE(p_bank_reference, ''))) < 2 THEN
    RAISE EXCEPTION 'Valid bank transaction reference is required';
  END IF;

  SELECT id, user_id, status
  INTO v_target_member
  FROM public.group_members
  WHERE id = p_target_member_id
    AND group_id = p_group_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target member not found in this society';
  END IF;

  IF v_target_member.status <> 'ACTIVE' THEN
    RAISE EXCEPTION 'Target member must be ACTIVE to record a deposit';
  END IF;

  INSERT INTO public.deposits (
    group_id,
    member_id,
    submitted_by,
    amount,
    deposit_date,
    bank_reference,
    note,
    requested_allocations,
    status,
    reviewed_by,
    reviewed_at
  )
  VALUES (
    p_group_id,
    v_target_member.id,
    v_target_member.user_id,
    p_amount,
    p_deposit_date,
    btrim(p_bank_reference),
    NULLIF(btrim(COALESCE(p_note, '')), ''),
    '[]'::jsonb,
    v_final_status,
    auth.uid(),
    now()
  )
  RETURNING id INTO v_deposit_id;

  INSERT INTO public.ledger_entries (
    group_id,
    entry_type,
    direction,
    amount,
    deposit_id,
    description,
    effective_date,
    created_by
  )
  VALUES (
    p_group_id,
    'DEPOSIT_CREDIT',
    'CREDIT',
    p_amount,
    v_deposit_id,
    'Approved member deposit (' || btrim(p_bank_reference) || ')',
    p_deposit_date,
    auth.uid()
  )
  RETURNING id INTO v_ledger_id;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_group_id,
    auth.uid(),
    'DEPOSIT_SUBMITTED_ON_BEHALF',
    'deposits',
    v_deposit_id,
    jsonb_build_object(
      'target_member_id', v_target_member.id,
      'amount', p_amount,
      'deposit_date', p_deposit_date,
      'bank_reference', btrim(p_bank_reference),
      'auto_approved', v_auto_approve,
      'ledger_entry_id', v_ledger_id
    )
  );

  RETURN v_final_status;
END;
$$;
