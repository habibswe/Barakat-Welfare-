import type { Metadata } from "next";
import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { requireMemberContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import {
  ensureCurrentMonthContributions,
  getContributionsForGroup,
  getGroupFinancialSummary,
  getLedgerTransactions,
} from "@/lib/queries/financial";
import { DashboardView } from "@/components/features/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function MemberDashboardPage() {
  const ctx = await requireMemberContext();
  await ensureCurrentMonthContributions(ctx.groupId);
  const today = getDhakaToday();

  const [summary, currentContributions, recentTransactions] = await Promise.all([
    getGroupFinancialSummary(ctx.groupId),
    getContributionsForGroup(ctx.groupId, {
      year: today.year,
      month: today.month,
    }),
    getLedgerTransactions(ctx.groupId, 8),
  ]);

  if (!summary) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Society Financial Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Verified ledger balance and monthly savings progress for{" "}
            {ctx.groupName}.
          </p>
        </div>
        <Link
          href="/submit-deposit"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
        >
          <PlusCircle className="h-4 w-4" />
          Submit Deposit
        </Link>
      </div>

      <DashboardView
        isAdminView={false}
        summary={summary}
        currentYear={today.year}
        currentMonth={today.month}
        currentMonthContributions={currentContributions}
        recentTransactions={recentTransactions}
      />
    </div>
  );
}
