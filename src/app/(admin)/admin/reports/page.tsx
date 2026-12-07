import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { formatMonthShort } from "@/lib/finance/dates";
import { addPoisha, subtractPoisha } from "@/lib/finance/money";
import { getServerLocale } from "@/lib/i18n/server";
import {
  getContributionsForGroup,
  getLedgerTransactions,
} from "@/lib/queries/financial";
import {
  ReportsView,
  type MemberReportRow,
  type MonthlyCashflowPoint,
} from "@/components/features/reports/reports-view";

export const metadata: Metadata = {
  title: "Financial Reports",
};

export default async function AdminReportsPage() {
  const [ctx, lang] = await Promise.all([
    requireAdminContext(),
    getServerLocale(),
  ]);
  const isBn = lang === "bn";
  const [ledger, contributions] = await Promise.all([
    getLedgerTransactions(ctx.groupId, 500),
    getContributionsForGroup(ctx.groupId),
  ]);

  const monthlyMap = new Map<
    string,
    { depositsPoisha: number; expensesPoisha: number }
  >();

  for (const entry of ledger) {
    const key = entry.effectiveDate.slice(0, 7);
    const current = monthlyMap.get(key) ?? {
      depositsPoisha: 0,
      expensesPoisha: 0,
    };
    if (entry.entryType === "DEPOSIT_CREDIT") {
      current.depositsPoisha = addPoisha(current.depositsPoisha, entry.amountPoisha);
    } else if (entry.entryType === "EXPENSE_DEBIT") {
      current.expensesPoisha = addPoisha(current.expensesPoisha, entry.amountPoisha);
    } else if (entry.entryType === "EXPENSE_REVERSAL") {
      current.expensesPoisha = subtractPoisha(
        current.expensesPoisha,
        entry.amountPoisha
      );
    }
    monthlyMap.set(key, current);
  }

  const monthlySeries: MonthlyCashflowPoint[] = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, vals]) => {
      const [yStr, mStr] = key.split("-");
      const y = Number.parseInt(yStr ?? "2026", 10);
      const m = Number.parseInt(mStr ?? "1", 10);
      return {
        periodKey: key,
        label: formatMonthShort(y, m, lang),
        depositsPoisha: vals.depositsPoisha,
        expensesPoisha: vals.expensesPoisha,
        netPoisha: subtractPoisha(vals.depositsPoisha, vals.expensesPoisha),
        depositsBdt: Math.trunc(vals.depositsPoisha / 100),
        expensesBdt: Math.trunc(vals.expensesPoisha / 100),
      };
    });

  const memberMap = new Map<string, MemberReportRow>();
  for (const c of contributions) {
    const existing = memberMap.get(c.memberId) ?? {
      memberName: c.fullName,
      email: c.email,
      paidMonths: 0,
      partialMonths: 0,
      pendingMonths: 0,
      overdueMonths: 0,
      totalAllocatedPoisha: 0,
    };
    if (c.derivedStatus === "PAID") existing.paidMonths += 1;
    else if (c.derivedStatus === "PARTIAL") existing.partialMonths += 1;
    else if (c.derivedStatus === "PENDING") existing.pendingMonths += 1;
    else if (c.derivedStatus === "OVERDUE") existing.overdueMonths += 1;
    existing.totalAllocatedPoisha = addPoisha(
      existing.totalAllocatedPoisha,
      c.approvedAllocatedPoisha
    );
    memberMap.set(c.memberId, existing);
  }

  const memberRows = Array.from(memberMap.values()).sort((a, b) =>
    a.memberName.localeCompare(b.memberName)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isBn ? "আর্থিক রিপোর্ট" : "Financial Reports"}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isBn
            ? "মাসিক আয়, নিট খরচ এবং সদস্যদের চাঁদা পরিশোধের হার।"
            : "Monthly inflows, net expenses, and member contribution compliance."}
        </p>
      </div>

      <ReportsView monthlySeries={monthlySeries} memberRows={memberRows} />
    </div>
  );
}
