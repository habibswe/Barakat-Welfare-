"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { allocateCreditAction } from "@/actions/deposits";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { AmountInput, Input, Select } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate, formatMonthLabel, getMonthName } from "@/lib/finance/dates";
import {
  formatBdt,
  formatLocalizedNumber,
  poishaToDecimalString,
  sumPoisha,
} from "@/lib/finance/money";
import { translateFeedback } from "@/lib/i18n/feedback";
import { translateContributionStatus } from "@/lib/i18n/labels";
import { slicePage } from "@/lib/pagination";
import type {
  ContributionSummaryItem,
  DepositSummaryItem,
} from "@/lib/queries/financial";
import type { ContributionDerivedStatus } from "@/types/domain";

const STATUS_BADGE: Record<ContributionDerivedStatus, BadgeTone> = {
  PAID: "success",
  PARTIAL: "info",
  PENDING: "warning",
  OVERDUE: "danger",
};

export function ContributionsView({
  contributions,
  unallocatedDeposits,
  currentMemberId,
  defaultYear,
  defaultMonth,
}: {
  contributions: ContributionSummaryItem[];
  unallocatedDeposits: DepositSummaryItem[];
  currentMemberId: string;
  defaultYear: number;
  defaultMonth: number;
}) {
  const router = useRouter();
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const [scope, setScope] = React.useState<"MINE" | "ALL">("ALL");
  const [search, setSearch] = React.useState("");
  const [selectedYear, setSelectedYear] = React.useState<number>(defaultYear);
  const [selectedMonth, setSelectedMonth] = React.useState<number | "ALL">(
    defaultMonth
  );
  const [page, setPage] = React.useState(1);
  const pageSize = 20;

  const [allocDepositId, setAllocDepositId] = React.useState<string>(
    unallocatedDeposits[0]?.id ?? ""
  );
  const [allocYear, setAllocYear] = React.useState<number>(defaultYear);
  const [allocMonth, setAllocMonth] = React.useState<number>(defaultMonth);
  const [allocAmount, setAllocAmount] = React.useState<string>(
    unallocatedDeposits[0]
      ? poishaToDecimalString(unallocatedDeposits[0].unallocatedPoisha)
      : ""
  );
  const [allocAlert, setAllocAlert] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [allocating, setAllocating] = React.useState(false);

  const availableYears = React.useMemo(() => {
    const set = new Set<number>([defaultYear]);
    for (const c of contributions) set.add(c.periodYear);
    return Array.from(set).sort((a, b) => b - a);
  }, [contributions, defaultYear]);

  const ownSummary = React.useMemo(() => {
    const mine = contributions.filter((c) => c.memberId === currentMemberId);
    return {
      totalPaidPoisha: sumPoisha(mine.map((c) => c.approvedAllocatedPoisha)),
      totalDuePoisha: sumPoisha(mine.map((c) => c.remainingPoisha)),
      overdueCount: mine.filter((c) => c.derivedStatus === "OVERDUE").length,
    };
  }, [contributions, currentMemberId]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return contributions.filter((c) => {
      if (scope === "MINE" && c.memberId !== currentMemberId) return false;
      if (c.periodYear !== selectedYear) return false;
      if (selectedMonth !== "ALL" && c.periodMonth !== selectedMonth) return false;
      if (q && !c.fullName.toLowerCase().includes(q) && !c.email.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [contributions, scope, currentMemberId, selectedYear, selectedMonth, search]);

  const paged = React.useMemo(
    () => slicePage(filtered, page, pageSize),
    [filtered, page]
  );

  async function handleAllocateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!allocDepositId) return;
    setAllocAlert(null);
    setAllocating(true);
    try {
      const res = await allocateCreditAction({
        depositId: allocDepositId,
        year: allocYear,
        month: allocMonth,
        amount: allocAmount,
      });
      setAllocAlert({
        tone: res.ok ? "success" : "error",
        text: translateFeedback(res.message, lang),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setAllocating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Card className="col-span-2 border-[#332A92]/15 bg-[#F2F1F9] sm:col-span-1 dark:border-indigo-900/50 dark:bg-indigo-950/40">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#332A92]/80 dark:text-indigo-300/80">
              {isBn ? "আমার মোট পরিশোধিত" : "My Total Approved Paid"}
            </p>
            <p className="mt-1 text-xl font-bold text-[#332A92] tabular-nums dark:text-indigo-200">
              {formatBdt(ownSummary.totalPaidPoisha, { locale: lang })}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isBn ? "আমার বাকি চাঁদা" : "My Remaining Due"}
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums sm:text-xl dark:text-slate-100">
              {formatBdt(ownSummary.totalDuePoisha, { locale: lang })}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isBn ? "আমার বকেয়া মাস" : "My Overdue Months"}
            </p>
            <p
              className={`mt-1 text-lg font-bold tabular-nums sm:text-xl ${
                ownSummary.overdueCount > 0
                  ? "text-rose-700 dark:text-rose-400"
                  : "text-slate-900 dark:text-slate-100"
              }`}
            >
              {formatLocalizedNumber(ownSummary.overdueCount, lang)}
            </p>
          </CardContent>
        </Card>
      </div>

      {unallocatedDeposits.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {isBn
                ? "অবরাদ্দকৃত ক্রেডিট ব্যবহার করুন"
                : "Allocate Your Unallocated Deposit Credit"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "আপনার অনুমোদিত ডিপোজিটের অব্যবহৃত ক্রেডিট নির্দিষ্ট মাসে বরাদ্দ করুন।"
                : "You have approved deposit credit not yet applied to a specific contribution month."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAllocateSubmit} className="space-y-4">
              {allocAlert ? (
                <Alert tone={allocAlert.tone}>{allocAlert.text}</Alert>
              ) : null}

              <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {isBn ? "অনুমোদিত ডিপোজিট" : "Approved Deposit"}
                  </label>
                  <Select
                    value={allocDepositId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setAllocDepositId(nextId);
                      const found = unallocatedDeposits.find(
                        (d) => d.id === nextId
                      );
                      if (found) {
                        setAllocAmount(
                          poishaToDecimalString(found.unallocatedPoisha)
                        );
                      }
                    }}
                  >
                    {unallocatedDeposits.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.bankReference} —{" "}
                        {formatBdt(d.unallocatedPoisha, { locale: lang })}{" "}
                        {isBn ? "অবরাদ্দকৃত" : "unallocated"}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {isBn ? "লক্ষ্য মাস" : "Target Month"}
                  </label>
                  <Select
                    value={allocMonth}
                    onChange={(e) => setAllocMonth(Number(e.target.value))}
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                      <option key={m} value={m}>
                        {getMonthName(m, lang)}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {isBn ? "বছর" : "Year"}
                  </label>
                  <Select
                    value={allocYear}
                    onChange={(e) => setAllocYear(Number(e.target.value))}
                  >
                    {[defaultYear - 1, defaultYear, defaultYear + 1].map((y) => (
                      <option key={y} value={y}>
                        {formatLocalizedNumber(y, lang)}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex gap-2">
                  <AmountInput
                    placeholder="5000.00"
                    value={allocAmount}
                    onValueChange={setAllocAmount}
                    aria-label="Amount to allocate"
                  />
                  <Button type="submit" pill isLoading={allocating}>
                    {isBn ? "প্রয়োগ" : "Apply"}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle>
              {isBn ? "সদস্যদের চাঁদার অবস্থা" : "Member Contribution Status"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "অনুমোদিত ডিপোজিট বরাদ্দ এবং মাস-শেষের সময়সীমা থেকে হিসাবকৃত।"
                : "Statuses are derived exclusively from approved deposit allocations and Asia/Dhaka month-end deadlines."}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap shrink-0">
            <div className="relative w-full sm:w-44">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={isBn ? "সদস্য খুঁজুন..." : "Search member..."}
                className="h-9 pl-8"
                aria-label="Search member contributions"
              />
            </div>
            <div className="inline-flex h-10 shrink-0 items-center rounded-full bg-[#F2F1F9] p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setScope("ALL");
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                  scope === "ALL"
                    ? "bg-[#332A92] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {isBn ? "সকল সদস্য" : "All Members"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope("MINE");
                  setSelectedMonth("ALL");
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                  scope === "MINE"
                    ? "bg-[#332A92] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {isBn ? "আমার চাঁদা" : "My Contributions"}
              </button>
            </div>
            <Select
              aria-label="Filter year"
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(Number(e.target.value));
                setPage(1);
              }}
              className="h-9 w-[88px]"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {formatLocalizedNumber(y, lang)}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter month"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(
                  e.target.value === "ALL" ? "ALL" : Number(e.target.value)
                );
                setPage(1);
              }}
              className="h-9 w-[132px]"
            >
              <option value="ALL">{isBn ? "সকল মাস" : "All Months"}</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {getMonthName(m, lang)}
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title={
                  isBn
                    ? "এই সময়কালে কোনো চাঁদার রেকর্ড নেই"
                    : "No contributions found for this period"
                }
                description={
                  isBn
                    ? "অন্য মাস বা বছর নির্বাচন করে দেখুন।"
                    : "Select another year or month filter to inspect contribution records."
                }
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 sm:hidden dark:divide-slate-800">
                {paged.items.map((c) => (
                  <div key={c.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {c.fullName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatMonthLabel(c.periodYear, c.periodMonth, lang)} ·{" "}
                          {isBn ? "শেষ তারিখ" : "Due"}{" "}
                          {formatDhakaDate(c.dueDate, lang)}
                        </p>
                      </div>
                      <Badge tone={STATUS_BADGE[c.derivedStatus]}>
                        {translateContributionStatus(c.derivedStatus, lang)}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="block text-slate-400">
                          {isBn ? "নির্ধারিত" : "Expected"}
                        </span>
                        <span className="font-medium tabular-nums">
                          {formatBdt(c.expectedPoisha, { locale: lang })}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">
                          {isBn ? "জমা" : "Paid"}
                        </span>
                        <span className="font-medium text-emerald-800 tabular-nums dark:text-emerald-400">
                          {formatBdt(c.approvedAllocatedPoisha, { locale: lang })}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">
                          {isBn ? "বাকি" : "Remaining"}
                        </span>
                        <span className="font-medium tabular-nums">
                          {formatBdt(c.remainingPoisha, { locale: lang })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>{isBn ? "সদস্য" : "Member"}</Th>
                      <Th>{isBn ? "মাস" : "Period"}</Th>
                      <Th>{isBn ? "শেষ তারিখ" : "Deadline"}</Th>
                      <Th className="text-right">
                        {isBn ? "নির্ধারিত" : "Expected"}
                      </Th>
                      <Th className="text-right">
                        {isBn ? "অনুমোদিত জমা" : "Approved Paid"}
                      </Th>
                      <Th className="text-right">
                        {isBn ? "বাকি" : "Remaining"}
                      </Th>
                      <Th>{isBn ? "অবস্থা" : "Status"}</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {paged.items.map((c) => (
                      <tr key={c.id}>
                        <Td>
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {c.fullName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {c.email.endsWith("@member.barakat.local")
                              ? isBn
                                ? "ইউজারনেম লগইন"
                                : "Username login"
                              : c.email}
                          </div>
                        </Td>
                        <Td>
                          {formatMonthLabel(c.periodYear, c.periodMonth, lang)}
                        </Td>
                        <Td className="whitespace-nowrap">
                          {formatDhakaDate(c.dueDate, lang)}
                        </Td>
                        <Td className="text-right tabular-nums">
                          {formatBdt(c.expectedPoisha, { locale: lang })}
                        </Td>
                        <Td className="text-right font-medium text-emerald-800 tabular-nums dark:text-emerald-400">
                          {formatBdt(c.approvedAllocatedPoisha, { locale: lang })}
                        </Td>
                        <Td className="text-right text-slate-600 tabular-nums dark:text-slate-400">
                          {formatBdt(c.remainingPoisha, { locale: lang })}
                        </Td>
                        <Td>
                          <Badge tone={STATUS_BADGE[c.derivedStatus]}>
                            {translateContributionStatus(c.derivedStatus, lang)}
                          </Badge>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </TableContainer>
              </div>
              <PaginationControls
                page={paged.page}
                pageSize={pageSize}
                totalCount={paged.totalCount}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
