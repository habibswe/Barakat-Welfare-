-- 0001_core_schema.sql
-- Core schema, constraints, partial unique indexes, and immutability triggers
-- for Barakat Welfare Society.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper: exact last calendar day of (year, month)
CREATE OR REPLACE FUNCTION public.last_day_of_month(p_year INT, p_month INT)
RETURNS DATE
LANGUAGE sql
IMMUTABLE
STRICT
AS $$
  SELECT (date_trunc('month', make_date(p_year, p_month, 1)) + INTERVAL '1 month - 1 day')::date;
$$;

-- Helper: current calendar date in Asia/Dhaka
CREATE OR REPLACE FUNCTION public.dhaka_today()
RETURNS DATE
LANGUAGE sql
STABLE
AS $$
  SELECT (now() AT TIME ZONE 'Asia/Dhaka')::date;
$$;

-- Helper: updated_at timestamp trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_profiles_email_lower ON public.profiles (lower(email));

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision profile row when an auth user is created (via invite or bootstrap)
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NEW.raw_user_meta_data ->> 'phone'
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = CASE
          WHEN NULLIF(btrim(EXCLUDED.full_name), '') IS NOT NULL THEN EXCLUDED.full_name
          ELSE public.profiles.full_name
        END;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- 2. groups
CREATE TABLE public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  currency TEXT NOT NULL DEFAULT 'BDT' CHECK (currency = 'BDT'),
  timezone TEXT NOT NULL DEFAULT 'Asia/Dhaka' CHECK (timezone = 'Asia/Dhaka'),
  monthly_contribution_amount NUMERIC(14, 2) NOT NULL DEFAULT 5000.00 CHECK (monthly_contribution_amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_groups_updated_at
  BEFORE UPDATE ON public.groups
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.groups (name, slug, currency, timezone, monthly_contribution_amount)
VALUES ('Barakat Welfare Society', 'barakat-welfare-society', 'BDT', 'Asia/Dhaka', 5000.00)
ON CONFLICT (slug) DO NOTHING;

-- 3. group_members
CREATE TABLE public.group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'MEMBER')),
  status TEXT NOT NULL DEFAULT 'INVITED' CHECK (status IN ('INVITED', 'ACTIVE', 'INACTIVE')),
  joined_month DATE NOT NULL DEFAULT date_trunc('month', (now() AT TIME ZONE 'Asia/Dhaka')::date)::date,
  invited_by UUID REFERENCES public.profiles(id),
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  activated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_group_members_group_user UNIQUE (group_id, user_id),
  CONSTRAINT uq_group_members_id_group UNIQUE (id, group_id),
  CONSTRAINT chk_joined_month_first_day CHECK (EXTRACT(DAY FROM joined_month) = 1)
);

CREATE INDEX idx_group_members_user_id ON public.group_members (user_id);
CREATE INDEX idx_group_members_group_status ON public.group_members (group_id, status);

CREATE TRIGGER trg_group_members_updated_at
  BEFORE UPDATE ON public.group_members
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. contributions (status is NEVER stored; derived strictly from approved allocations + due_date)
CREATE TABLE public.contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE RESTRICT,
  member_id UUID NOT NULL,
  period_year INT NOT NULL CHECK (period_year BETWEEN 2020 AND 2100),
  period_month INT NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  expected_amount NUMERIC(14, 2) NOT NULL DEFAULT 5000.00 CHECK (expected_amount > 0),
  due_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_contributions_member_group FOREIGN KEY (member_id, group_id)
    REFERENCES public.group_members(id, group_id) ON DELETE RESTRICT,
  CONSTRAINT uq_contributions_member_period UNIQUE (group_id, member_id, period_year, period_month),
  CONSTRAINT uq_contributions_id_group_member UNIQUE (id, group_id, member_id),
  CONSTRAINT chk_contributions_due_date_month_end CHECK (
    due_date = public.last_day_of_month(period_year, period_month)
  )
);

CREATE INDEX idx_contributions_group_period ON public.contributions (group_id, period_year, period_month);
CREATE INDEX idx_contributions_member ON public.contributions (member_id);

-- 5. deposits
CREATE TABLE public.deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE RESTRICT,
  member_id UUID NOT NULL,
  submitted_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  deposit_date DATE NOT NULL,
  bank_reference TEXT NOT NULL CHECK (length(btrim(bank_reference)) BETWEEN 2 AND 120),
  normalized_bank_reference TEXT GENERATED ALWAYS AS (upper(btrim(bank_reference))) STORED,
  note TEXT,
  requested_allocations JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_deposits_member_group FOREIGN KEY (member_id, group_id)
    REFERENCES public.group_members(id, group_id) ON DELETE RESTRICT,
  CONSTRAINT uq_deposits_id_group_member UNIQUE (id, group_id, member_id),
  CONSTRAINT chk_deposits_no_self_review CHECK (
    reviewed_by IS NULL OR reviewed_by IS DISTINCT FROM submitted_by
  ),
  CONSTRAINT chk_deposits_review_metadata CHECK (
    (status = 'PENDING' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR (status = 'APPROVED' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
    OR (status = 'REJECTED' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL AND length(btrim(COALESCE(rejection_reason, ''))) > 0)
  )
);

-- Prevent duplicate active/approved bank references within the same group
CREATE UNIQUE INDEX uq_deposits_active_bank_ref
  ON public.deposits (group_id, normalized_bank_reference)
  WHERE status <> 'REJECTED';

CREATE INDEX idx_deposits_group_status_created ON public.deposits (group_id, status, created_at DESC);
CREATE INDEX idx_deposits_member_created ON public.deposits (member_id, created_at DESC);

CREATE TRIGGER trg_deposits_updated_at
  BEFORE UPDATE ON public.deposits
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Ensure deposit submitter matches the member's user_id (cannot submit for another user)
CREATE OR REPLACE FUNCTION public.enforce_deposit_owner_match()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_member_user_id UUID;
BEGIN
  SELECT user_id INTO v_member_user_id
  FROM public.group_members
  WHERE id = NEW.member_id AND group_id = NEW.group_id;

  IF v_member_user_id IS NULL THEN
    RAISE EXCEPTION 'Member does not belong to target group';
  END IF;

  IF v_member_user_id IS DISTINCT FROM NEW.submitted_by THEN
    RAISE EXCEPTION 'Deposits can only be submitted for your own membership';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_deposits_owner_match
  BEFORE INSERT ON public.deposits
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_deposit_owner_match();

-- 6. payment_proofs (private; SELECT restricted strictly to admins)
CREATE TABLE public.payment_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deposit_id UUID NOT NULL UNIQUE REFERENCES public.deposits(id) ON DELETE RESTRICT,
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE RESTRICT,
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  bucket_id TEXT NOT NULL DEFAULT 'payment-proofs' CHECK (bucket_id = 'payment-proofs'),
  storage_path TEXT NOT NULL UNIQUE,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 5242880),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_payment_proofs_group ON public.payment_proofs (group_id, created_at DESC);

-- 7. contribution_allocations
CREATE TABLE public.contribution_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE RESTRICT,
  deposit_id UUID NOT NULL,
  contribution_id UUID NOT NULL,
  member_id UUID NOT NULL,
  allocated_amount NUMERIC(14, 2) NOT NULL CHECK (allocated_amount > 0),
  allocated_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_alloc_deposit_contribution UNIQUE (deposit_id, contribution_id),
  CONSTRAINT fk_alloc_deposit_same_member FOREIGN KEY (deposit_id, group_id, member_id)
    REFERENCES public.deposits(id, group_id, member_id) ON DELETE RESTRICT,
  CONSTRAINT fk_alloc_contribution_same_member FOREIGN KEY (contribution_id, group_id, member_id)
    REFERENCES public.contributions(id, group_id, member_id) ON DELETE RESTRICT
);

CREATE INDEX idx_allocations_deposit ON public.contribution_allocations (deposit_id);
CREATE INDEX idx_allocations_contribution ON public.contribution_allocations (contribution_id);
CREATE INDEX idx_allocations_member ON public.contribution_allocations (member_id);

-- Enforce that allocations only apply to APPROVED deposits and never exceed deposit.amount
CREATE OR REPLACE FUNCTION public.enforce_allocation_invariants()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_deposit_amount NUMERIC(14, 2);
  v_deposit_status TEXT;
  v_already_allocated NUMERIC(14, 2);
BEGIN
  SELECT amount, status
  INTO v_deposit_amount, v_deposit_status
  FROM public.deposits
  WHERE id = NEW.deposit_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Deposit not found';
  END IF;

  IF v_deposit_status <> 'APPROVED' THEN
    RAISE EXCEPTION 'Allocations are only allowed on approved deposits';
  END IF;

  SELECT COALESCE(SUM(allocated_amount), 0)
  INTO v_already_allocated
  FROM public.contribution_allocations
  WHERE deposit_id = NEW.deposit_id
    AND id IS DISTINCT FROM NEW.id;

  IF v_already_allocated + NEW.allocated_amount > v_deposit_amount THEN
    RAISE EXCEPTION 'Total allocated amount (%) exceeds approved deposit amount (%)',
      v_already_allocated + NEW.allocated_amount, v_deposit_amount;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_enforce_allocation_invariants
  BEFORE INSERT OR UPDATE ON public.contribution_allocations
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_allocation_invariants();

-- 8. expenses
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE RESTRICT,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  category TEXT NOT NULL CHECK (length(btrim(category)) BETWEEN 2 AND 80),
  description TEXT NOT NULL CHECK (length(btrim(description)) BETWEEN 3 AND 500),
  expense_date DATE NOT NULL,
  receipt_path TEXT,
  status TEXT NOT NULL DEFAULT 'POSTED' CHECK (status IN ('POSTED', 'REVERSED')),
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reversed_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reversed_at TIMESTAMPTZ,
  reversal_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_expense_reversal_fields CHECK (
    (status = 'POSTED' AND reversed_by IS NULL AND reversed_at IS NULL AND reversal_reason IS NULL)
    OR (status = 'REVERSED' AND reversed_by IS NOT NULL AND reversed_at IS NOT NULL AND length(btrim(COALESCE(reversal_reason, ''))) >= 3)
  )
);

CREATE INDEX idx_expenses_group_date ON public.expenses (group_id, expense_date DESC, created_at DESC);

-- Prevent silent deletion or modification of posted expense amounts/details
CREATE OR REPLACE FUNCTION public.protect_posted_expenses()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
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

CREATE TRIGGER trg_protect_posted_expenses
  BEFORE UPDATE OR DELETE ON public.expenses
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_posted_expenses();

-- 9. ledger_entries (authoritative financial source of truth)
CREATE TABLE public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE RESTRICT,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('DEPOSIT_CREDIT', 'EXPENSE_DEBIT', 'EXPENSE_REVERSAL')),
  direction TEXT NOT NULL CHECK (direction IN ('CREDIT', 'DEBIT')),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  deposit_id UUID REFERENCES public.deposits(id) ON DELETE RESTRICT,
  expense_id UUID REFERENCES public.expenses(id) ON DELETE RESTRICT,
  description TEXT NOT NULL,
  effective_date DATE NOT NULL,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_ledger_entry_linkage CHECK (
    (entry_type = 'DEPOSIT_CREDIT' AND direction = 'CREDIT' AND deposit_id IS NOT NULL AND expense_id IS NULL)
    OR (entry_type = 'EXPENSE_DEBIT' AND direction = 'DEBIT' AND expense_id IS NOT NULL AND deposit_id IS NULL)
    OR (entry_type = 'EXPENSE_REVERSAL' AND direction = 'CREDIT' AND expense_id IS NOT NULL AND deposit_id IS NULL)
  )
);

CREATE UNIQUE INDEX uq_ledger_deposit_credit
  ON public.ledger_entries (deposit_id)
  WHERE entry_type = 'DEPOSIT_CREDIT';

CREATE UNIQUE INDEX uq_ledger_expense_debit
  ON public.ledger_entries (expense_id)
  WHERE entry_type = 'EXPENSE_DEBIT';

CREATE UNIQUE INDEX uq_ledger_expense_reversal
  ON public.ledger_entries (expense_id)
  WHERE entry_type = 'EXPENSE_REVERSAL';

CREATE INDEX idx_ledger_group_date ON public.ledger_entries (group_id, effective_date DESC, created_at DESC);

CREATE OR REPLACE FUNCTION public.prevent_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION '% rows are immutable and cannot be %', TG_TABLE_NAME, TG_OP;
END;
$$;

CREATE TRIGGER trg_ledger_entries_immutable
  BEFORE UPDATE OR DELETE ON public.ledger_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_mutation();

-- 10. audit_logs (immutable)
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE RESTRICT,
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_group_created ON public.audit_logs (group_id, created_at DESC);
CREATE INDEX idx_audit_logs_action ON public.audit_logs (group_id, action, created_at DESC);

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_mutation();

-- 11. bank_reconciliations
CREATE TABLE public.bank_reconciliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE RESTRICT,
  statement_date DATE NOT NULL,
  bank_balance NUMERIC(14, 2) NOT NULL,
  ledger_balance NUMERIC(14, 2) NOT NULL,
  difference NUMERIC(14, 2) GENERATED ALWAYS AS (bank_balance - ledger_balance) STORED,
  notes TEXT,
  reconciled_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_bank_reconciliations_group_date
  ON public.bank_reconciliations (group_id, statement_date DESC, created_at DESC);

CREATE TRIGGER trg_bank_reconciliations_immutable
  BEFORE UPDATE OR DELETE ON public.bank_reconciliations
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_mutation();
