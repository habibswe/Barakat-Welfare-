import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import {
  ensureCurrentMonthContributions,
  getAdminDepositsQueue,
  getContributionsForGroup,
  getGroupFinancialSummary,
  getLedgerTransactions,
} from "@/lib/queries/financial";
import { DashboardView } from "@/components/features/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminDashboardPage() {
  const ctx = await requireAdminContext();
  await ensureCurrentMonthContributions(ctx.groupId);
  const today = getDhakaToday();

  const [summary, currentContributions, recentTransactions, allDeposits] =
    await Promise.all([
      getGroupFinancialSummary(ctx.groupId),
      getContributionsForGroup(ctx.groupId, {
        year: today.year,
        month: today.month,
      }),
      getLedgerTransactions(ctx.groupId, 8),
      getAdminDepositsQueue(ctx.groupId),
    ]);

  if (!summary) {
    return null;
  }

  const pendingDeposits = allDeposits.filter((d) => d.status === "PENDING");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Administrator Overview
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Real-time verified society balance, pending reviews, and monthly
          collection compliance.
        </p>
      </div>

      <DashboardView
        isAdminView
        summary={summary}
        currentYear={today.year}
        currentMonth={today.month}
        currentMonthContributions={currentContributions}
        recentTransactions={recentTransactions}
        pendingDeposits={pendingDeposits}
      />
    </div>
  );
}
