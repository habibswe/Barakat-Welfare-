-- 0013_notifications_and_reconciliation_upgrades.sql
-- Idempotent migration adding:
-- 1. Database-backed notifications table, RLS policies, and automatic deposit event triggers
-- 2. First-class payment_method column on deposits + updated deposit_summaries view & deposit RPCs
-- 3. Optional statement_path column on bank_reconciliations + private bank-statements storage bucket
-- 4. Updated restore_group_backup RPC supporting notifications, payment_method, and statement_path

-- ============================================================================
-- 1. Ensure single SUPER_ADMIN partial unique index (idempotent safeguard)
-- ============================================================================
CREATE UNIQUE INDEX IF NOT EXISTS uq_single_super_admin_per_group
  ON public.group_members (group_id)
  WHERE role = 'SUPER_ADMIN' AND status <> 'INACTIVE';

-- ============================================================================
-- 2. Notifications Table, Indexes, RLS & Grants
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'SYSTEM'
    CHECK (type IN ('DEPOSIT_SUBMITTED', 'DEPOSIT_APPROVED', 'DEPOSIT_REJECTED', 'EXPENSE_POSTED', 'SYSTEM')),
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  body_bn TEXT NOT NULL,
  body_en TEXT NOT NULL,
  link TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread_created
  ON public.notifications (user_id, is_read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_group_created
  ON public.notifications (group_id, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS notifications_select_own ON public.notifications;
CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS notifications_update_own ON public.notifications;
CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

-- ============================================================================
-- 3. Automatic Notifications Trigger for Deposit Submit / Approve / Reject
-- ============================================================================
CREATE OR REPLACE FUNCTION public.notify_on_deposit_events()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member_user_id UUID;
  v_member_name TEXT;
  v_amt_text TEXT;
  v_admin RECORD;
BEGIN
  -- Do not emit duplicate notifications during JSON backup restore
  IF current_setting('barakat.restore_mode', true) = 'on' THEN
    RETURN NEW;
  END IF;

  SELECT
    gm.user_id,
    COALESCE(NULLIF(btrim(p.full_name), ''), NULLIF(btrim(p.username), ''), p.email, 'Member')
  INTO v_member_user_id, v_member_name
  FROM public.group_members gm
  JOIN public.profiles p ON p.id = gm.user_id
  WHERE gm.id = NEW.member_id;

  IF v_member_user_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.amount = trunc(NEW.amount) THEN
    v_amt_text := '৳' || trim(to_char(NEW.amount, 'FM99,99,99,990'));
  ELSE
    v_amt_text := '৳' || trim(to_char(NEW.amount, 'FM99,99,99,990.00'));
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'PENDING' THEN
      -- 1) Confirmation notification to submitting member
      INSERT INTO public.notifications (
        group_id, user_id, type, title_bn, title_en, body_bn, body_en, link, metadata
      )
      VALUES (
        NEW.group_id,
        v_member_user_id,
        'DEPOSIT_SUBMITTED',
        'জমা অনুমোদনের অপেক্ষায়',
        'Deposit awaiting approval',
        'আপনার ' || v_amt_text || ' জমা অনুমোদনের অপেক্ষায় (' || NEW.bank_reference || ')।',
        'Your deposit of ' || v_amt_text || ' is awaiting approval (' || NEW.bank_reference || ').',
        '/submit-deposit',
        jsonb_build_object('deposit_id', NEW.id, 'amount', NEW.amount, 'bank_reference', NEW.bank_reference)
      );

      -- 2) Alert all active ADMIN and SUPER_ADMIN reviewers (except submitter)
      FOR v_admin IN
        SELECT gm.user_id
        FROM public.group_members gm
        WHERE gm.group_id = NEW.group_id
          AND gm.status = 'ACTIVE'
          AND gm.role IN ('ADMIN', 'SUPER_ADMIN')
          AND gm.user_id <> v_member_user_id
      LOOP
        INSERT INTO public.notifications (
          group_id, user_id, type, title_bn, title_en, body_bn, body_en, link, metadata
        )
        VALUES (
          NEW.group_id,
          v_admin.user_id,
          'DEPOSIT_SUBMITTED',
          'নতুন জমার অনুমোদন প্রয়োজন',
          'New deposit requires approval',
          v_member_name || '-এর ' || v_amt_text || ' জমা যাচাইয়ের অপেক্ষায় (' || NEW.bank_reference || ')।',
          'Deposit of ' || v_amt_text || ' by ' || v_member_name || ' awaits verification (' || NEW.bank_reference || ').',
          '/admin/deposits',
          jsonb_build_object('deposit_id', NEW.id, 'amount', NEW.amount, 'bank_reference', NEW.bank_reference)
        );
      END LOOP;

    ELSIF NEW.status = 'APPROVED' THEN
      -- Super Admin proxy auto-approved deposit
      INSERT INTO public.notifications (
        group_id, user_id, type, title_bn, title_en, body_bn, body_en, link, metadata
      )
      VALUES (
        NEW.group_id,
        v_member_user_id,
        'DEPOSIT_APPROVED',
        'জমা অনুমোদিত হয়েছে',
        'Deposit approved',
        'আপনার নামে ' || v_amt_text || ' জমা অনুমোদিত হয়ে লেজারে যুক্ত হয়েছে (' || NEW.bank_reference || ')।',
        'A deposit of ' || v_amt_text || ' was recorded and approved for you (' || NEW.bank_reference || ').',
        '/transactions',
        jsonb_build_object('deposit_id', NEW.id, 'amount', NEW.amount, 'bank_reference', NEW.bank_reference)
      );
    END IF;

  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'PENDING' AND NEW.status = 'APPROVED' THEN
      INSERT INTO public.notifications (
        group_id, user_id, type, title_bn, title_en, body_bn, body_en, link, metadata
      )
      VALUES (
        NEW.group_id,
        v_member_user_id,
        'DEPOSIT_APPROVED',
        'জমা অনুমোদিত হয়েছে',
        'Deposit approved',
        'আপনার ' || v_amt_text || ' জমা অনুমোদিত হয়েছে (' || NEW.bank_reference || ')।',
        'Your deposit of ' || v_amt_text || ' has been approved (' || NEW.bank_reference || ').',
        '/transactions',
        jsonb_build_object('deposit_id', NEW.id, 'amount', NEW.amount, 'bank_reference', NEW.bank_reference)
      );

    ELSIF OLD.status = 'PENDING' AND NEW.status = 'REJECTED' THEN
      INSERT INTO public.notifications (
        group_id, user_id, type, title_bn, title_en, body_bn, body_en, link, metadata
      )
      VALUES (
        NEW.group_id,
        v_member_user_id,
        'DEPOSIT_REJECTED',
        'জমা বাতিল করা হয়েছে',
        'Deposit rejected',
        'আপনার ' || v_amt_text || ' জমা বাতিল হয়েছে (' || NEW.bank_reference || '): ' || COALESCE(NEW.rejection_reason, ''),
        'Your deposit of ' || v_amt_text || ' was rejected (' || NEW.bank_reference || '): ' || COALESCE(NEW.rejection_reason, ''),
        '/submit-deposit',
        jsonb_build_object('deposit_id', NEW.id, 'amount', NEW.amount, 'bank_reference', NEW.bank_reference, 'reason', NEW.rejection_reason)
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_deposit_events ON public.deposits;
CREATE TRIGGER trg_notify_deposit_events
  AFTER INSERT OR UPDATE OF status ON public.deposits
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_deposit_events();

-- ============================================================================
-- 4. First-Class Deposit Payment Method & View / RPC Updates
-- ============================================================================
ALTER TABLE public.deposits
  ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'BANK';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_deposits_payment_method'
  ) THEN
    ALTER TABLE public.deposits
      ADD CONSTRAINT chk_deposits_payment_method
      CHECK (payment_method IN ('BANK', 'CASH', 'BKASH', 'NAGAD'));
  END IF;
END $$;

-- Append d.payment_method at the end of deposit_summaries view to preserve existing column order
CREATE OR REPLACE VIEW public.deposit_summaries
WITH (security_invoker = true) AS
SELECT
  d.id,
  d.group_id,
  d.member_id,
  d.submitted_by,
  p.full_name AS member_name,
  p.email AS member_email,
  d.amount,
  d.deposit_date,
  d.bank_reference,
  d.note,
  d.requested_allocations,
  d.status,
  d.reviewed_by,
  rp.full_name AS reviewed_by_name,
  d.reviewed_at,
  d.rejection_reason,
  COALESCE(SUM(ca.allocated_amount), 0)::NUMERIC(14, 2) AS allocated_amount,
  CASE
    WHEN d.status = 'APPROVED' THEN (d.amount - COALESCE(SUM(ca.allocated_amount), 0))::NUMERIC(14, 2)
    ELSE 0::NUMERIC(14, 2)
  END AS unallocated_amount,
  EXISTS (
    SELECT 1 FROM public.payment_proofs pp WHERE pp.deposit_id = d.id
  ) AS has_proof,
  d.created_at,
  d.updated_at,
  d.payment_method
FROM public.deposits d
JOIN public.profiles p ON p.id = d.submitted_by
LEFT JOIN public.profiles rp ON rp.id = d.reviewed_by
LEFT JOIN public.contribution_allocations ca ON ca.deposit_id = d.id
GROUP BY d.id, p.full_name, p.email, rp.full_name;

DROP FUNCTION IF EXISTS public.submit_deposit(UUID, NUMERIC, DATE, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT, BIGINT);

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

DROP FUNCTION IF EXISTS public.submit_deposit_for_member(UUID, UUID, NUMERIC, DATE, TEXT, TEXT);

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

-- ============================================================================
-- 5. Bank Reconciliation Statement Attachment & Private Storage Bucket
-- ============================================================================
ALTER TABLE public.bank_reconciliations
  ADD COLUMN IF NOT EXISTS statement_path TEXT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'bank-statements',
  'bank-statements',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

DROP POLICY IF EXISTS bank_statements_storage_insert_admin ON storage.objects;
CREATE POLICY bank_statements_storage_insert_admin ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'bank-statements'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    AND public.is_group_admin(((storage.foldername(name))[1])::uuid)
  );

DROP POLICY IF EXISTS bank_statements_storage_select_admin ON storage.objects;
CREATE POLICY bank_statements_storage_select_admin ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'bank-statements'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    AND public.is_group_admin(((storage.foldername(name))[1])::uuid)
  );

DROP FUNCTION IF EXISTS public.record_bank_reconciliation(UUID, DATE, NUMERIC, TEXT);

CREATE OR REPLACE FUNCTION public.record_bank_reconciliation(
  p_group_id UUID,
  p_statement_date DATE,
  p_bank_balance NUMERIC(14, 2),
  p_notes TEXT DEFAULT NULL,
  p_statement_path TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ledger_balance NUMERIC(14, 2);
  v_recon_id UUID;
  v_clean_path TEXT := NULLIF(btrim(COALESCE(p_statement_path, '')), '');
BEGIN
  PERFORM public.require_admin_member_id(p_group_id);

  IF v_clean_path IS NOT NULL AND v_clean_path NOT LIKE (p_group_id::text || '/%') THEN
    RAISE EXCEPTION 'Invalid bank statement storage path';
  END IF;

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
    statement_path,
    reconciled_by
  )
  VALUES (
    p_group_id,
    p_statement_date,
    p_bank_balance,
    v_ledger_balance,
    NULLIF(btrim(COALESCE(p_notes, '')), ''),
    v_clean_path,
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
      'difference', p_bank_balance - v_ledger_balance,
      'has_statement', v_clean_path IS NOT NULL
    )
  );

  RETURN v_recon_id;
END;
$$;

REVOKE ALL ON FUNCTION public.record_bank_reconciliation(UUID, DATE, NUMERIC, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_bank_reconciliation(UUID, DATE, NUMERIC, TEXT, TEXT) TO authenticated;

-- ============================================================================
-- 6. Upgrade restore_group_backup RPC to include notifications & new columns
-- ============================================================================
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
  v_notifications_count INT := 0;
BEGIN
  PERFORM public.require_super_admin_member_id(p_group_id);

  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Invalid backup payload';
  END IF;

  PERFORM set_config('barakat.restore_mode', 'on', true);

  DELETE FROM public.notifications WHERE group_id = p_group_id;
  DELETE FROM public.contribution_allocations WHERE group_id = p_group_id;
  DELETE FROM public.payment_proofs WHERE group_id = p_group_id;
  DELETE FROM public.ledger_entries WHERE group_id = p_group_id;
  DELETE FROM public.deposits WHERE group_id = p_group_id;
  DELETE FROM public.contributions WHERE group_id = p_group_id;
  DELETE FROM public.expenses WHERE group_id = p_group_id;
  DELETE FROM public.bank_reconciliations WHERE group_id = p_group_id;
  DELETE FROM public.audit_logs WHERE group_id = p_group_id;
  DELETE FROM public.group_members WHERE group_id = p_group_id;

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

  IF jsonb_typeof(p_payload -> 'contributions') = 'array' THEN
    INSERT INTO public.contributions (
      id, group_id, member_id, period_year, period_month, expected_amount, due_date, created_at
    )
    SELECT
      r.id,
      p_group_id,
      r.member_id,
      r.period_year,
      r.period_month,
      r.expected_amount,
      COALESCE(r.due_date, public.last_day_of_month(r.period_year, r.period_month)),
      COALESCE(r.created_at, now())
    FROM jsonb_populate_recordset(NULL::public.contributions, p_payload -> 'contributions') AS r
    WHERE EXISTS (SELECT 1 FROM public.group_members gm WHERE gm.id = r.member_id AND gm.group_id = p_group_id);
    GET DIAGNOSTICS v_contributions_count = ROW_COUNT;
  END IF;

  IF jsonb_typeof(p_payload -> 'deposits') = 'array' THEN
    INSERT INTO public.deposits (
      id, group_id, member_id, submitted_by, amount, deposit_date, bank_reference,
      payment_method, note, requested_allocations, status, reviewed_by, reviewed_at,
      rejection_reason, created_at, updated_at
    )
    SELECT
      r.id,
      p_group_id,
      r.member_id,
      r.submitted_by,
      r.amount,
      r.deposit_date,
      r.bank_reference,
      CASE
        WHEN upper(COALESCE(r.payment_method, '')) IN ('BANK', 'CASH', 'BKASH', 'NAGAD')
          THEN upper(r.payment_method)
        ELSE 'BANK'
      END,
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

  IF jsonb_typeof(p_payload -> 'expenses') = 'array' THEN
    INSERT INTO public.expenses (
      id, group_id, amount, category, description, expense_date, receipt_path,
      status, created_by, reversed_by, reversed_at, reversal_reason, created_at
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
      COALESCE(r.created_at, now())
    FROM jsonb_populate_recordset(NULL::public.expenses, p_payload -> 'expenses') AS r
    WHERE r.created_by IN (SELECT id FROM public.profiles);
    GET DIAGNOSTICS v_expenses_count = ROW_COUNT;
  END IF;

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

  IF jsonb_typeof(p_payload -> 'bank_reconciliations') = 'array' THEN
    INSERT INTO public.bank_reconciliations (
      id, group_id, statement_date, bank_balance, ledger_balance,
      notes, statement_path, reconciled_by, created_at
    )
    SELECT
      r.id,
      p_group_id,
      r.statement_date,
      r.bank_balance,
      r.ledger_balance,
      r.notes,
      r.statement_path,
      r.reconciled_by,
      COALESCE(r.created_at, now())
    FROM jsonb_populate_recordset(NULL::public.bank_reconciliations, p_payload -> 'bank_reconciliations') AS r
    WHERE r.reconciled_by IN (SELECT id FROM public.profiles);
  END IF;

  IF jsonb_typeof(p_payload -> 'notifications') = 'array' THEN
    INSERT INTO public.notifications (
      id, group_id, user_id, type, title_bn, title_en, body_bn, body_en,
      link, metadata, is_read, read_at, created_at
    )
    SELECT
      r.id,
      p_group_id,
      r.user_id,
      COALESCE(r.type, 'SYSTEM'),
      COALESCE(r.title_bn, ''),
      COALESCE(r.title_en, ''),
      COALESCE(r.body_bn, ''),
      COALESCE(r.body_en, ''),
      r.link,
      COALESCE(r.metadata, '{}'::jsonb),
      COALESCE(r.is_read, FALSE),
      r.read_at,
      COALESCE(r.created_at, now())
    FROM jsonb_populate_recordset(NULL::public.notifications, p_payload -> 'notifications') AS r
    WHERE r.user_id IN (SELECT id FROM public.profiles);
    GET DIAGNOSTICS v_notifications_count = ROW_COUNT;
  END IF;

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

  PERFORM set_config('barakat.restore_mode', 'off', true);

  v_restored_counts := jsonb_build_object(
    'members', v_members_count,
    'contributions', v_contributions_count,
    'deposits', v_deposits_count,
    'expenses', v_expenses_count,
    'ledger_entries', v_ledger_count,
    'notifications', v_notifications_count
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
