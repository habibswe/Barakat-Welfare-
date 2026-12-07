"use client";

import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate, formatMonthLabel } from "@/lib/finance/dates";
import { formatBdt, formatLocalizedNumber, sumPoisha } from "@/lib/finance/money";
import { translateContributionStatus, translateDepositStatus } from "@/lib/i18n/labels";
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
  const { lang } = usePreferences();
  const isBn = lang === "bn";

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
          title={
            isBn
              ? `${formatLocalizedNumber(pendingDeposits.length, lang)}টি অপেক্ষমাণ ডিপোজিট যাচাই প্রয়োজন`
              : `${pendingDeposits.length} pending ${
                  pendingDeposits.length === 1 ? "deposit requires" : "deposits require"
                } verification`
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {isBn
                ? "অপেক্ষমাণ ডিপোজিট অনুমোদিত না হওয়া পর্যন্ত যাচাইকৃত ব্যালেন্সে যোগ হয় না।"
                : "Pending deposits are excluded from the verified balance until approved by an eligible administrator."}
            </span>
            <Link
              href="/admin/deposits"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              {isBn ? "অ্যাপ্রুভাল কিউ দেখুন" : "Review queue"}{" "}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Alert>
      ) : null}

      {!isAdminView && ownPendingDeposits.length > 0 ? (
        <Alert
          tone="info"
          title={
            isBn
              ? `আপনার ${formatLocalizedNumber(ownPendingDeposits.length, lang)}টি ডিপোজিট অ্যাডমিন অনুমোদনের অপেক্ষায় রয়েছে`
              : `${ownPendingDeposits.length} of your deposit ${
                  ownPendingDeposits.length === 1 ? "submission is" : "submissions are"
                } awaiting admin approval`
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {isBn
                ? "অ্যাডমিন অনুমোদনের পরেই এটি সোসাইটির ব্যালেন্সে যোগ হবে।"
                : "Pending deposits stay private and are only added to the society balance once approved by an administrator."}
            </span>
            <Link
              href="/submit-deposit"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              {isBn ? "অবস্থা দেখুন" : "View status"}{" "}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Alert>
      ) : null}

      {!isAdminView && ownOverdue.length > 0 ? (
        <Alert
          tone="error"
          title={
            isBn
              ? `আপনার ${formatLocalizedNumber(ownOverdue.length, lang)} মাসের চাঁদা বকেয়া রয়েছে`
              : `You have ${ownOverdue.length} overdue monthly ${
                  ownOverdue.length === 1 ? "contribution" : "contributions"
                }`
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {isBn ? "মোট বকেয়া: " : "Total overdue: "}
              {formatBdt(
                sumPoisha(ownOverdue.map((c) => c.remainingPoisha)),
                { locale: lang }
              )}
              .{" "}
              <span className="text-xs opacity-90">
                {isBn
                  ? "(প্রতি মাসের ২০ তারিখের মধ্যে চাঁদা জমা দিতে হয়।)"
                  : "(Monthly contribution is due by the 20th of each month.)"}
              </span>
            </span>
            <Link
              href="/submit-deposit"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              {isBn ? "জমা দিন" : "Submit deposit"}{" "}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Alert>
      ) : null}

      {!isAdminView && latestRejectedDeposit ? (
        <Alert
          tone="warning"
          title={isBn ? "ডিপোজিট বাতিল হয়েছে" : "Deposit Rejected"}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {isBn ? "রেফ " : "Ref "}
              <span className="font-mono">{latestRejectedDeposit.bankReference}</span> (
              {formatBdt(latestRejectedDeposit.amountPoisha, { locale: lang })})
              {isBn ? " বাতিল হয়েছে: " : " was rejected: "}
              {latestRejectedDeposit.rejectionReason ||
                (isBn ? "অ্যাডমিনের সাথে যোগাযোগ করুন।" : "Contact an administrator.")}
            </span>
            <Link
              href="/submit-deposit"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              {isBn ? "পুনরায় জমা দিন" : "Resubmit"}{" "}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Alert>
      ) : null}

      {/* Primary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isBn ? "যাচাইকৃত মোট ব্যালেন্স" : "Verified Group Balance"}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-800 tabular-nums dark:text-emerald-400">
              {formatBdt(summary.verifiedBalancePoisha, { locale: lang })}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? "অনুমোদিত জমা থেকে নিট খরচ বাদে"
                : "Approved credits minus net posted expenses"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isBn ? "মোট অনুমোদিত জমা" : "Total Approved Deposits"}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
              {formatBdt(summary.totalApprovedDepositsPoisha, { locale: lang })}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? "লেজারে যুক্ত যাচাইকৃত জমা"
                : "Verified deposits credited to ledger"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isBn ? "মোট খরচ" : "Total Posted Expenses"}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
              {formatBdt(summary.totalPostedExpensesPoisha, { locale: lang })}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? "রিভার্সাল সমন্বয়ের পর নিট খরচ"
                : "Net expenses after any audited reversals"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isBn ? "সক্রিয় সদস্য" : "Active Members"}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
              {formatLocalizedNumber(summary.activeMembersCount, lang)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? `মাসিক চাঁদা: ${formatBdt(summary.monthlyContributionPoisha, { locale: lang })} / সদস্য`
                : `Monthly target: ${formatBdt(summary.monthlyContributionPoisha)} / member`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Current Month Collection Progress */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              {isBn
                ? `${formatMonthLabel(currentYear, currentMonth, lang)} সংগ্রহের অগ্রগতি`
                : `${formatMonthLabel(currentYear, currentMonth)} Collection Progress`}
            </CardTitle>
            <CardDescription>
              {isBn
                ? `${formatLocalizedNumber(currentMonthContributions.length, lang)} জন সক্রিয় সদস্যের মধ্যে ${formatLocalizedNumber(paidCount, lang)} জন পরিশোধ করেছেন (${formatBdt(expectedTotalPoisha, { locale: lang })}-এর মধ্যে ${formatBdt(collectedTotalPoisha, { locale: lang })} সংগৃহীত)`
                : `${paidCount} of ${currentMonthContributions.length} active members fully paid (${formatBdt(collectedTotalPoisha)} of ${formatBdt(expectedTotalPoisha)} collected)`}
            </CardDescription>
          </div>
          <span className="text-sm font-semibold text-emerald-800 tabular-nums dark:text-emerald-400">
            {formatLocalizedNumber(progressPercent, lang)}%
          </span>
        </CardHeader>
        <CardContent>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-700 transition-all dark:bg-emerald-500"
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
                <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                {isBn
                  ? `অপেক্ষমাণ ডিপোজিট (${formatLocalizedNumber(pendingDeposits.length, lang)})`
                  : `Pending Deposit Submissions (${pendingDeposits.length})`}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? "অ্যাডমিন যাচাই ও অনুমোদনের অপেক্ষায়। যাচাইকৃত ব্যালেন্সে গণনা হয়নি।"
                  : "Awaiting verification and approval. Not counted in verified balance."}
              </CardDescription>
            </div>
            <Link
              href="/admin/deposits"
              className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              {isBn ? "অ্যাপ্রুভাল কিউ খুলুন" : "Open Approval Queue"}
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {pendingDeposits.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title={isBn ? "সব যাচাই সম্পন্ন" : "All caught up"}
                  description={
                    isBn
                      ? "পর্যালোচনার জন্য কোনো অপেক্ষমাণ ডিপোজিট নেই।"
                      : "There are no pending deposit submissions awaiting review."
                  }
                />
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 sm:hidden dark:divide-slate-800">
                  {pendingDeposits.slice(0, 5).map((d) => (
                    <div key={d.id} className="space-y-1.5 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {d.memberName}
                        </p>
                        <p className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                          {formatBdt(d.amountPoisha, { locale: lang })}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>{formatDhakaDate(d.depositDate, lang)}</span>
                        <span className="font-mono">{d.bankReference}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden sm:block">
                  <TableContainer>
                    <thead>
                      <tr>
                        <Th>{isBn ? "সদস্য" : "Member"}</Th>
                        <Th>{isBn ? "তারিখ" : "Date"}</Th>
                        <Th>{isBn ? "রেফারেন্স" : "Reference"}</Th>
                        <Th className="text-right">{isBn ? "পরিমাণ" : "Amount"}</Th>
                        <Th>{isBn ? "অবস্থা" : "Status"}</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                      {pendingDeposits.slice(0, 5).map((d) => (
                        <tr key={d.id}>
                          <Td className="font-medium text-slate-900 dark:text-slate-100">
                            {d.memberName}
                          </Td>
                          <Td className="whitespace-nowrap">
                            {formatDhakaDate(d.depositDate, lang)}
                          </Td>
                          <Td className="font-mono text-xs">{d.bankReference}</Td>
                          <Td className="text-right font-semibold tabular-nums">
                            {formatBdt(d.amountPoisha, { locale: lang })}
                          </Td>
                          <Td>
                            <Badge tone="warning">
                              {translateDepositStatus("PENDING", lang)}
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
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Member Contribution Status */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div>
              <CardTitle>
                {isBn
                  ? `${formatMonthLabel(currentYear, currentMonth, lang)} সদস্যদের অবস্থা`
                  : `${formatMonthLabel(currentYear, currentMonth)} Member Status`}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? "অনুমোদিত বরাদ্দ থেকে নির্ধারিত।"
                  : "Derived from approved allocations."}
              </CardDescription>
            </div>
            <Link
              href="/contributions"
              className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              {isBn ? "সব দেখুন" : "View all"}
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {currentMonthContributions.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title={
                    isBn
                      ? "এই মাসে কোনো সক্রিয় চাঁদা নেই"
                      : "No active contributions for this month"
                  }
                  description={
                    isBn
                      ? "সক্রিয় সদস্যদের চাঁদার তথ্য এখানে দেখাবে।"
                      : "Contributions appear here for active society members."
                  }
                />
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 sm:hidden dark:divide-slate-800">
                  {currentMonthContributions.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-2 p-4">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {c.fullName}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          {isBn ? "পরিশোধিত:" : "Paid:"}{" "}
                          {formatBdt(c.approvedAllocatedPoisha, { locale: lang })}
                        </p>
                      </div>
                      <Badge tone={CONTRIBUTION_TONES[c.derivedStatus]}>
                        {translateContributionStatus(c.derivedStatus, lang)}
                      </Badge>
                    </div>
                  ))}
                </div>
                <div className="hidden sm:block">
                  <TableContainer>
                    <thead>
                      <tr>
                        <Th>{isBn ? "সদস্য" : "Member"}</Th>
                        <Th className="text-right">{isBn ? "পরিশোধিত" : "Paid"}</Th>
                        <Th>{isBn ? "অবস্থা" : "Status"}</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                      {currentMonthContributions.map((c) => (
                        <tr key={c.id}>
                          <Td className="font-medium text-slate-900 dark:text-slate-100">
                            {c.fullName}
                          </Td>
                          <Td className="text-right tabular-nums">
                            {formatBdt(c.approvedAllocatedPoisha, { locale: lang })}
                          </Td>
                          <Td>
                            <Badge tone={CONTRIBUTION_TONES[c.derivedStatus]}>
                              {translateContributionStatus(c.derivedStatus, lang)}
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
              <CardTitle>
                {isBn ? "সাম্প্রতিক যাচাইকৃত লেনদেন" : "Recent Verified Transactions"}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? "সর্বশেষ অনুমোদিত জমা ও খরচ।"
                  : "Latest approved credits and posted expenses."}
              </CardDescription>
            </div>
            <Link
              href="/transactions"
              className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              {isBn ? "সম্পূর্ণ লেজার" : "Full ledger"}
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recentTransactions.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title={
                    isBn
                      ? "এখনো কোনো যাচাইকৃত লেনদেন নেই"
                      : "No verified transactions yet"
                  }
                  description={
                    isBn
                      ? "অনুমোদিত জমা এবং খরচ এখানে দেখাবে।"
                      : "Approved deposits and expenses will appear here."
                  }
                />
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 sm:hidden dark:divide-slate-800">
                  {recentTransactions.map((tx) => {
                    const isCredit = tx.direction === "CREDIT";
                    return (
                      <div key={tx.id} className="flex items-center justify-between gap-2 p-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {tx.description}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatDhakaDate(tx.effectiveDate, lang)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-sm font-semibold tabular-nums ${
                            isCredit
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-rose-700 dark:text-rose-400"
                          }`}
                        >
                          {formatBdt(
                            isCredit ? tx.amountPoisha : -tx.amountPoisha,
                            { showPlusSign: true, locale: lang }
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
                        <Th>{isBn ? "তারিখ" : "Date"}</Th>
                        <Th>{isBn ? "বিবরণ" : "Description"}</Th>
                        <Th className="text-right">{isBn ? "পরিমাণ" : "Amount"}</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                      {recentTransactions.map((tx) => {
                        const isCredit = tx.direction === "CREDIT";
                        return (
                          <tr key={tx.id}>
                            <Td className="whitespace-nowrap text-xs">
                              {formatDhakaDate(tx.effectiveDate, lang)}
                            </Td>
                            <Td className="max-w-xs truncate text-sm">
                              {tx.description}
                            </Td>
                            <Td
                              className={`text-right font-semibold tabular-nums ${
                                isCredit
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : "text-rose-700 dark:text-rose-400"
                              }`}
                            >
                              {formatBdt(
                                isCredit ? tx.amountPoisha : -tx.amountPoisha,
                                { showPlusSign: true, locale: lang }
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
