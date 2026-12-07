-- Super Admin proxy deposit entry on behalf of any active member.
-- Auto-approves and credits ledger when entered for another member;
-- stays PENDING if Super Admin records a deposit for themselves (preserving no-self-approval).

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
  v_auto_approve BOOLEAN;
  v_final_status TEXT;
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

  v_auto_approve := (v_target_member.user_id IS DISTINCT FROM auth.uid());
  v_final_status := CASE WHEN v_auto_approve THEN 'APPROVED' ELSE 'PENDING' END;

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
    CASE WHEN v_auto_approve THEN auth.uid() ELSE NULL END,
    CASE WHEN v_auto_approve THEN now() ELSE NULL END
  )
  RETURNING id INTO v_deposit_id;

  IF v_auto_approve THEN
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
  END IF;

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

REVOKE ALL ON FUNCTION public.submit_deposit_for_member(UUID, UUID, NUMERIC, DATE, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_deposit_for_member(UUID, UUID, NUMERIC, DATE, TEXT, TEXT) TO authenticated;
