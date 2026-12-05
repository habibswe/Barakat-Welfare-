-- Allow deposit submissions without an uploaded payment proof slip.
-- Admins can still view proofs for deposits that include one.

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
  p_file_size_bytes BIGINT DEFAULT NULL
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
BEGIN
  v_member_id := public.require_active_member_id(p_group_id);

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Deposit amount must be positive';
  END IF;

  IF length(btrim(COALESCE(p_bank_reference, ''))) < 2 THEN
    RAISE EXCEPTION 'Valid bank transaction reference is required';
  END IF;

  IF v_has_proof AND p_storage_path NOT LIKE (p_group_id::text || '/' || auth.uid()::text || '/%') THEN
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
      'has_proof', v_has_proof
    )
  );

  RETURN v_deposit_id;
END;
$$;
