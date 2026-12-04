import { getDhakaToday } from "@/lib/finance/dates";
import { parseBdtToPoisha } from "@/lib/finance/money";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ContributionDerivedStatus,
  DepositStatus,
  LedgerDirection,
  LedgerEntryType,
  RequestedAllocation,
} from "@/types/domain";

export interface GroupFinancialSummaryData {
  groupId: string;
  groupName: string;
  monthlyContributionPoisha: number;
  verifiedBalancePoisha: number;
  totalApprovedDepositsPoisha: number;
  totalPostedExpensesPoisha: number;
  activeMembersCount: number;
}

export async function ensureCurrentMonthContributions(groupId: string) {
  const supabase = await createSupabaseServerClient();
  const today = getDhakaToday();
  await supabase.rpc("ensure_contributions_for_period", {
    p_group_id: groupId,
    p_year: today.year,
    p_month: today.month,
  });
}

export async function getGroupFinancialSummary(
  groupId: string
): Promise<GroupFinancialSummaryData | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("group_financial_summary")
    .select("*")
    .eq("group_id", groupId)
    .maybeSingle();

  if (!data) return null;

  return {
    groupId: data.group_id,
    groupName: data.group_name,
    monthlyContributionPoisha: parseBdtToPoisha(data.monthly_contribution_amount),
    verifiedBalancePoisha: parseBdtToPoisha(data.verified_balance),
    totalApprovedDepositsPoisha: parseBdtToPoisha(data.total_approved_deposits),
    totalPostedExpensesPoisha: parseBdtToPoisha(data.total_posted_expenses),
    activeMembersCount: data.active_members_count ?? 0,
  };
}

export interface ContributionSummaryItem {
  id: string;
  memberId: string;
  userId: string;
  fullName: string;
  email: string;
  memberStatus: string;
  periodYear: number;
  periodMonth: number;
  expectedPoisha: number;
  approvedAllocatedPoisha: number;
  remainingPoisha: number;
  dueDate: string;
  derivedStatus: ContributionDerivedStatus;
}

export async function getContributionsForGroup(
  groupId: string,
  period?: { year: number; month?: number }
): Promise<ContributionSummaryItem[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("contribution_summaries")
    .select("*")
    .eq("group_id", groupId)
    .order("period_year", { ascending: false })
    .order("period_month", { ascending: false })
    .order("full_name", { ascending: true });

  if (period?.year) {
    query = query.eq("period_year", period.year);
  }
  if (period?.month) {
    query = query.eq("period_month", period.month);
  }

  const { data } = await query;

  return (data ?? []).map((row) => ({
    id: row.id,
    memberId: row.member_id,
    userId: row.user_id,
    fullName: row.full_name || row.email,
    email: row.email,
    memberStatus: row.member_status,
    periodYear: row.period_year,
    periodMonth: row.period_month,
    expectedPoisha: parseBdtToPoisha(row.expected_amount),
    approvedAllocatedPoisha: parseBdtToPoisha(row.approved_allocated_amount),
    remainingPoisha: parseBdtToPoisha(row.remaining_amount),
    dueDate: row.due_date,
    derivedStatus: row.derived_status as ContributionDerivedStatus,
  }));
}

export interface DepositSummaryItem {
  id: string;
  memberId: string;
  submittedBy: string;
  memberName: string;
  memberEmail: string;
  amountPoisha: number;
  allocatedPoisha: number;
  unallocatedPoisha: number;
  depositDate: string;
  bankReference: string;
  note: string | null;
  requestedAllocations: RequestedAllocation[];
  status: DepositStatus;
  reviewedByName: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  hasProof: boolean;
  createdAt: string;
}

function mapDepositRow(row: Record<string, unknown>): DepositSummaryItem {
  const rawReq = Array.isArray(row.requested_allocations)
    ? row.requested_allocations
    : [];
  const requestedAllocations: RequestedAllocation[] = rawReq
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const rec = item as Record<string, unknown>;
      return {
        year: Number(rec.year),
        month: Number(rec.month),
        amount: Number(rec.amount),
      };
    })
    .filter((x): x is RequestedAllocation => x !== null && Number.isFinite(x.year));

  return {
    id: String(row.id),
    memberId: String(row.member_id),
    submittedBy: String(row.submitted_by),
    memberName: String(row.member_name || row.member_email || ""),
    memberEmail: String(row.member_email || ""),
    amountPoisha: parseBdtToPoisha(String(row.amount ?? "0")),
    allocatedPoisha: parseBdtToPoisha(String(row.allocated_amount ?? "0")),
    unallocatedPoisha: parseBdtToPoisha(String(row.unallocated_amount ?? "0")),
    depositDate: String(row.deposit_date),
    bankReference: String(row.bank_reference),
    note: row.note ? String(row.note) : null,
    requestedAllocations,
    status: String(row.status) as DepositStatus,
    reviewedByName: row.reviewed_by_name ? String(row.reviewed_by_name) : null,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : null,
    hasProof: Boolean(row.has_proof),
    createdAt: String(row.created_at),
  };
}

export async function getMemberOwnDeposits(
  groupId: string,
  memberId: string
): Promise<DepositSummaryItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("deposit_summaries")
    .select("*")
    .eq("group_id", groupId)
    .eq("member_id", memberId)
    .order("created_at", { ascending: false });

  return (data ?? []).map((r) => mapDepositRow(r as Record<string, unknown>));
}

export async function getAdminDepositsQueue(
  groupId: string
): Promise<DepositSummaryItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("deposit_summaries")
    .select("*")
    .eq("group_id", groupId)
    .order("created_at", { ascending: false });

  return (data ?? []).map((r) => mapDepositRow(r as Record<string, unknown>));
}

export interface LedgerTransactionItem {
  id: string;
  entryType: LedgerEntryType;
  direction: LedgerDirection;
  amountPoisha: number;
  description: string;
  effectiveDate: string;
  createdAt: string;
  depositId: string | null;
  expenseId: string | null;
}

export async function getLedgerTransactions(
  groupId: string,
  limit = 100
): Promise<LedgerTransactionItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("ledger_entries")
    .select("*")
    .eq("group_id", groupId)
    .order("effective_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []).map((row) => ({
    id: row.id,
    entryType: row.entry_type as LedgerEntryType,
    direction: row.direction as LedgerDirection,
    amountPoisha: parseBdtToPoisha(row.amount),
    description: row.description,
    effectiveDate: row.effective_date,
    createdAt: row.created_at,
    depositId: row.deposit_id,
    expenseId: row.expense_id,
  }));
}
