"use client";

import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarCheck,
  Clock,
  FileText,
  PlusCircle,
  User,
  Users,
} from "lucide-react";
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
    <div className="space-y-5">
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

      {/* iBank Royal Indigo Gradient Balance Card */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0A3288] via-[#232B8D] to-[#332A92] p-5 text-white shadow-[0_12px_32px_-8px_rgba(54,41,183,0.45)] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-10 h-44 w-44 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 right-10 h-32 w-32 rounded-full bg-sky-400/20"
        />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-100/90">
              {isBn ? "যাচাইকৃত মোট ব্যালেন্স" : "Verified Group Balance"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs">
              <Users className="h-3.5 w-3.5 text-indigo-100" />
              {isBn
                ? `${formatLocalizedNumber(summary.activeMembersCount, lang)} সদস্য · ${formatBdt(summary.monthlyContributionPoisha, { locale: lang })}/মাস`
                : `${summary.activeMembersCount} active · ${formatBdt(summary.monthlyContributionPoisha)}/mo`}
            </span>
          </div>

          <p className="mt-3 text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl">
            {formatBdt(summary.verifiedBalancePoisha, { locale: lang })}
          </p>
          <p className="mt-1 text-xs text-indigo-100/80">
            {isBn
              ? "অনুমোদিত জমা থেকে নিট খরচ সমন্বয়ের পর"
              : "Approved member deposits minus net posted expenses"}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Link
              href={isAdminView ? "/admin/deposits" : "/submit-deposit"}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#332A92] shadow-sm transition-all hover:bg-indigo-50 active:scale-[0.98]"
            >
              <PlusCircle className="h-4 w-4" />
              <span>
                {isAdminView
                  ? isBn
                    ? "জমা এন্ট্রি ও অনুমোদন"
                    : "Record / Approve"
                  : isBn
                  ? "জমা দিন"
                  : "Submit Deposit"}
              </span>
            </Link>

            <Link
              href="/statement"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-all hover:bg-white/25 active:scale-[0.98]"
            >
              <FileText className="h-4 w-4" />
              <span>{isBn ? "মাসিক হিসাব" : "Statement"}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* iBank 3-Column Quick Action Grid */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {[
          {
            href: isAdminView ? "/admin/deposits" : "/submit-deposit",
            label: isAdminView
              ? isBn
                ? "জমা অনুমোদন"
                : "Approvals"
              : isBn
              ? "জমা দিন"
              : "Deposit",
            icon: PlusCircle,
            tint: "bg-[#F2F1F9] text-[#332A92] dark:bg-indigo-950/70 dark:text-indigo-300",
          },
          {
            href: "/contributions",
            label: isBn ? "চাঁদা" : "Contributions",
            icon: CalendarCheck,
            tint: "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300",
          },
          {
            href: "/transactions",
            label: isBn ? "লেনদেন" : "Transactions",
            icon: ArrowLeftRight,
            tint: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300",
          },
          {
            href: "/statement",
            label: isBn ? "স্টেটমেন্ট" : "Statement",
            icon: FileText,
            tint: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300",
          },
          {
            href: "/profile",
            label: isBn ? "প্রোফাইল" : "Profile",
            icon: User,
            tint: "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300",
          },
          {
            href: "/constitution",
            label: isBn ? "নীতিমালা" : "Policy",
            icon: BookOpen,
            tint: "bg-[#FFF0F3] text-[#FF4267] dark:bg-rose-950/60 dark:text-rose-300",
          },
        ].map((tile) => {
          const TileIcon = tile.icon;
          return (
            <Link
              key={tile.href}
              href={tile.href}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-100/80 bg-white p-3.5 text-center shadow-[0_6px_24px_-4px_rgba(54,41,183,0.06)] transition-all hover:border-[#332A92]/25 active:scale-[0.97] dark:border-slate-800 dark:bg-slate-900"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${tile.tint}`}
              >
                <TileIcon className="h-5 w-5" />
              </span>
              <span className="line-clamp-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                {tile.label}
              </span>
            </Link>
          );
        })}
      </div>

      {/* 2-Column Overview Cards (Inflow / Outflow) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-100/90 bg-white p-4 shadow-[0_6px_24px_-4px_rgba(54,41,183,0.07)] sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F2F1F9] text-[#332A92] dark:bg-indigo-950 dark:text-indigo-300">
              <ArrowDownLeft className="h-4 w-4" />
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isBn ? "মোট অনুমোদিত জমা" : "Total Deposits"}
            </span>
          </div>
          <p className="mt-3 text-lg font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl dark:text-white">
            {formatBdt(summary.totalApprovedDepositsPoisha, { locale: lang })}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100/90 bg-white p-4 shadow-[0_6px_24px_-4px_rgba(54,41,183,0.07)] sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF0F3] text-[#FF4267] dark:bg-rose-950 dark:text-rose-400">
              <ArrowUpRight className="h-4 w-4" />
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isBn ? "মোট খরচ" : "Total Expenses"}
            </span>
          </div>
          <p className="mt-3 text-lg font-bold tracking-tight text-[#FF4267] tabular-nums sm:text-2xl dark:text-rose-400">
            {formatBdt(summary.totalPostedExpensesPoisha, { locale: lang })}
          </p>
        </div>
      </div>

      {/* Current Month Collection Card */}
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isBn
                  ? `${formatMonthLabel(currentYear, currentMonth, lang)} চাঁদা সংগ্রহ`
                  : `${formatMonthLabel(currentYear, currentMonth)} Collection`}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {isBn
                  ? `${formatLocalizedNumber(paidCount, lang)}/${formatLocalizedNumber(currentMonthContributions.length, lang)} সদস্য পরিশোধ করেছেন · শেষ তারিখ: ২০ তারিখ`
                  : `${paidCount}/${currentMonthContributions.length} members paid · Due by 20th`}
              </p>
            </div>
            <span className="rounded-full bg-[#F2F1F9] px-3 py-1 text-xs font-bold text-[#332A92] tabular-nums dark:bg-indigo-950 dark:text-indigo-300">
              {formatLocalizedNumber(progressPercent, lang)}%
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F2F1F9] dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#332A92] transition-all duration-500 dark:bg-indigo-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums dark:text-slate-400">
            <span>
              {isBn ? "সংগৃহীত:" : "Collected:"}{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                {formatBdt(collectedTotalPoisha, { locale: lang })}
              </strong>
            </span>
            <span>
              {isBn ? "লক্ষ্যমাত্রা:" : "Target:"}{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                {formatBdt(expectedTotalPoisha, { locale: lang })}
              </strong>
            </span>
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
                  ? "অ্যাডমিন যাচাই ও অনুমোদনের অপেক্ষায়।"
                  : "Awaiting verification and approval."}
              </CardDescription>
            </div>
            <Link
              href="/admin/deposits"
              className="text-xs font-semibold text-[#332A92] hover:underline dark:text-indigo-400"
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
                <div className="divide-y divide-slate-100 sm:hidden dark:divide-slate-800">
                  {pendingDeposits.slice(0, 5).map((d) => (
                    <div key={d.id} className="flex items-center justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {d.memberName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDhakaDate(d.depositDate, lang)} · {d.bankReference}
                        </p>
                      </div>
                      <p className="shrink-0 font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        {formatBdt(d.amountPoisha, { locale: lang })}
                      </p>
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

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Recent Activity Feed (Native Mobile Style) */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div>
              <CardTitle>
                {isBn ? "সাম্প্রতিক লেনদেন" : "Recent Activity"}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? "সর্বশেষ অনুমোদিত জমা ও খরচ।"
                  : "Latest approved credits and posted expenses."}
              </CardDescription>
            </div>
            <Link
              href="/transactions"
              className="text-xs font-semibold text-[#332A92] hover:underline dark:text-indigo-400"
            >
              {isBn ? "সব দেখুন" : "See all"}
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
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentTransactions.map((tx) => {
                  const isCredit = tx.direction === "CREDIT";
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            isCredit
                              ? "bg-[#F2F1F9] text-[#332A92] dark:bg-indigo-950 dark:text-indigo-300"
                              : "bg-[#FFF0F3] text-[#FF4267] dark:bg-rose-950/60 dark:text-rose-400"
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {tx.description}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatDhakaDate(tx.effectiveDate, lang)}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 text-sm font-bold tabular-nums ${
                          isCredit
                            ? "text-[#332A92] dark:text-indigo-400"
                            : "text-[#FF4267] dark:text-rose-400"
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
            )}
          </CardContent>
        </Card>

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
              className="text-xs font-semibold text-[#332A92] hover:underline dark:text-indigo-400"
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
                <div className="divide-y divide-slate-100 sm:hidden dark:divide-slate-800">
                  {currentMonthContributions.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-2 px-4 py-3.5">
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
      </div>
    </div>
  );
}
