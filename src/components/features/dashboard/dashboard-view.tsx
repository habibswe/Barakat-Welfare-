"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  Clock,
  FileBarChart,
  FileText,
  Landmark,
  Plus,
  Receipt,
  TrendingDown,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge, statusToBadgeTone } from "@/components/ui/badge";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { ProgressBar } from "@/components/ui/progress-bar";
import {
  formatDhakaDate,
  formatMonthLabel,
  getMonthEndIsoDate,
} from "@/lib/finance/dates";
import { formatBdt, formatLocalizedNumber, sumPoisha } from "@/lib/finance/money";
import {
  translateContributionStatus,
  translateDepositStatus,
  translateLedgerEntryType,
} from "@/lib/i18n/labels";
import type {
  ContributionSummaryItem,
  DepositSummaryItem,
  GroupFinancialSummaryData,
  LedgerTransactionItem,
} from "@/lib/queries/financial";

export function DashboardView({
  isAdminView,
  summary,
  monthlyDueDay = 20,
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
  monthlyDueDay?: number;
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
  const [selectedTx, setSelectedTx] = React.useState<LedgerTransactionItem | null>(
    null
  );

  const expectedTotalPoisha = sumPoisha(
    currentMonthContributions.map((c) => c.expectedPoisha)
  );
  const collectedTotalPoisha = sumPoisha(
    currentMonthContributions.map((c) => c.approvedAllocatedPoisha)
  );
  const totalMembersForPeriod =
    currentMonthContributions.length || summary.activeMembersCount;
  const paidCount = currentMonthContributions.filter(
    (c) => c.derivedStatus === "PAID"
  ).length;
  const progressPercent =
    expectedTotalPoisha > 0
      ? Math.min(100, (collectedTotalPoisha * 100) / expectedTotalPoisha)
      : 0;

  const periodEndIso = getMonthEndIsoDate(currentYear, currentMonth);
  const dueDayText = formatLocalizedNumber(monthlyDueDay, lang);

  const ownOverdue = ownContributions.filter(
    (c) => c.derivedStatus === "OVERDUE"
  );
  const ownPendingDeposits = ownDeposits.filter((d) => d.status === "PENDING");
  const latestRejectedDeposit = ownDeposits.find((d) => d.status === "REJECTED");

  const quickActions = isAdminView
    ? [
        {
          href: "/admin/deposits",
          label: isBn ? "অনুমোদন" : "Approvals",
          icon: CheckSquare,
          tint: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300",
        },
        {
          href: "/admin/expenses",
          label: isBn ? "খরচ এন্ট্রি" : "Expenses",
          icon: Receipt,
          tint: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
        },
        {
          href: "/admin/members",
          label: isBn ? "সদস্য" : "Members",
          icon: Users,
          tint: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
        },
        {
          href: "/admin/reports",
          label: isBn ? "রিপোর্ট" : "Reports",
          icon: FileBarChart,
          tint: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
        },
        {
          href: "/admin/reconciliation",
          label: isBn ? "ব্যাংক মিলানো" : "Reconcile",
          icon: Landmark,
          tint: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
        },
        {
          href: "/statement",
          label: isBn ? "স্টেটমেন্ট" : "Statement",
          icon: FileText,
          tint: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300",
        },
      ]
    : [
        {
          href: "/submit-deposit",
          label: isBn ? "জমা দিন" : "Deposit",
          icon: Plus,
          tint: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300",
        },
        {
          href: "/contributions",
          label: isBn ? "চাঁদা" : "Dues",
          icon: CalendarCheck,
          tint: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
        },
        {
          href: "/transactions",
          label: isBn ? "লেনদেন" : "Ledger",
          icon: ArrowLeftRight,
          tint: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
        },
        {
          href: "/statement",
          label: isBn ? "স্টেটমেন্ট" : "Statement",
          icon: FileText,
          tint: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
        },
        {
          href: "/profile",
          label: isBn ? "প্রোফাইল" : "Profile",
          icon: User,
          tint: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300",
        },
        {
          href: "/constitution",
          label: isBn ? "নীতিমালা" : "Policies",
          icon: BookOpen,
          tint: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
        },
      ];

  const sortedMemberStatuses = React.useMemo(
    () =>
      [...currentMonthContributions].sort(
        (a, b) => b.approvedAllocatedPoisha - a.approvedAllocatedPoisha
      ),
    [currentMonthContributions]
  );

  return (
    <div className="space-y-4">
      {/* Contextual Banners */}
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
                : "Pending deposits are excluded from the verified balance until approved."}
            </span>
            <Link
              href="/admin/deposits"
              className="inline-flex items-center gap-1 font-bold underline"
            >
              {isBn ? "অ্যাপ্রুভাল কিউ দেখুন" : "Review queue"}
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
              ? `আপনার ${formatLocalizedNumber(ownPendingDeposits.length, lang)}টি জমা অনুমোদনের অপেক্ষায়`
              : `${ownPendingDeposits.length} deposit awaiting approval`
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {isBn
                ? "অ্যাডমিন অনুমোদনের পরেই এটি সোসাইটির ব্যালেন্সে যোগ হবে।"
                : "It joins the verified balance once an administrator approves it."}
            </span>
            <Link
              href="/submit-deposit"
              className="inline-flex items-center gap-1 font-bold underline"
            >
              {isBn ? "অবস্থা দেখুন" : "View status"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Alert>
      ) : null}

      {!isAdminView && ownOverdue.length > 0 ? (
        <Alert
          tone="warning"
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
              <strong className="tabular-nums">
                {formatBdt(
                  sumPoisha(ownOverdue.map((c) => c.remainingPoisha)),
                  { locale: lang }
                )}
              </strong>{" "}
              <span className="text-xs opacity-90">
                {isBn
                  ? `(প্রতি মাসের ${dueDayText} তারিখের মধ্যে চাঁদা জমা দিতে হয়।)`
                  : `(Monthly contribution is due by the ${dueDayText}th of every month.)`}
              </span>
            </span>
            <Link
              href="/submit-deposit"
              className="inline-flex items-center gap-1 font-bold underline"
            >
              {isBn ? "জমা দিন" : "Deposit now"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Alert>
      ) : null}

      {!isAdminView && latestRejectedDeposit ? (
        <Alert
          tone="error"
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
              className="inline-flex items-center gap-1 font-bold underline"
            >
              {isBn ? "পুনরায় জমা দিন" : "Resubmit"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Alert>
      ) : null}

      {/* Prototype Verified Net Balance Hero Card */}
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#2E2A85] via-[#2C2F99] to-[#1E3A8A] p-5 text-white shadow-[0_18px_40px_-18px_rgba(46,42,133,0.65)] sm:p-6 dark:from-[#3730A3] dark:via-[#2E2A85] dark:to-[#1E1B4B] dark:shadow-[0_0_44px_-10px_rgba(79,70,229,0.6)] dark:ring-1 dark:ring-[#4F46E5]/40">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-10 h-40 w-40 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-10 -bottom-14 h-32 w-32 rounded-full bg-sky-400/20"
        />

        <div className="relative flex flex-wrap items-start justify-between gap-2">
          <p className="text-[13px] font-medium text-indigo-100">
            {isBn ? "যাচাইকৃত মোট ব্যালেন্স" : "Verified total balance"}
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium backdrop-blur">
            <Users className="h-3 w-3" />
            {isBn
              ? `${formatLocalizedNumber(summary.activeMembersCount, lang)} সদস্য · ${formatBdt(summary.monthlyContributionPoisha, { locale: lang })}/মাস`
              : `${summary.activeMembersCount} members · ${formatBdt(summary.monthlyContributionPoisha)}/mo`}
          </span>
        </div>

        <p className="relative mt-2 text-[32px] font-bold leading-none tracking-tight tabular-nums sm:text-[36px]">
          {formatBdt(summary.verifiedBalancePoisha, { locale: lang })}
        </p>
        <p className="relative mt-2 text-[12px] text-indigo-100/80">
          {isBn
            ? "অনুমোদিত জমা থেকে নিট খরচ সমন্বয়ের পর"
            : "Approved deposits net of expenses"}
        </p>

        <div className="relative mt-4 flex flex-wrap gap-2.5">
          <Link
            href={isAdminView ? "/admin/deposits" : "/submit-deposit"}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-[#2E2A85] shadow-md transition hover:bg-indigo-50 active:scale-95"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>
              {isAdminView
                ? isBn
                  ? "জমা অনুমোদন"
                  : "Review deposits"
                : isBn
                  ? "জমা দিন"
                  : "Deposit"}
            </span>
          </Link>

          <Link
            href="/statement"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/15 px-4 text-[13px] font-semibold text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-white/25 active:scale-95"
          >
            <FileText className="h-4 w-4" />
            <span>{isBn ? "মাসিক হিসাব" : "Monthly report"}</span>
          </Link>
        </div>
      </section>

      {/* 6 Quick Action Tiles (Scrollable strip on narrow mobile, 6-col grid on sm+) */}
      <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-6 sm:overflow-visible sm:px-0 sm:pb-0">
        {quickActions.map((tile) => {
          const TileIcon = tile.icon;
          return (
            <Link
              key={tile.href}
              href={tile.href}
              className="flex w-[76px] flex-none flex-col items-center gap-1.5 rounded-2xl border border-slate-200/70 bg-white px-2 py-3 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] transition hover:border-[#2E2A85]/30 active:scale-95 sm:w-auto dark:border-[#1F2937] dark:bg-[#151A25] dark:shadow-[0_10px_28px_-16px_rgba(0,0,0,0.7)]"
            >
              <span
                className={`grid h-10 w-10 place-items-center rounded-xl ${tile.tint}`}
              >
                <TileIcon className="h-[19px] w-[19px]" />
              </span>
              <span className="truncate text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">
                {tile.label}
              </span>
            </Link>
          );
        })}
      </div>

      {/* KPI Row: 4-col in Admin View, 2-col in Member View */}
      <div
        className={`grid gap-3 ${
          isAdminView ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2"
        }`}
      >
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
              <TrendingUp className="h-4 w-4" />
            </span>
            <span className="text-[12px] leading-tight text-slate-500 dark:text-slate-400">
              {isBn ? "মোট অনুমোদিত জমা" : "Total approved deposits"}
            </span>
          </div>
          <p className="mt-3 text-[21px] font-bold text-emerald-500 tabular-nums sm:text-[23px]">
            {formatBdt(summary.totalApprovedDepositsPoisha, { locale: lang })}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
              <TrendingDown className="h-4 w-4" />
            </span>
            <span className="text-[12px] leading-tight text-slate-500 dark:text-slate-400">
              {isBn ? "মোট খরচ" : "Total expenses"}
            </span>
          </div>
          <p className="mt-3 text-[21px] font-bold text-rose-500 tabular-nums sm:text-[23px]">
            {formatBdt(summary.totalPostedExpensesPoisha, { locale: lang })}
          </p>
        </Card>

        {isAdminView ? (
          <>
            <Card className="p-4">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                  <Clock className="h-4 w-4" />
                </span>
                <span className="text-[12px] leading-tight text-slate-500 dark:text-slate-400">
                  {isBn ? "অপেক্ষমাণ জমা" : "Pending deposits"}
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="text-[21px] font-bold text-amber-500 tabular-nums sm:text-[23px]">
                  {formatLocalizedNumber(pendingDeposits.length, lang)}
                </p>
                <Link
                  href="/admin/deposits"
                  className="text-xs font-semibold text-[#2E2A85] hover:underline dark:text-[#A5B4FC]"
                >
                  {isBn ? "যাচাই →" : "Review →"}
                </Link>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EEEDFB] text-[#2E2A85] dark:bg-[#4F46E5]/15 dark:text-[#A5B4FC]">
                  <Users className="h-4 w-4" />
                </span>
                <span className="text-[12px] leading-tight text-slate-500 dark:text-slate-400">
                  {isBn ? "সক্রিয় সদস্য" : "Active members"}
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="text-[21px] font-bold text-slate-900 tabular-nums sm:text-[23px] dark:text-white">
                  {formatLocalizedNumber(summary.activeMembersCount, lang)}
                </p>
                <Link
                  href="/admin/members"
                  className="text-xs font-semibold text-[#2E2A85] hover:underline dark:text-[#A5B4FC]"
                >
                  {isBn ? "তালিকা →" : "Directory →"}
                </Link>
              </div>
            </Card>
          </>
        ) : null}
      </div>

      {/* Monthly Collection Progress Card */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-slate-900 dark:text-white">
              {formatMonthLabel(currentYear, currentMonth, lang)}{" "}
              {isBn ? "চাঁদা সংগ্রহ" : "collection"}
            </p>
            <p className="mt-0.5 text-[12px] text-slate-500 tabular-nums dark:text-slate-400">
              {formatBdt(collectedTotalPoisha, { locale: lang })}{" "}
              {isBn ? "সংগৃহীত" : "collected"} / {isBn ? "লক্ষ্য" : "target"}:{" "}
              {formatBdt(expectedTotalPoisha, { locale: lang })}
            </p>
          </div>
          <Badge tone="success" className="tabular-nums">
            {formatLocalizedNumber(paidCount, lang)}/
            {formatLocalizedNumber(totalMembersForPeriod, lang)}{" "}
            {isBn ? "পরিশোধ" : "paid"} (
            {formatLocalizedNumber(progressPercent.toFixed(1), lang)}%)
          </Badge>
        </div>

        <ProgressBar percent={progressPercent} className="mt-3" />

        <p className="mt-2 text-[12px] text-slate-500 tabular-nums dark:text-slate-400">
          {isBn
            ? `${formatLocalizedNumber(paidCount, lang)}/${formatLocalizedNumber(totalMembersForPeriod, lang)} সদস্য পরিশোধ করেছেন · নির্ধারিত তারিখ: প্রতি মাসের ${dueDayText} তারিখ (মাস-শেষ: ${formatDhakaDate(periodEndIso, lang)})`
            : `${paidCount}/${totalMembersForPeriod} members paid · Target due: ${dueDayText}th (month-end: ${formatDhakaDate(periodEndIso, lang)})`}
        </p>
      </Card>

      {/* Admin-only Pending Queue Preview */}
      {isAdminView && pendingDeposits.length > 0 ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                {isBn
                  ? `অপেক্ষমাণ ডিপোজিট (${formatLocalizedNumber(pendingDeposits.length, lang)})`
                  : `Pending deposits (${pendingDeposits.length})`}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? "অ্যাডমিন যাচাই ও অনুমোদনের অপেক্ষায়।"
                  : "Awaiting verification and approval."}
              </CardDescription>
            </div>
            <Link
              href="/admin/deposits"
              className="shrink-0 text-[12.5px] font-semibold text-[#2E2A85] hover:underline dark:text-[#A5B4FC]"
            >
              {isBn ? "সব যাচাই করুন" : "Review all"}
            </Link>
          </CardHeader>
          <div className="divide-y divide-slate-100 dark:divide-[#1F2937]">
            {pendingDeposits.slice(0, 5).map((d) => (
              <div
                key={d.id}
                className="flex items-center gap-3 px-4 py-3 sm:px-5"
              >
                <MemberAvatar
                  name={d.memberName}
                  seed={d.memberId}
                  sizeClass="h-9 w-9 text-xs"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-bold text-slate-900 dark:text-white">
                    {d.memberName}
                  </p>
                  <p className="truncate text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {formatDhakaDate(d.depositDate, lang)} · {d.bankReference}
                  </p>
                </div>
                <span className="shrink-0 text-[14px] font-bold text-slate-900 tabular-nums dark:text-white">
                  {formatBdt(d.amountPoisha, { locale: lang })}
                </span>
                <Badge tone="warning">
                  {translateDepositStatus("PENDING", lang)}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* Bottom 2-Column Section: Recent Transactions + Current Month Member Status */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        {/* Recent Transactions (Prototype Individual Clickable Cards) */}
        <div className="min-w-0 space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
              {isBn ? "সাম্প্রতিক লেনদেন" : "Recent transactions"}
            </h2>
            <Link
              href="/transactions"
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#2E2A85] hover:underline dark:text-[#A5B4FC]"
            >
              <span>{isBn ? "সব দেখুন" : "See all"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <EmptyState
              title={
                isBn ? "এখনো কোনো লেনদেন নেই" : "No verified transactions yet"
              }
              description={
                isBn
                  ? "অনুমোদিত জমা এবং খরচ এখানে দেখাবে।"
                  : "Approved deposits and expenses will appear here."
              }
            />
          ) : (
            <div className="space-y-2.5">
              {recentTransactions.slice(0, 6).map((tx) => {
                const isCredit = tx.direction === "CREDIT";
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setSelectedTx(tx)}
                    className="flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-3 text-left shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] transition hover:border-[#2E2A85]/30 active:scale-[0.99] dark:border-[#1F2937] dark:bg-[#151A25] dark:shadow-[0_10px_28px_-16px_rgba(0,0,0,0.7)]"
                  >
                    <div
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                        isCredit
                          ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300"
                          : "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="h-[18px] w-[18px]" />
                      ) : (
                        <ArrowUpRight className="h-[18px] w-[18px]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-slate-900 dark:text-white">
                        {tx.description}
                      </p>
                      <p className="text-[12px] text-slate-500 tabular-nums dark:text-slate-400">
                        {formatDhakaDate(tx.effectiveDate, lang)} ·{" "}
                        {translateLedgerEntryType(tx.entryType, lang)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[14px] font-bold tabular-nums ${
                        isCredit ? "text-emerald-500" : "text-rose-500"
                      }`}
                    >
                      {isCredit ? "+" : "−"}
                      {formatBdt(tx.amountPoisha, { locale: lang })}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Current Month Member Status Card */}
        <Card className="min-w-0 overflow-hidden">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <CardTitle>
                {formatMonthLabel(currentYear, currentMonth, lang)}{" "}
                {isBn ? "সদস্যদের অবস্থা" : "member status"}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? "অনুমোদিত বরাদ্দ থেকে নির্ধারিত।"
                  : "Derived from approved allocations."}
              </CardDescription>
            </div>
            <Link
              href="/contributions"
              className="shrink-0 text-[12.5px] font-semibold text-[#2E2A85] hover:underline dark:text-[#A5B4FC]"
            >
              {isBn ? "সব দেখুন" : "See all"}
            </Link>
          </CardHeader>
          {sortedMemberStatuses.length === 0 ? (
            <div className="p-4">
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
            <div className="divide-y divide-slate-100 dark:divide-[#1F2937]">
              {sortedMemberStatuses.slice(0, 8).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 px-4 py-2.5 sm:px-5"
                >
                  <MemberAvatar
                    name={c.fullName}
                    seed={c.memberId}
                    sizeClass="h-8 w-8 text-[11px]"
                  />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-900 dark:text-white">
                    {c.fullName}
                  </span>
                  <span className="shrink-0 text-[12.5px] font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                    {formatBdt(c.approvedAllocatedPoisha, { locale: lang })}
                  </span>
                  <Badge tone={statusToBadgeTone(c.derivedStatus)}>
                    {translateContributionStatus(c.derivedStatus, lang)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Transaction Detail Sheet / Modal */}
      <BottomSheet
        open={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        title={isBn ? "লেনদেনের বিবরণ" : "Transaction details"}
      >
        {selectedTx ? (
          <div>
            <div className="mb-4 text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isBn ? "পরিমাণ" : "Amount"}
              </p>
              <p
                className={`mt-0.5 text-[30px] font-bold tabular-nums ${
                  selectedTx.direction === "CREDIT"
                    ? "text-emerald-500"
                    : "text-rose-500"
                }`}
              >
                {selectedTx.direction === "CREDIT" ? "+" : "−"}
                {formatBdt(selectedTx.amountPoisha, { locale: lang })}
              </p>
            </div>
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 dark:divide-[#1F2937] dark:border-[#1F2937]">
              {[
                [
                  isBn ? "খাত" : "Type",
                  translateLedgerEntryType(selectedTx.entryType, lang),
                ],
                [
                  isBn ? "তারিখ" : "Date",
                  formatDhakaDate(selectedTx.effectiveDate, lang),
                ],
                [isBn ? "বিবরণ" : "Description", selectedTx.description],
                [
                  isBn ? "অবস্থা" : "Status",
                  isBn ? "যাচাইকৃত ও অনুমোদিত" : "Verified & approved",
                ],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-3 px-4 py-3"
                >
                  <span className="shrink-0 text-[12.5px] text-slate-500 dark:text-slate-400">
                    {label}
                  </span>
                  <span className="text-right text-[13px] font-semibold text-slate-900 dark:text-white">
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}
