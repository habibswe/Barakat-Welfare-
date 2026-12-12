-- 0014_one_deposit_per_month.sql
-- Enforces at most one active (PENDING or APPROVED) deposit per member per
-- calendar month (by deposit_date month) across self-submission, Super Admin
-- proxy submission, and admin approval. Rejected deposits do not block retry.

CREATE OR REPLACE FUNCTION public.submit_deposit(
  p_group_id UUID,
  p_amount NUMERIC(14, 2),
  p_deposit_date DATE,
  p_bank_reference TEXT,
  p_note TEXT,
  p_requested_allocations JSONB,
  p_storage_path TEXT DEFAULT NULL,
  p_original_filename TEXT DEFAULT NULL,
  p_mime_type TEXT DEFAULT NULL,
  p_file_size_bytes BIGINT DEFAULT NULL,
  p_payment_method TEXT DEFAULT 'BANK'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member_id UUID;
  v_deposit_id UUID;
  v_alloc_item JSONB;
  v_alloc_sum NUMERIC(14, 2) := 0;
  v_alloc_amt NUMERIC(14, 2);
  v_has_proof BOOLEAN := (p_storage_path IS NOT NULL AND length(btrim(p_storage_path)) > 0);
  v_method TEXT := upper(btrim(COALESCE(p_payment_method, 'BANK')));
  v_month_start DATE := date_trunc('month', p_deposit_date)::date;
  v_month_end DATE := (date_trunc('month', p_deposit_date) + interval '1 month')::date;
  v_existing_status TEXT;
BEGIN
  v_member_id := public.require_active_member_id(p_group_id);

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Deposit amount must be positive';
  END IF;

  IF length(btrim(COALESCE(p_bank_reference, ''))) < 2 THEN
    RAISE EXCEPTION 'Valid bank transaction reference is required';
  END IF;

  IF v_method NOT IN ('BANK', 'CASH', 'BKASH', 'NAGAD') THEN
    v_method := 'BANK';
  END IF;

  IF v_has_proof AND p_storage_path NOT LIKE (p_group_id::text || '/' || auth.uid()::text || '/%') THEN
    RAISE EXCEPTION 'Invalid payment proof storage path';
  END IF;

  IF p_requested_allocations IS NOT NULL AND jsonb_typeof(p_requested_allocations) <> 'array' THEN
    RAISE EXCEPTION 'requested_allocations must be a JSON array';
  END IF;

  FOR v_alloc_item IN
    SELECT * FROM jsonb_array_elements(COALESCE(p_requested_allocations, '[]'::jsonb))
  LOOP
    v_alloc_amt := (v_alloc_item ->> 'amount')::NUMERIC(14, 2);
    IF v_alloc_amt IS NULL OR v_alloc_amt <= 0 THEN
      RAISE EXCEPTION 'Requested allocation amount must be positive';
    END IF;
    IF (v_alloc_item ->> 'year')::INT NOT BETWEEN 2020 AND 2100
       OR (v_alloc_item ->> 'month')::INT NOT BETWEEN 1 AND 12 THEN
      RAISE EXCEPTION 'Invalid requested allocation period';
    END IF;
    v_alloc_sum := v_alloc_sum + v_alloc_amt;
  END LOOP;

  IF v_alloc_sum > p_amount THEN
    RAISE EXCEPTION 'Requested allocations exceed deposit amount';
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtext('deposit_month:' || p_group_id::text || ':' || v_member_id::text || ':' || to_char(v_month_start, 'YYYY-MM'))
  );

  SELECT d.status
  INTO v_existing_status
  FROM public.deposits d
  WHERE d.group_id = p_group_id
    AND d.member_id = v_member_id
    AND d.deposit_date >= v_month_start
    AND d.deposit_date < v_month_end
    AND d.status IN ('APPROVED', 'PENDING')
  ORDER BY CASE WHEN d.status = 'APPROVED' THEN 0 ELSE 1 END
  LIMIT 1;

  IF v_existing_status = 'APPROVED' THEN
    RAISE EXCEPTION 'ALREADY_DEPOSITED_FOR_MONTH:%', to_char(v_month_start, 'YYYY-MM');
  ELSIF v_existing_status = 'PENDING' THEN
    RAISE EXCEPTION 'PENDING_DEPOSIT_FOR_MONTH:%', to_char(v_month_start, 'YYYY-MM');
  END IF;

  INSERT INTO public.deposits (
    group_id,
    member_id,
    submitted_by,
    amount,
    deposit_date,
    bank_reference,
    payment_method,
    note,
    requested_allocations,
    status
  )
  VALUES (
    p_group_id,
    v_member_id,
    auth.uid(),
    p_amount,
    p_deposit_date,
    btrim(p_bank_reference),
    v_method,
    NULLIF(btrim(COALESCE(p_note, '')), ''),
    COALESCE(p_requested_allocations, '[]'::jsonb),
    'PENDING'
  )
  RETURNING id INTO v_deposit_id;

  IF v_has_proof THEN
    INSERT INTO public.payment_proofs (
      deposit_id,
      group_id,
      uploaded_by,
      bucket_id,
      storage_path,
      original_filename,
      mime_type,
      file_size_bytes
    )
    VALUES (
      v_deposit_id,
      p_group_id,
      auth.uid(),
      'payment-proofs',
      p_storage_path,
      COALESCE(NULLIF(btrim(p_original_filename), ''), 'payment-proof'),
      COALESCE(NULLIF(btrim(p_mime_type), ''), 'application/octet-stream'),
      COALESCE(p_file_size_bytes, 0)
    );
  END IF;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_group_id,
    auth.uid(),
    'DEPOSIT_SUBMITTED',
    'deposits',
    v_deposit_id,
    jsonb_build_object(
      'amount', p_amount,
      'deposit_date', p_deposit_date,
      'bank_reference', btrim(p_bank_reference),
      'payment_method', v_method,
      'has_proof', v_has_proof
    )
  );

  RETURN v_deposit_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_deposit(UUID, NUMERIC, DATE, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT, BIGINT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_deposit(UUID, NUMERIC, DATE, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT, BIGINT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_deposit_for_member(
  p_group_id UUID,
  p_target_member_id UUID,
  p_amount NUMERIC(14, 2),
  p_deposit_date DATE,
  p_bank_reference TEXT,
  p_note TEXT DEFAULT NULL,
  p_payment_method TEXT DEFAULT 'BANK'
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
  v_method TEXT := upper(btrim(COALESCE(p_payment_method, 'BANK')));
  v_month_start DATE := date_trunc('month', p_deposit_date)::date;
  v_month_end DATE := (date_trunc('month', p_deposit_date) + interval '1 month')::date;
  v_existing_status TEXT;
BEGIN
  PERFORM public.require_super_admin_member_id(p_group_id);

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Deposit amount must be positive';
  END IF;

  IF length(btrim(COALESCE(p_bank_reference, ''))) < 2 THEN
    RAISE EXCEPTION 'Valid bank transaction reference is required';
  END IF;

  IF v_method NOT IN ('BANK', 'CASH', 'BKASH', 'NAGAD') THEN
    v_method := 'BANK';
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

  PERFORM pg_advisory_xact_lock(
    hashtext('deposit_month:' || p_group_id::text || ':' || v_target_member.id::text || ':' || to_char(v_month_start, 'YYYY-MM'))
  );

  SELECT d.status
  INTO v_existing_status
  FROM public.deposits d
  WHERE d.group_id = p_group_id
    AND d.member_id = v_target_member.id
    AND d.deposit_date >= v_month_start
    AND d.deposit_date < v_month_end
    AND d.status IN ('APPROVED', 'PENDING')
  ORDER BY CASE WHEN d.status = 'APPROVED' THEN 0 ELSE 1 END
  LIMIT 1;

  IF v_existing_status = 'APPROVED' THEN
    RAISE EXCEPTION 'ALREADY_DEPOSITED_FOR_MONTH:%', to_char(v_month_start, 'YYYY-MM');
  ELSIF v_existing_status = 'PENDING' THEN
    RAISE EXCEPTION 'PENDING_DEPOSIT_FOR_MONTH:%', to_char(v_month_start, 'YYYY-MM');
  END IF;

  INSERT INTO public.deposits (
    group_id,
    member_id,
    submitted_by,
    amount,
    deposit_date,
    bank_reference,
    payment_method,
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
    v_method,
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
      'payment_method', v_method,
      'auto_approved', v_auto_approve,
      'ledger_entry_id', v_ledger_id
    )
  );

  RETURN v_final_status;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_deposit_for_member(UUID, UUID, NUMERIC, DATE, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_deposit_for_member(UUID, UUID, NUMERIC, DATE, TEXT, TEXT, TEXT) TO authenticated;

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
  v_month_start DATE;
  v_month_end DATE;
  v_already_approved_id UUID;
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

  v_month_start := date_trunc('month', v_deposit.deposit_date)::date;
  v_month_end := (date_trunc('month', v_deposit.deposit_date) + interval '1 month')::date;

  PERFORM pg_advisory_xact_lock(
    hashtext('deposit_month:' || v_deposit.group_id::text || ':' || v_deposit.member_id::text || ':' || to_char(v_month_start, 'YYYY-MM'))
  );

  SELECT d.id
  INTO v_already_approved_id
  FROM public.deposits d
  WHERE d.group_id = v_deposit.group_id
    AND d.member_id = v_deposit.member_id
    AND d.id <> v_deposit.id
    AND d.deposit_date >= v_month_start
    AND d.deposit_date < v_month_end
    AND d.status = 'APPROVED'
  LIMIT 1;

  IF v_already_approved_id IS NOT NULL THEN
    RAISE EXCEPTION 'ALREADY_DEPOSITED_FOR_MONTH:%', to_char(v_month_start, 'YYYY-MM');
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
