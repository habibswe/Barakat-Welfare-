import {
  getDhakaToday,
  getMonthEndIsoDate,
  getMonthStartIsoDate,
} from "@/lib/finance/dates";
import {
  addPoisha,
  parseBdtToPoisha,
  subtractPoisha,
  sumPoisha,
} from "@/lib/finance/money";
import { getPaginationRange } from "@/lib/pagination";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ContributionDerivedStatus,
  DepositPaymentMethod,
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
  const { data, error } = await supabase
    .from("group_financial_summary")
    .select("*")
    .eq("group_id", groupId)
    .maybeSingle();

  if (error) {
    console.error("[queries] Failed to fetch group financial summary:", error.message);
    throw new Error("Unable to load group financial summary.");
  }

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

  const { data, error } = await query;

  if (error) {
    console.error("[queries] Failed to fetch contributions:", error.message);
    throw new Error("Unable to load contribution records.");
  }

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
  paymentMethod: DepositPaymentMethod;
  note: string | null;
  requestedAllocations: RequestedAllocation[];
  status: DepositStatus;
  reviewedByName: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  hasProof: boolean;
  createdAt: string;
}

function inferDepositPaymentMethod(
  rawMethod: unknown,
  note: string | null
): DepositPaymentMethod {
  const upper = typeof rawMethod === "string" ? rawMethod.trim().toUpperCase() : "";
  if (upper === "CASH" || upper === "BKASH" || upper === "NAGAD") {
    return upper;
  }
  if (note) {
    const lowerNote = note.toLowerCase();
    if (lowerNote.includes("bkash") || lowerNote.includes("বিকাশ")) return "BKASH";
    if (lowerNote.includes("nagad") || lowerNote.includes("নগদ (মোবাইল)")) return "NAGAD";
    if (lowerNote.includes("cash") || lowerNote.includes("হাতে-হাতে")) return "CASH";
  }
  return "BANK";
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

  const noteStr = row.note ? String(row.note) : null;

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
    paymentMethod: inferDepositPaymentMethod(row.payment_method, noteStr),
    note: noteStr,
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
  const { data, error } = await supabase
    .from("deposit_summaries")
    .select("*")
    .eq("group_id", groupId)
    .eq("member_id", memberId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[queries] Failed to fetch member deposits:", error.message);
    throw new Error("Unable to load your deposit submissions.");
  }

  return (data ?? []).map((r) => mapDepositRow(r as Record<string, unknown>));
}

export async function getAdminDepositsQueue(
  groupId: string
): Promise<DepositSummaryItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("deposit_summaries")
    .select("*")
    .eq("group_id", groupId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[queries] Failed to fetch admin deposits queue:", error.message);
    throw new Error("Unable to load deposit queue.");
  }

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
  const { data, error } = await supabase
    .from("ledger_entries")
    .select("*")
    .eq("group_id", groupId)
    .order("effective_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[queries] Failed to fetch ledger transactions:", error.message);
    throw new Error("Unable to load verified transactions.");
  }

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

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export async function getLedgerTransactionsPage(
  groupId: string,
  options: {
    page?: number;
    pageSize?: number;
    search?: string;
    entryType?: string;
  } = {}
): Promise<PaginatedResult<LedgerTransactionItem>> {
  const pageSize = options.pageSize ?? 25;
  const { page, from, to } = getPaginationRange(options.page ?? 1, pageSize);
  const cleanSearch = (options.search ?? "").trim().replace(/[%_,()]/g, "");

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("ledger_entries")
    .select("*", { count: "exact" })
    .eq("group_id", groupId)
    .order("effective_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (options.entryType && options.entryType !== "ALL") {
    query = query.eq("entry_type", options.entryType);
  }
  if (cleanSearch) {
    query = query.ilike("description", `%${cleanSearch}%`);
  }

  const { data, count, error } = await query;

  if (error) {
    console.error("[queries] Failed to fetch paginated ledger:", error.message);
    throw new Error("Unable to load verified transactions.");
  }

  return {
    items: (data ?? []).map((row) => ({
      id: row.id,
      entryType: row.entry_type as LedgerEntryType,
      direction: row.direction as LedgerDirection,
      amountPoisha: parseBdtToPoisha(row.amount),
      description: row.description,
      effectiveDate: row.effective_date,
      createdAt: row.created_at,
      depositId: row.deposit_id,
      expenseId: row.expense_id,
    })),
    totalCount: count ?? 0,
    page,
    pageSize,
  };
}

export interface MonthlyStatementMemberRow {
  serial: number;
  memberId: string;
  fullName: string;
  previousPoisha: number;
  thisMonthPoisha: number;
  totalPoisha: number;
  depositDates: string[];
}

export interface MonthlyStatementData {
  year: number;
  month: number;
  monthStart: string;
  monthEnd: string;
  rows: MonthlyStatementMemberRow[];
  previousTotalPoisha: number;
  thisMonthTotalPoisha: number;
  grandTotalDepositedPoisha: number;
  thisMonthExpensesPoisha: number;
  totalExpensesUpToEndPoisha: number;
  netVerifiedBalancePoisha: number;
  availableYears: number[];
}

export async function getMonthlyStatementData(
  groupId: string,
  year: number,
  month: number
): Promise<MonthlyStatementData> {
  const monthStart = getMonthStartIsoDate(year, month);
  const monthEnd = getMonthEndIsoDate(year, month);
  const currentYear = getDhakaToday().year;

  const supabase = await createSupabaseServerClient();

  const [membersRes, depositsRes, ledgerRes] = await Promise.all([
    supabase
      .from("group_members")
      .select(
        `
        id,
        status,
        joined_month,
        invited_at,
        profiles!group_members_user_id_fkey!inner (
          full_name,
          email,
          username
        )
      `
      )
      .eq("group_id", groupId)
      .order("invited_at", { ascending: true }),
    supabase
      .from("deposit_summaries")
      .select("member_id, amount, deposit_date")
      .eq("group_id", groupId)
      .eq("status", "APPROVED")
      .lte("deposit_date", monthEnd)
      .order("deposit_date", { ascending: true }),
    supabase
      .from("ledger_entries")
      .select("entry_type, amount, effective_date")
      .eq("group_id", groupId)
      .in("entry_type", ["EXPENSE_DEBIT", "EXPENSE_REVERSAL"])
      .lte("effective_date", monthEnd),
  ]);

  if (membersRes.error) {
    console.error("[queries] Failed to load members for statement:", membersRes.error.message);
    throw new Error("Unable to load statement members.");
  }
  if (depositsRes.error) {
    console.error("[queries] Failed to load deposits for statement:", depositsRes.error.message);
    throw new Error("Unable to load statement deposits.");
  }
  if (ledgerRes.error) {
    console.error("[queries] Failed to load expenses for statement:", ledgerRes.error.message);
    throw new Error("Unable to load statement expenses.");
  }

  const prevByMember = new Map<string, number>();
  const currByMember = new Map<string, number>();
  const datesByMember = new Map<string, string[]>();
  const yearSet = new Set<number>([currentYear, year]);

  for (const dep of depositsRes.data ?? []) {
    const depDate = String(dep.deposit_date);
    const depYear = Number.parseInt(depDate.slice(0, 4), 10);
    if (Number.isFinite(depYear)) yearSet.add(depYear);

    const amtPoisha = parseBdtToPoisha(String(dep.amount ?? "0"));
    const memberId = String(dep.member_id);

    if (depDate < monthStart) {
      prevByMember.set(
        memberId,
        addPoisha(prevByMember.get(memberId) ?? 0, amtPoisha)
      );
    } else {
      currByMember.set(
        memberId,
        addPoisha(currByMember.get(memberId) ?? 0, amtPoisha)
      );
      const list = datesByMember.get(memberId) ?? [];
      if (!list.includes(depDate)) {
        list.push(depDate);
        datesByMember.set(memberId, list);
      }
    }
  }

  let thisMonthExpensesPoisha = 0;
  let totalExpensesUpToEndPoisha = 0;

  for (const entry of ledgerRes.data ?? []) {
    const amtPoisha = parseBdtToPoisha(String(entry.amount ?? "0"));
    const signed = entry.entry_type === "EXPENSE_REVERSAL" ? -amtPoisha : amtPoisha;
    totalExpensesUpToEndPoisha = addPoisha(totalExpensesUpToEndPoisha, signed);
    if (String(entry.effective_date) >= monthStart) {
      thisMonthExpensesPoisha = addPoisha(thisMonthExpensesPoisha, signed);
    }
  }

  const rows: MonthlyStatementMemberRow[] = [];
  for (const m of membersRes.data ?? []) {
    const previousPoisha = prevByMember.get(m.id) ?? 0;
    const thisMonthPoisha = currByMember.get(m.id) ?? 0;
    const hasActivity = previousPoisha > 0 || thisMonthPoisha > 0;
    const isActiveForPeriod =
      m.status === "ACTIVE" && String(m.joined_month) <= monthEnd;

    if (!isActiveForPeriod && !hasActivity) {
      continue;
    }

    const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    const fullName =
      profile?.full_name || profile?.username || profile?.email || "Member";

    rows.push({
      serial: rows.length + 1,
      memberId: m.id,
      fullName,
      previousPoisha,
      thisMonthPoisha,
      totalPoisha: addPoisha(previousPoisha, thisMonthPoisha),
      depositDates: datesByMember.get(m.id) ?? [],
    });
  }

  const previousTotalPoisha = sumPoisha(rows.map((r) => r.previousPoisha));
  const thisMonthTotalPoisha = sumPoisha(rows.map((r) => r.thisMonthPoisha));
  const grandTotalDepositedPoisha = addPoisha(
    previousTotalPoisha,
    thisMonthTotalPoisha
  );
  const netVerifiedBalancePoisha = subtractPoisha(
    grandTotalDepositedPoisha,
    totalExpensesUpToEndPoisha
  );

  return {
    year,
    month,
    monthStart,
    monthEnd,
    rows,
    previousTotalPoisha,
    thisMonthTotalPoisha,
    grandTotalDepositedPoisha,
    thisMonthExpensesPoisha,
    totalExpensesUpToEndPoisha,
    netVerifiedBalancePoisha,
    availableYears: Array.from(yearSet).sort((a, b) => b - a),
  };
}
