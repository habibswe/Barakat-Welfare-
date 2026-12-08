-- Super Admin-only atomic backup & restore support.
-- Uses transaction-local GUC `barakat.restore_mode = 'on'` inside SECURITY DEFINER
-- `restore_group_backup` so immutability triggers remain strictly enforced everywhere else.

-- 1. Update immutability trigger functions to honor transaction-local restore mode
CREATE OR REPLACE FUNCTION public.prevent_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_setting('barakat.restore_mode', true) = 'on' THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION '% rows are immutable and cannot be %', TG_TABLE_NAME, TG_OP;
END;
$$;

CREATE OR REPLACE FUNCTION public.protect_posted_expenses()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_setting('barakat.restore_mode', true) = 'on' THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Posted expenses cannot be deleted; use reversal workflow';
  END IF;

  IF OLD.status = 'REVERSED' THEN
    RAISE EXCEPTION 'Reversed expenses cannot be modified';
  END IF;

  IF NEW.group_id IS DISTINCT FROM OLD.group_id
     OR NEW.amount IS DISTINCT FROM OLD.amount
     OR NEW.category IS DISTINCT FROM OLD.category
     OR NEW.description IS DISTINCT FROM OLD.description
     OR NEW.expense_date IS DISTINCT FROM OLD.expense_date
     OR NEW.receipt_path IS DISTINCT FROM OLD.receipt_path
     OR NEW.created_by IS DISTINCT FROM OLD.created_by
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Expense financial fields are immutable; reverse and repost instead';
  END IF;

  RETURN NEW;
END;
$$;

-- 2. Atomic Super Admin restore RPC
CREATE OR REPLACE FUNCTION public.restore_group_backup(
  p_group_id UUID,
  p_payload JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_group JSONB;
  v_restored_counts JSONB;
  v_members_count INT := 0;
  v_contributions_count INT := 0;
  v_deposits_count INT := 0;
  v_expenses_count INT := 0;
  v_ledger_count INT := 0;
BEGIN
  PERFORM public.require_super_admin_member_id(p_group_id);

  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Invalid backup payload';
  END IF;

  -- Enable transaction-local restore mode
  PERFORM set_config('barakat.restore_mode', 'on', true);

  -- Delete existing society data in FK-safe reverse order
  DELETE FROM public.contribution_allocations WHERE group_id = p_group_id;
  DELETE FROM public.payment_proofs WHERE group_id = p_group_id;
  DELETE FROM public.ledger_entries WHERE group_id = p_group_id;
  DELETE FROM public.deposits WHERE group_id = p_group_id;
  DELETE FROM public.contributions WHERE group_id = p_group_id;
  DELETE FROM public.expenses WHERE group_id = p_group_id;
  DELETE FROM public.bank_reconciliations WHERE group_id = p_group_id;
  DELETE FROM public.audit_logs WHERE group_id = p_group_id;
  DELETE FROM public.group_members WHERE group_id = p_group_id;

  -- Restore group settings
  v_group := p_payload -> 'group';
  IF v_group IS NOT NULL AND jsonb_typeof(v_group) = 'object' THEN
    UPDATE public.groups
    SET name = COALESCE(NULLIF(btrim(v_group ->> 'name'), ''), name),
        monthly_contribution_amount = COALESCE((v_group ->> 'monthly_contribution_amount')::NUMERIC(14, 2), monthly_contribution_amount),
        monthly_due_day = COALESCE((v_group ->> 'monthly_due_day')::INT, monthly_due_day),
        currency = COALESCE(NULLIF(v_group ->> 'currency', ''), currency),
        timezone = COALESCE(NULLIF(v_group ->> 'timezone', ''), timezone)
    WHERE id = p_group_id;
  END IF;

  -- Upsert profiles for existing auth.users accounts
  IF jsonb_typeof(p_payload -> 'profiles') = 'array' THEN
    INSERT INTO public.profiles (id, email, username, full_name, phone, address, created_at, updated_at)
    SELECT
      r.id,
      r.email,
      r.username,
      r.full_name,
      r.phone,
      r.address,
      COALESCE(r.created_at, now()),
      COALESCE(r.updated_at, now())
    FROM jsonb_populate_recordset(NULL::public.profiles, p_payload -> 'profiles') AS r
    WHERE r.id IN (SELECT id FROM auth.users)
    ON CONFLICT (id) DO UPDATE
      SET username = EXCLUDED.username,
          full_name = EXCLUDED.full_name,
          phone = EXCLUDED.phone,
          address = EXCLUDED.address;
  END IF;

  -- Restore group_members
  IF jsonb_typeof(p_payload -> 'group_members') = 'array' THEN
    INSERT INTO public.group_members (
      id, group_id, user_id, role, status, joined_month, invited_by, invited_at,
      activated_at, deactivated_at, committee_role, committee_term_end, created_at, updated_at
    )
    SELECT
      r.id,
      p_group_id,
      r.user_id,
      r.role,
      r.status,
      r.joined_month,
      r.invited_by,
      r.invited_at,
      r.activated_at,
      r.deactivated_at,
      COALESCE(r.committee_role, 'MEMBER'),
      r.committee_term_end,
      COALESCE(r.created_at, now()),
      COALESCE(r.updated_at, now())
    FROM jsonb_populate_recordset(NULL::public.group_members, p_payload -> 'group_members') AS r
    WHERE r.user_id IN (SELECT id FROM public.profiles);
    GET DIAGNOSTICS v_members_count = ROW_COUNT;
  END IF;

  -- Restore contributions
  IF jsonb_typeof(p_payload -> 'contributions') = 'array' THEN
    INSERT INTO public.contributions (
      id, group_id, member_id, period_year, period_month, expected_amount, created_at, updated_at
    )
    SELECT
      r.id,
      p_group_id,
      r.member_id,
      r.period_year,
      r.period_month,
      r.expected_amount,
      COALESCE(r.created_at, now()),
      COALESCE(r.updated_at, now())
    FROM jsonb_populate_recordset(NULL::public.contributions, p_payload -> 'contributions') AS r
    WHERE EXISTS (SELECT 1 FROM public.group_members gm WHERE gm.id = r.member_id AND gm.group_id = p_group_id);
    GET DIAGNOSTICS v_contributions_count = ROW_COUNT;
  END IF;

  -- Restore deposits (excluding generated column normalized_bank_reference)
  IF jsonb_typeof(p_payload -> 'deposits') = 'array' THEN
    INSERT INTO public.deposits (
      id, group_id, member_id, submitted_by, amount, deposit_date, bank_reference,
      note, requested_allocations, status, reviewed_by, reviewed_at, rejection_reason,
      created_at, updated_at
    )
    SELECT
      r.id,
      p_group_id,
      r.member_id,
      r.submitted_by,
      r.amount,
      r.deposit_date,
      r.bank_reference,
      r.note,
      COALESCE(r.requested_allocations, '[]'::jsonb),
      r.status,
      r.reviewed_by,
      r.reviewed_at,
      r.rejection_reason,
      COALESCE(r.created_at, now()),
      COALESCE(r.updated_at, now())
    FROM jsonb_populate_recordset(NULL::public.deposits, p_payload -> 'deposits') AS r
    WHERE EXISTS (SELECT 1 FROM public.group_members gm WHERE gm.id = r.member_id AND gm.group_id = p_group_id);
    GET DIAGNOSTICS v_deposits_count = ROW_COUNT;
  END IF;

  -- Restore payment_proofs
  IF jsonb_typeof(p_payload -> 'payment_proofs') = 'array' THEN
    INSERT INTO public.payment_proofs (
      id, deposit_id, group_id, uploaded_by, bucket_id, storage_path,
      original_filename, mime_type, file_size_bytes, created_at
    )
    SELECT
      r.id,
      r.deposit_id,
      p_group_id,
      r.uploaded_by,
      r.bucket_id,
      r.storage_path,
      r.original_filename,
      r.mime_type,
      r.file_size_bytes,
      COALESCE(r.created_at, now())
    FROM jsonb_populate_recordset(NULL::public.payment_proofs, p_payload -> 'payment_proofs') AS r
    WHERE EXISTS (SELECT 1 FROM public.deposits d WHERE d.id = r.deposit_id AND d.group_id = p_group_id);
  END IF;

  -- Restore contribution_allocations
  IF jsonb_typeof(p_payload -> 'contribution_allocations') = 'array' THEN
    INSERT INTO public.contribution_allocations (
      id, group_id, deposit_id, contribution_id, member_id, allocated_amount, allocated_by, created_at
    )
    SELECT
      r.id,
      p_group_id,
      r.deposit_id,
      r.contribution_id,
      r.member_id,
      r.allocated_amount,
      r.allocated_by,
      COALESCE(r.created_at, now())
    FROM jsonb_populate_recordset(NULL::public.contribution_allocations, p_payload -> 'contribution_allocations') AS r
    WHERE EXISTS (SELECT 1 FROM public.deposits d WHERE d.id = r.deposit_id AND d.group_id = p_group_id)
      AND EXISTS (SELECT 1 FROM public.contributions c WHERE c.id = r.contribution_id AND c.group_id = p_group_id);
  END IF;

  -- Restore expenses
  IF jsonb_typeof(p_payload -> 'expenses') = 'array' THEN
    INSERT INTO public.expenses (
      id, group_id, amount, category, description, expense_date, receipt_path,
      status, created_by, reversed_by, reversed_at, reversal_reason, created_at, updated_at
    )
    SELECT
      r.id,
      p_group_id,
      r.amount,
      r.category,
      r.description,
      r.expense_date,
      r.receipt_path,
      r.status,
      r.created_by,
      r.reversed_by,
      r.reversed_at,
      r.reversal_reason,
      COALESCE(r.created_at, now()),
      COALESCE(r.updated_at, now())
    FROM jsonb_populate_recordset(NULL::public.expenses, p_payload -> 'expenses') AS r
    WHERE r.created_by IN (SELECT id FROM public.profiles);
    GET DIAGNOSTICS v_expenses_count = ROW_COUNT;
  END IF;

  -- Restore ledger_entries
  IF jsonb_typeof(p_payload -> 'ledger_entries') = 'array' THEN
    INSERT INTO public.ledger_entries (
      id, group_id, entry_type, direction, amount, deposit_id, expense_id,
      description, effective_date, created_by, created_at
    )
    SELECT
      r.id,
      p_group_id,
      r.entry_type,
      r.direction,
      r.amount,
      r.deposit_id,
      r.expense_id,
      r.description,
      r.effective_date,
      r.created_by,
      COALESCE(r.created_at, now())
    FROM jsonb_populate_recordset(NULL::public.ledger_entries, p_payload -> 'ledger_entries') AS r
    WHERE r.created_by IN (SELECT id FROM public.profiles);
    GET DIAGNOSTICS v_ledger_count = ROW_COUNT;
  END IF;

  -- Restore bank_reconciliations
  IF jsonb_typeof(p_payload -> 'bank_reconciliations') = 'array' THEN
    INSERT INTO public.bank_reconciliations (
      id, group_id, statement_date, bank_balance, ledger_balance, difference,
      notes, reconciled_by, created_at
    )
    SELECT
      r.id,
      p_group_id,
      r.statement_date,
      r.bank_balance,
      r.ledger_balance,
      r.difference,
      r.notes,
      r.reconciled_by,
      COALESCE(r.created_at, now())
    FROM jsonb_populate_recordset(NULL::public.bank_reconciliations, p_payload -> 'bank_reconciliations') AS r
    WHERE r.reconciled_by IN (SELECT id FROM public.profiles);
  END IF;

  -- Restore audit_logs
  IF jsonb_typeof(p_payload -> 'audit_logs') = 'array' THEN
    INSERT INTO public.audit_logs (
      id, group_id, actor_user_id, action, entity_type, entity_id, metadata, created_at
    )
    SELECT
      r.id,
      p_group_id,
      r.actor_user_id,
      r.action,
      r.entity_type,
      r.entity_id,
      COALESCE(r.metadata, '{}'::jsonb),
      COALESCE(r.created_at, now())
    FROM jsonb_populate_recordset(NULL::public.audit_logs, p_payload -> 'audit_logs') AS r;
  END IF;

  -- Re-enable normal immutability and log restore event
  PERFORM set_config('barakat.restore_mode', 'off', true);

  v_restored_counts := jsonb_build_object(
    'members', v_members_count,
    'contributions', v_contributions_count,
    'deposits', v_deposits_count,
    'expenses', v_expenses_count,
    'ledger_entries', v_ledger_count
  );

  INSERT INTO public.audit_logs (group_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_group_id,
    auth.uid(),
    'SYSTEM_BACKUP_RESTORED',
    'groups',
    p_group_id,
    v_restored_counts
  );

  RETURN v_restored_counts;
END;
$$;

REVOKE ALL ON FUNCTION public.restore_group_backup(UUID, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.restore_group_backup(UUID, JSONB) TO authenticated;
