-- 0003_financial_rpcs.sql
-- Atomic SECURITY DEFINER RPC functions enforcing authorization, row locking,
-- self-approval prevention, ledger invariants, and audit trails.

-- Helper: validate active group member and return member id
CREATE OR REPLACE FUNCTION public.require_active_member_id(p_group_id UUID)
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
    AND status = 'ACTIVE';

  IF v_member_id IS NULL THEN
    RAISE EXCEPTION 'Active group membership required';
  END IF;

  RETURN v_member_id;
END;
$$;

-- Helper: validate active group admin and return member id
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
    AND role = 'ADMIN'
    AND status = 'ACTIVE';

  IF v_member_id IS NULL THEN
    RAISE EXCEPTION 'Administrator privileges required';
  END IF;

  RETURN v_member_id;
END;
$$;

-- 1. Activate an invited member when they first sign in / complete invite
CREATE OR REPLACE FUNCTION public.activate_my_membership()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_gm RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  FOR v_gm IN
    SELECT id, group_id
    FROM public.group_members
    WHERE user_id = auth.uid()
      AND status = 'INVITED'
    FOR UPDATE
  LOOP
    UPDATE public.group_members
    SET status = 'ACTIVE',
        activated_at = now()
    WHERE id = v_gm.id;

    INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
    VALUES (
      v_gm.group_id,
      auth.uid(),
      'MEMBER_ACTIVATED',
      'group_members',
      v_gm.id,
      jsonb_build_object('user_id', auth.uid())
    );
  END LOOP;
END;
$$;

-- 2. Ensure monthly contribution obligations exist for all active members for a given period
CREATE OR REPLACE FUNCTION public.ensure_contributions_for_period(
  p_group_id UUID,
  p_year INT,
  p_month INT
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expected NUMERIC(14, 2);
  v_period_start DATE;
  v_due_date DATE;
  v_inserted INT := 0;
BEGIN
  PERFORM public.require_active_member_id(p_group_id);

  IF p_month < 1 OR p_month > 12 OR p_year < 2020 OR p_year > 2100 THEN
    RAISE EXCEPTION 'Invalid contribution period: %-%.', p_year, p_month;
  END IF;

  SELECT monthly_contribution_amount INTO v_expected
  FROM public.groups
  WHERE id = p_group_id;

  IF v_expected IS NULL THEN
    RAISE EXCEPTION 'Group not found';
  END IF;

  v_period_start := make_date(p_year, p_month, 1);
  v_due_date := public.last_day_of_month(p_year, p_month);

  INSERT INTO public.contributions (
    group_id,
    member_id,
    period_year,
    period_month,
    expected_amount,
    due_date
  )
  SELECT
    p_group_id,
    gm.id,
    p_year,
    p_month,
    v_expected,
    v_due_date
  FROM public.group_members gm
  WHERE gm.group_id = p_group_id
    AND gm.status = 'ACTIVE'
    AND gm.joined_month <= v_period_start
  ON CONFLICT (group_id, member_id, period_year, period_month) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

-- Helper: ensure single member contribution row exists (used for advance/custom allocations)
CREATE OR REPLACE FUNCTION public.ensure_member_contribution_row(
  p_group_id UUID,
  p_member_id UUID,
  p_year INT,
  p_month INT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_contribution_id UUID;
  v_expected NUMERIC(14, 2);
  v_due_date DATE;
BEGIN
  SELECT id INTO v_contribution_id
  FROM public.contributions
  WHERE group_id = p_group_id
    AND member_id = p_member_id
    AND period_year = p_year
    AND period_month = p_month;

  IF v_contribution_id IS NOT NULL THEN
    RETURN v_contribution_id;
  END IF;

  SELECT monthly_contribution_amount INTO v_expected
  FROM public.groups
  WHERE id = p_group_id;

  v_due_date := public.last_day_of_month(p_year, p_month);

  INSERT INTO public.contributions (
    group_id, member_id, period_year, period_month, expected_amount, due_date
  )
  VALUES (p_group_id, p_member_id, p_year, p_month, v_expected, v_due_date)
  ON CONFLICT (group_id, member_id, period_year, period_month) DO UPDATE
    SET expected_amount = public.contributions.expected_amount
  RETURNING id INTO v_contribution_id;

  RETURN v_contribution_id;
END;
$$;

-- 3. Submit deposit + proof metadata atomically
CREATE OR REPLACE FUNCTION public.submit_deposit(
  p_group_id UUID,
  p_amount NUMERIC(14, 2),
  p_deposit_date DATE,
  p_bank_reference TEXT,
  p_note TEXT,
  p_requested_allocations JSONB,
  p_storage_path TEXT,
  p_original_filename TEXT,
  p_mime_type TEXT,
  p_file_size_bytes BIGINT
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
BEGIN
  v_member_id := public.require_active_member_id(p_group_id);

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Deposit amount must be positive';
  END IF;

  IF length(btrim(COALESCE(p_bank_reference, ''))) < 2 THEN
    RAISE EXCEPTION 'Valid bank transaction reference is required';
  END IF;

  IF p_storage_path IS NULL OR p_storage_path NOT LIKE (p_group_id::text || '/' || auth.uid()::text || '/%') THEN
    RAISE EXCEPTION 'Invalid payment proof storage path';
  END IF;

  -- Validate requested allocations array structure and sum <= amount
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

  INSERT INTO public.deposits (
    group_id,
    member_id,
    submitted_by,
    amount,
    deposit_date,
    bank_reference,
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
    NULLIF(btrim(COALESCE(p_note, '')), ''),
    COALESCE(p_requested_allocations, '[]'::jsonb),
    'PENDING'
  )
  RETURNING id INTO v_deposit_id;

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
    p_original_filename,
    p_mime_type,
    p_file_size_bytes
  );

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
      'bank_reference', btrim(p_bank_reference)
    )
  );

  RETURN v_deposit_id;
END;
$$;

-- 4. Atomic admin approval (row-locked, no self-approval, creates 1 ledger credit, allocates, audits)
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

  -- Lock the deposit row to prevent concurrent double-approvals
  SELECT *
  INTO v_deposit
  FROM public.deposits
  WHERE id = p_deposit_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Deposit not found';
  END IF;

  v_reviewer_member_id := public.require_admin_member_id(v_deposit.group_id);

  IF v_deposit.status <> 'PENDING' THEN
    RAISE EXCEPTION 'Deposit has already been reviewed (status: %)', v_deposit.status;
  END IF;

  SELECT user_id INTO v_member_user_id
  FROM public.group_members
  WHERE id = v_deposit.member_id;

  -- Reject self-approval
  IF v_deposit.submitted_by = auth.uid()
     OR v_member_user_id = auth.uid()
     OR v_deposit.member_id = v_reviewer_member_id THEN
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

-- 5. Atomic admin rejection (does NOT change verified balance)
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

  IF v_deposit.status <> 'PENDING' THEN
    RAISE EXCEPTION 'Deposit has already been reviewed (status: %)', v_deposit.status;
  END IF;

  SELECT user_id INTO v_member_user_id
  FROM public.group_members
  WHERE id = v_deposit.member_id;

  IF v_deposit.submitted_by = auth.uid()
     OR v_member_user_id = auth.uid()
     OR v_deposit.member_id = v_reviewer_member_id THEN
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

-- 6. Allocate remaining unallocated credit from an approved deposit
CREATE OR REPLACE FUNCTION public.allocate_approved_deposit(
  p_deposit_id UUID,
  p_year INT,
  p_month INT,
  p_amount NUMERIC(14, 2)
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deposit RECORD;
  v_actor_member_id UUID;
  v_is_admin BOOLEAN;
  v_contribution_id UUID;
  v_allocation_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Allocation amount must be positive';
  END IF;

  SELECT *
  INTO v_deposit
  FROM public.deposits
  WHERE id = p_deposit_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Deposit not found';
  END IF;

  v_actor_member_id := public.require_active_member_id(v_deposit.group_id);
  v_is_admin := public.is_group_admin(v_deposit.group_id);

  -- Only an admin or the deposit-owning member can allocate unallocated credit
  IF NOT v_is_admin AND v_deposit.member_id <> v_actor_member_id THEN
    RAISE EXCEPTION 'Cannot allocate another member''s deposit';
  END IF;

  IF v_deposit.status <> 'APPROVED' THEN
    RAISE EXCEPTION 'Only approved deposits can be allocated';
  END IF;

  v_contribution_id := public.ensure_member_contribution_row(
    v_deposit.group_id,
    v_deposit.member_id,
    p_year,
    p_month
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
    p_amount,
    auth.uid()
  )
  ON CONFLICT (deposit_id, contribution_id) DO UPDATE
    SET allocated_amount = public.contribution_allocations.allocated_amount + EXCLUDED.allocated_amount
  RETURNING id INTO v_allocation_id;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_deposit.group_id,
    auth.uid(),
    'DEPOSIT_ALLOCATED',
    'contribution_allocations',
    v_allocation_id,
    jsonb_build_object(
      'deposit_id', v_deposit.id,
      'period_year', p_year,
      'period_month', p_month,
      'amount', p_amount
    )
  );

  RETURN v_allocation_id;
END;
$$;

-- 7. Post expense + ledger debit atomically (admin-only)
CREATE OR REPLACE FUNCTION public.post_expense(
  p_group_id UUID,
  p_amount NUMERIC(14, 2),
  p_category TEXT,
  p_description TEXT,
  p_expense_date DATE,
  p_receipt_path TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expense_id UUID;
  v_ledger_id UUID;
BEGIN
  PERFORM public.require_admin_member_id(p_group_id);

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Expense amount must be positive';
  END IF;

  INSERT INTO public.expenses (
    group_id,
    amount,
    category,
    description,
    expense_date,
    receipt_path,
    status,
    created_by
  )
  VALUES (
    p_group_id,
    p_amount,
    btrim(p_category),
    btrim(p_description),
    p_expense_date,
    NULLIF(btrim(COALESCE(p_receipt_path, '')), ''),
    'POSTED',
    auth.uid()
  )
  RETURNING id INTO v_expense_id;

  INSERT INTO public.ledger_entries (
    group_id,
    entry_type,
    direction,
    amount,
    expense_id,
    description,
    effective_date,
    created_by
  )
  VALUES (
    p_group_id,
    'EXPENSE_DEBIT',
    'DEBIT',
    p_amount,
    v_expense_id,
    '[' || btrim(p_category) || '] ' || btrim(p_description),
    p_expense_date,
    auth.uid()
  )
  RETURNING id INTO v_ledger_id;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_group_id,
    auth.uid(),
    'EXPENSE_POSTED',
    'expenses',
    v_expense_id,
    jsonb_build_object(
      'amount', p_amount,
      'category', btrim(p_category),
      'expense_date', p_expense_date,
      'ledger_entry_id', v_ledger_id
    )
  );

  RETURN v_expense_id;
END;
$$;

-- 8. Reverse an erroneous expense (creates offsetting ledger credit + audit trail)
CREATE OR REPLACE FUNCTION public.reverse_expense(
  p_expense_id UUID,
  p_reason TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expense RECORD;
  v_clean_reason TEXT;
  v_ledger_id UUID;
BEGIN
  v_clean_reason := btrim(COALESCE(p_reason, ''));
  IF length(v_clean_reason) < 3 THEN
    RAISE EXCEPTION 'A reversal reason (at least 3 characters) is required';
  END IF;

  SELECT *
  INTO v_expense
  FROM public.expenses
  WHERE id = p_expense_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Expense not found';
  END IF;

  PERFORM public.require_admin_member_id(v_expense.group_id);

  IF v_expense.status <> 'POSTED' THEN
    RAISE EXCEPTION 'Expense is already reversed';
  END IF;

  UPDATE public.expenses
  SET status = 'REVERSED',
      reversed_by = auth.uid(),
      reversed_at = now(),
      reversal_reason = v_clean_reason
  WHERE id = v_expense.id;

  INSERT INTO public.ledger_entries (
    group_id,
    entry_type,
    direction,
    amount,
    expense_id,
    description,
    effective_date,
    created_by
  )
  VALUES (
    v_expense.group_id,
    'EXPENSE_REVERSAL',
    'CREDIT',
    v_expense.amount,
    v_expense.id,
    'Reversal of expense: ' || v_expense.description || ' (' || v_clean_reason || ')',
    public.dhaka_today(),
    auth.uid()
  )
  RETURNING id INTO v_ledger_id;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_expense.group_id,
    auth.uid(),
    'EXPENSE_REVERSED',
    'expenses',
    v_expense.id,
    jsonb_build_object(
      'amount', v_expense.amount,
      'reason', v_clean_reason,
      'ledger_entry_id', v_ledger_id
    )
  );

  RETURN v_ledger_id;
END;
$$;

-- 9. Bank reconciliation (computes authoritative ledger balance server-side; never alters ledger)
CREATE OR REPLACE FUNCTION public.record_bank_reconciliation(
  p_group_id UUID,
  p_statement_date DATE,
  p_bank_balance NUMERIC(14, 2),
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ledger_balance NUMERIC(14, 2);
  v_recon_id UUID;
BEGIN
  PERFORM public.require_admin_member_id(p_group_id);

  SELECT COALESCE(SUM(CASE WHEN direction = 'CREDIT' THEN amount ELSE -amount END), 0)::NUMERIC(14, 2)
  INTO v_ledger_balance
  FROM public.ledger_entries
  WHERE group_id = p_group_id;

  INSERT INTO public.bank_reconciliations (
    group_id,
    statement_date,
    bank_balance,
    ledger_balance,
    notes,
    reconciled_by
  )
  VALUES (
    p_group_id,
    p_statement_date,
    p_bank_balance,
    v_ledger_balance,
    NULLIF(btrim(COALESCE(p_notes, '')), ''),
    auth.uid()
  )
  RETURNING id INTO v_recon_id;

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_group_id,
    auth.uid(),
    'BANK_RECONCILED',
    'bank_reconciliations',
    v_recon_id,
    jsonb_build_object(
      'statement_date', p_statement_date,
      'bank_balance', p_bank_balance,
      'ledger_balance', v_ledger_balance,
      'difference', p_bank_balance - v_ledger_balance
    )
  );

  RETURN v_recon_id;
END;
$$;

-- 10. Admin member status update (prevents disabling the last active admin)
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
  v_active_admin_count INT;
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

  PERFORM public.require_admin_member_id(v_target.group_id);

  IF v_target.role = 'ADMIN' AND p_new_status = 'INACTIVE' THEN
    SELECT COUNT(*)::INT INTO v_active_admin_count
    FROM public.group_members
    WHERE group_id = v_target.group_id
      AND role = 'ADMIN'
      AND status = 'ACTIVE';

    IF v_active_admin_count <= 1 THEN
      RAISE EXCEPTION 'Cannot deactivate the last active administrator';
    END IF;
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

-- 11. Admin audit helper for events triggered from server route handlers (e.g., PROOF_VIEWED, MEMBER_INVITED)
CREATE OR REPLACE FUNCTION public.log_admin_audit_event(
  p_group_id UUID,
  p_action TEXT,
  p_entity_type TEXT,
  p_entity_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_log_id UUID;
BEGIN
  PERFORM public.require_admin_member_id(p_group_id);

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (p_group_id, auth.uid(), p_action, p_entity_type, p_entity_id, COALESCE(p_metadata, '{}'::jsonb))
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

-- 12. Update group settings (admin-only, audited)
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
  PERFORM public.require_admin_member_id(p_group_id);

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
