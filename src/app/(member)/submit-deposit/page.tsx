import type { Metadata } from "next";
import { requireMemberContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import { poishaToDecimalString } from "@/lib/finance/money";
import {
  ensureCurrentMonthContributions,
  getContributionsForGroup,
  getGroupFinancialSummary,
  getMemberOwnDeposits,
} from "@/lib/queries/financial";
import { SubmitDepositView } from "@/components/features/deposits/submit-deposit-form";

export const metadata: Metadata = {
  title: "Submit Deposit",
};

export default async function SubmitDepositPage() {
  const ctx = await requireMemberContext();
  await ensureCurrentMonthContributions(ctx.groupId);

  const [summary, allContributions, ownDeposits] = await Promise.all([
    getGroupFinancialSummary(ctx.groupId),
    getContributionsForGroup(ctx.groupId),
    getMemberOwnDeposits(ctx.groupId, ctx.memberId),
  ]);

  const unpaidMonths = allContributions
    .filter((c) => c.memberId === ctx.memberId && c.remainingPoisha > 0)
    .sort((a, b) =>
      a.periodYear !== b.periodYear
        ? a.periodYear - b.periodYear
        : a.periodMonth - b.periodMonth
    )
    .map((c) => ({
      year: c.periodYear,
      month: c.periodMonth,
      remainingPoisha: c.remainingPoisha,
      derivedStatus: c.derivedStatus,
    }));

  const today = getDhakaToday();
  const expectedBdt = poishaToDecimalString(
    summary?.monthlyContributionPoisha ?? 500_000
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Submit Deposit
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Record a bank deposit and attach your payment slip for administrator
          verification.
        </p>
      </div>

      <SubmitDepositView
        defaultDate={today.isoDate}
        defaultYear={today.year}
        defaultMonth={today.month}
        monthlyExpectedBdt={expectedBdt}
        ownDeposits={ownDeposits}
        unpaidMonths={unpaidMonths}
      />
    </div>
  );
}
