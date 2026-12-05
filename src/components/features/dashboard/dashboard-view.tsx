import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate, formatMonthLabel } from "@/lib/finance/dates";
import { formatBdt, sumPoisha } from "@/lib/finance/money";
import type {
  ContributionSummaryItem,
  DepositSummaryItem,
  GroupFinancialSummaryData,
  LedgerTransactionItem,
} from "@/lib/queries/financial";
import type { ContributionDerivedStatus } from "@/types/domain";

const CONTRIBUTION_TONES: Record<ContributionDerivedStatus, BadgeTone> = {
  PAID: "success",
  PARTIAL: "info",
  PENDING: "warning",
  OVERDUE: "danger",
};

export function DashboardView({
  isAdminView,
  summary,
  currentYear,
  currentMonth,
  currentMonthContributions,
  recentTransactions,
  pendingDeposits = [],
  ownContributions = [],
  ownDeposits = [],
}: {
  isAdminView: boolean;
  summary: GroupFinancialSummaryData;
  currentYear: number;
  currentMonth: number;
  currentMonthContributions: ContributionSummaryItem[];
  recentTransactions: LedgerTransactionItem[];
  pendingDeposits?: DepositSummaryItem[];
  ownContributions?: ContributionSummaryItem[];
  ownDeposits?: DepositSummaryItem[];
}) {
  const expectedTotalPoisha = sumPoisha(
    currentMonthContributions.map((c) => c.expectedPoisha)
  );
  const collectedTotalPoisha = sumPoisha(
    currentMonthContributions.map((c) => c.approvedAllocatedPoisha)
  );
  const progressPercent =
    expectedTotalPoisha > 0
      ? Math.min(
          100,
          Math.round((collectedTotalPoisha * 100) / expectedTotalPoisha)
        )
      : 0;
  const paidCount = currentMonthContributions.filter(
    (c) => c.derivedStatus === "PAID"
  ).length;

  const ownOverdue = ownContributions.filter(
    (c) => c.derivedStatus === "OVERDUE"
  );
  const ownPendingDeposits = ownDeposits.filter((d) => d.status === "PENDING");
  const latestRejectedDeposit = ownDeposits.find((d) => d.status === "REJECTED");

  return (
    <div className="space-y-6">
      {isAdminView && pendingDeposits.length > 0 ? (
        <Alert
          tone="warning"
          title={`${pendingDeposits.length} pending ${
            pendingDeposits.length === 1 ? "deposit requires" : "deposits require"
          } verification`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Pending deposits are excluded from the verified balance until
              approved by an eligible administrator.
            </span>
            <Link
              href="/admin/deposits"
              className="inline-flex items-center gap-1 font-semibold text-amber-900 underline"
            >
              Review queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Alert>
      ) : null}

      {!isAdminView && ownPendingDeposits.length > 0 ? (
        <Alert
          tone="info"
          title={`${ownPendingDeposits.length} of your deposit ${
            ownPendingDeposits.length === 1 ? "submission is" : "submissions are"
          } awaiting admin approval`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Pending deposits stay private and are only added to the society
              balance once approved by an administrator.
            </span>
            <Link
              href="/submit-deposit"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              View status <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Alert>
      ) : null}

      {!isAdminView && ownOverdue.length > 0 ? (
        <Alert
          tone="error"
          title={`You have ${ownOverdue.length} overdue monthly ${
            ownOverdue.length === 1 ? "contribution" : "contributions"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Total overdue:{" "}
              {formatBdt(sumPoisha(ownOverdue.map((c) => c.remainingPoisha)))}.
            </span>
            <Link
              href="/submit-deposit"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              Submit deposit <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Alert>
      ) : null}

      {!isAdminView && latestRejectedDeposit ? (
        <Alert tone="warning" title="Deposit Rejected">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Ref <span className="font-mono">{latestRejectedDeposit.bankReference}</span> (
              {formatBdt(latestRejectedDeposit.amountPoisha)}) was rejected:{" "}
              {latestRejectedDeposit.rejectionReason || "Contact an administrator."}
            </span>
            <Link
              href="/submit-deposit"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              Resubmit <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Alert>
      ) : null}

      {/* Primary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Verified Group Balance
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-800 tabular-nums">
              {formatBdt(summary.verifiedBalancePoisha)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Approved credits minus net posted expenses
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Total Approved Deposits
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {formatBdt(summary.totalApprovedDepositsPoisha)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Verified bank deposits credited to ledger
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Total Posted Expenses
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {formatBdt(summary.totalPostedExpensesPoisha)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Net expenses after any audited reversals
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Active Members
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {summary.activeMembersCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Monthly target: {formatBdt(summary.monthlyContributionPoisha)} / member
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Current Month Collection Progress */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              {formatMonthLabel(currentYear, currentMonth)} Collection Progress
            </CardTitle>
            <CardDescription>
              {paidCount} of {currentMonthContributions.length} active members
              fully paid ({formatBdt(collectedTotalPoisha)} of{" "}
              {formatBdt(expectedTotalPoisha)} collected)
            </CardDescription>
          </div>
          <span className="text-sm font-semibold text-emerald-800 tabular-nums">
            {progressPercent}%
          </span>
        </CardHeader>
        <CardContent>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-700 transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Admin-only Pending Submissions Table / Cards */}
      {isAdminView ? (
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-600" />
                Pending Deposit Submissions ({pendingDeposits.length})
              </CardTitle>
              <CardDescription>
                Awaiting slip verification and approval. Not counted in verified
                balance.
              </CardDescription>
            </div>
            <Link
              href="/admin/deposits"
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              Open Approval Queue
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {pendingDeposits.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="All caught up"
                  description="There are no pending deposit submissions awaiting review."
                />
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 sm:hidden">
                  {pendingDeposits.slice(0, 5).map((d) => (
                    <div key={d.id} className="space-y-1.5 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-slate-900">{d.memberName}</p>
                        <p className="font-semibold text-slate-900 tabular-nums">
                          {formatBdt(d.amountPoisha)}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{formatDhakaDate(d.depositDate)}</span>
                        <span className="font-mono">{d.bankReference}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden sm:block">
                  <TableContainer>
                    <thead>
                      <tr>
                        <Th>Member</Th>
                        <Th>Date</Th>
                        <Th>Reference</Th>
                        <Th className="text-right">Amount</Th>
                        <Th>Status</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {pendingDeposits.slice(0, 5).map((d) => (
                        <tr key={d.id}>
                          <Td className="font-medium text-slate-900">
                            {d.memberName}
                          </Td>
                          <Td className="whitespace-nowrap">
                            {formatDhakaDate(d.depositDate)}
                          </Td>
                          <Td className="font-mono text-xs">{d.bankReference}</Td>
                          <Td className="text-right font-semibold tabular-nums">
                            {formatBdt(d.amountPoisha)}
                          </Td>
                          <Td>
                            <Badge tone="warning">PENDING</Badge>
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </TableContainer>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Member Contribution Status */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div>
              <CardTitle>
                {formatMonthLabel(currentYear, currentMonth)} Member Status
              </CardTitle>
              <CardDescription>
                Derived from approved allocations.
              </CardDescription>
            </div>
            <Link
              href="/contributions"
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {currentMonthContributions.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No active contributions for this month"
                  description="Contributions appear here for active society members."
                />
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 sm:hidden">
                  {currentMonthContributions.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-2 p-4">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          {c.fullName}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Paid: {formatBdt(c.approvedAllocatedPoisha)}
                        </p>
                      </div>
                      <Badge tone={CONTRIBUTION_TONES[c.derivedStatus]}>
                        {c.derivedStatus}
                      </Badge>
                    </div>
                  ))}
                </div>
                <div className="hidden sm:block">
                  <TableContainer>
                    <thead>
                      <tr>
                        <Th>Member</Th>
                        <Th className="text-right">Paid</Th>
                        <Th>Status</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {currentMonthContributions.map((c) => (
                        <tr key={c.id}>
                          <Td className="font-medium text-slate-900">
                            {c.fullName}
                          </Td>
                          <Td className="text-right tabular-nums">
                            {formatBdt(c.approvedAllocatedPoisha)}
                          </Td>
                          <Td>
                            <Badge tone={CONTRIBUTION_TONES[c.derivedStatus]}>
                              {c.derivedStatus}
                            </Badge>
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </TableContainer>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Recent Verified Transactions */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Verified Transactions</CardTitle>
              <CardDescription>
                Latest approved credits and posted expenses.
              </CardDescription>
            </div>
            <Link
              href="/transactions"
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              Full ledger
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recentTransactions.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No verified transactions yet"
                  description="Approved deposits and expenses will appear here."
                />
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 sm:hidden">
                  {recentTransactions.map((tx) => {
                    const isCredit = tx.direction === "CREDIT";
                    return (
                      <div key={tx.id} className="flex items-center justify-between gap-2 p-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {tx.description}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatDhakaDate(tx.effectiveDate)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-sm font-semibold tabular-nums ${
                            isCredit ? "text-emerald-700" : "text-rose-700"
                          }`}
                        >
                          {formatBdt(
                            isCredit ? tx.amountPoisha : -tx.amountPoisha,
                            { showPlusSign: true }
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="hidden sm:block">
                  <TableContainer>
                    <thead>
                      <tr>
                        <Th>Date</Th>
                        <Th>Description</Th>
                        <Th className="text-right">Amount</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {recentTransactions.map((tx) => {
                        const isCredit = tx.direction === "CREDIT";
                        return (
                          <tr key={tx.id}>
                            <Td className="whitespace-nowrap text-xs">
                              {formatDhakaDate(tx.effectiveDate)}
                            </Td>
                            <Td className="max-w-xs truncate text-sm">
                              {tx.description}
                            </Td>
                            <Td
                              className={`text-right font-semibold tabular-nums ${
                                isCredit ? "text-emerald-700" : "text-rose-700"
                              }`}
                            >
                              {formatBdt(
                                isCredit ? tx.amountPoisha : -tx.amountPoisha,
                                { showPlusSign: true }
                              )}
                            </Td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </TableContainer>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
