-- 0002_views_and_rls.sql
-- Authorization helpers, derived financial views, and strict RLS policies.

-- Trusted authorization helpers (SECURITY DEFINER to avoid recursive RLS lookups)
CREATE OR REPLACE FUNCTION public.is_group_member(p_group_id UUID)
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
      AND gm.status IN ('ACTIVE', 'INVITED')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_group_member(p_group_id UUID)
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
      AND gm.status = 'ACTIVE'
  );
$$;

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
      AND gm.role = 'ADMIN'
      AND gm.status = 'ACTIVE'
  );
$$;

CREATE OR REPLACE FUNCTION public.shares_group_with_user(p_target_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.group_members self_gm
    JOIN public.group_members target_gm
      ON target_gm.group_id = self_gm.group_id
    WHERE self_gm.user_id = auth.uid()
      AND self_gm.status IN ('ACTIVE', 'INVITED')
      AND target_gm.user_id = p_target_user_id
  );
$$;

-- Derived views (security_invoker = true so caller RLS applies cleanly)
CREATE OR REPLACE VIEW public.contribution_summaries
WITH (security_invoker = true) AS
SELECT
  c.id,
  c.group_id,
  c.member_id,
  gm.user_id,
  p.full_name,
  p.email,
  gm.status AS member_status,
  c.period_year,
  c.period_month,
  c.expected_amount,
  c.due_date,
  COALESCE(SUM(ca.allocated_amount), 0)::NUMERIC(14, 2) AS approved_allocated_amount,
  GREATEST(c.expected_amount - COALESCE(SUM(ca.allocated_amount), 0), 0)::NUMERIC(14, 2) AS remaining_amount,
  CASE
    WHEN COALESCE(SUM(ca.allocated_amount), 0) >= c.expected_amount THEN 'PAID'
    WHEN public.dhaka_today() > c.due_date THEN 'OVERDUE'
    WHEN COALESCE(SUM(ca.allocated_amount), 0) > 0 THEN 'PARTIAL'
    ELSE 'PENDING'
  END AS derived_status,
  c.created_at
FROM public.contributions c
JOIN public.group_members gm ON gm.id = c.member_id
JOIN public.profiles p ON p.id = gm.user_id
LEFT JOIN public.contribution_allocations ca ON ca.contribution_id = c.id
GROUP BY c.id, gm.user_id, p.full_name, p.email, gm.status;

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
  d.updated_at
FROM public.deposits d
JOIN public.profiles p ON p.id = d.submitted_by
LEFT JOIN public.profiles rp ON rp.id = d.reviewed_by
LEFT JOIN public.contribution_allocations ca ON ca.deposit_id = d.id
GROUP BY d.id, p.full_name, p.email, rp.full_name;

CREATE OR REPLACE VIEW public.group_financial_summary
WITH (security_invoker = true) AS
SELECT
  g.id AS group_id,
  g.name AS group_name,
  g.currency,
  g.timezone,
  g.monthly_contribution_amount,
  COALESCE((
    SELECT SUM(CASE WHEN le.direction = 'CREDIT' THEN le.amount ELSE -le.amount END)
    FROM public.ledger_entries le
    WHERE le.group_id = g.id
  ), 0)::NUMERIC(14, 2) AS verified_balance,
  COALESCE((
    SELECT SUM(le.amount)
    FROM public.ledger_entries le
    WHERE le.group_id = g.id AND le.entry_type = 'DEPOSIT_CREDIT'
  ), 0)::NUMERIC(14, 2) AS total_approved_deposits,
  COALESCE((
    SELECT SUM(
      CASE
        WHEN le.entry_type = 'EXPENSE_DEBIT' THEN le.amount
        WHEN le.entry_type = 'EXPENSE_REVERSAL' THEN -le.amount
        ELSE 0
      END
    )
    FROM public.ledger_entries le
    WHERE le.group_id = g.id
  ), 0)::NUMERIC(14, 2) AS total_posted_expenses,
  (
    SELECT COUNT(*)::INT
    FROM public.group_members gm
    WHERE gm.group_id = g.id AND gm.status = 'ACTIVE'
  ) AS active_members_count
FROM public.groups g;

-- Enable RLS on ALL exposed tables (default deny)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contribution_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_reconciliations ENABLE ROW LEVEL SECURITY;

-- 1. profiles policies
CREATE POLICY profiles_select_own_or_group_mate ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.shares_group_with_user(id));

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 2. groups policies
CREATE POLICY groups_select_member ON public.groups
  FOR SELECT TO authenticated
  USING (public.is_group_member(id));

CREATE POLICY groups_update_admin ON public.groups
  FOR UPDATE TO authenticated
  USING (public.is_group_admin(id))
  WITH CHECK (public.is_group_admin(id));

-- 3. group_members policies
CREATE POLICY group_members_select_member ON public.group_members
  FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));

-- Direct client INSERT/UPDATE/DELETE blocked; managed via admin RPCs

-- 4. contributions policies
CREATE POLICY contributions_select_member ON public.contributions
  FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));

-- 5. deposits policies
-- Members see all APPROVED deposits (for group transparency) and their own PENDING/REJECTED deposits.
-- Admins see ALL deposits across statuses.
CREATE POLICY deposits_select_member_or_admin ON public.deposits
  FOR SELECT TO authenticated
  USING (
    public.is_group_admin(group_id)
    OR (
      public.is_group_member(group_id)
      AND (status = 'APPROVED' OR submitted_by = auth.uid())
    )
  );

-- Direct INSERT/UPDATE/DELETE blocked; handled via submit_deposit / approve_deposit / reject_deposit RPCs

-- 6. payment_proofs policies
-- STRICT RULE: Only admins can view payment proofs. Members can NEVER select payment_proofs.
CREATE POLICY payment_proofs_select_admin_only ON public.payment_proofs
  FOR SELECT TO authenticated
  USING (public.is_group_admin(group_id));

-- 7. contribution_allocations policies
CREATE POLICY allocations_select_member ON public.contribution_allocations
  FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));

-- 8. expenses policies (visible to all active/invited group members)
CREATE POLICY expenses_select_member ON public.expenses
  FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));

-- 9. ledger_entries policies (visible to all group members; immutable & RPC-only insert)
CREATE POLICY ledger_entries_select_member ON public.ledger_entries
  FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));

-- 10. audit_logs policies (admin-only read)
CREATE POLICY audit_logs_select_admin_only ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.is_group_admin(group_id));

-- 11. bank_reconciliations policies (admin-only read)
CREATE POLICY bank_reconciliations_select_admin_only ON public.bank_reconciliations
  FOR SELECT TO authenticated
  USING (public.is_group_admin(group_id));
