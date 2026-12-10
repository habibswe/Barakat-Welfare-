"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Search, X } from "lucide-react";
import { allocateCreditAction } from "@/actions/deposits";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge, statusToBadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MonthPicker } from "@/components/ui/date-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { AmountInput, Input, Select } from "@/components/ui/input";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { PaginationControls } from "@/components/ui/pagination";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SegmentedControl } from "@/components/ui/segmented-control";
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

const STATUS_ACCENT_BAR: Record<ContributionDerivedStatus, string> = {
  PAID: "bg-emerald-500",
  PARTIAL: "bg-sky-500",
  PENDING: "bg-amber-500",
  OVERDUE: "bg-orange-600",
};

export interface MemberContactMeta {
  username: string | null;
  phone: string | null;
  lastDepositDate: string | null;
}

export function ContributionsView({
  contributions,
  unallocatedDeposits,
  memberMeta = {},
  currentMemberId,
  defaultYear,
  defaultMonth,
}: {
  contributions: ContributionSummaryItem[];
  unallocatedDeposits: DepositSummaryItem[];
  memberMeta?: Record<string, MemberContactMeta>;
  currentMemberId: string;
  defaultYear: number;
  defaultMonth: number;
}) {
  const router = useRouter();
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const [scope, setScope] = React.useState<"ALL" | "MINE" | "UNPAID">("ALL");
  const [search, setSearch] = React.useState("");
  const [periodYm, setPeriodYm] = React.useState<string>(
    `${defaultYear}-${String(defaultMonth).padStart(2, "0")}`
  );
  const [allMonthsForMine, setAllMonthsForMine] = React.useState(false);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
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

  const selectedPeriod = React.useMemo(() => {
    const parts = periodYm.split("-");
    return {
      year: Number(parts[0]) || defaultYear,
      month: Number(parts[1]) || defaultMonth,
    };
  }, [periodYm, defaultYear, defaultMonth]);

  const ownSummary = React.useMemo(() => {
    const mine = contributions.filter((c) => c.memberId === currentMemberId);
    return {
      totalPaidPoisha: sumPoisha(mine.map((c) => c.approvedAllocatedPoisha)),
      totalDuePoisha: sumPoisha(mine.map((c) => c.remainingPoisha)),
      overdueCount: mine.filter((c) => c.derivedStatus === "OVERDUE").length,
    };
  }, [contributions, currentMemberId]);

  const periodItems = React.useMemo(
    () =>
      contributions.filter(
        (c) =>
          allMonthsForMine ||
          (c.periodYear === selectedPeriod.year &&
            c.periodMonth === selectedPeriod.month)
      ),
    [contributions, allMonthsForMine, selectedPeriod]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return periodItems.filter((c) => {
      if (scope === "MINE" && c.memberId !== currentMemberId) return false;
      if (scope === "UNPAID" && c.remainingPoisha <= 0) return false;
      if (q) {
        const meta = memberMeta[c.memberId];
        const uname = meta?.username?.toLowerCase() ?? "";
        const phone = meta?.phone ?? "";
        if (
          !c.fullName.toLowerCase().includes(q) &&
          !c.email.toLowerCase().includes(q) &&
          !uname.includes(q) &&
          !phone.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [periodItems, scope, currentMemberId, search, memberMeta]);

  const paidInPeriod = periodItems.filter((c) => c.derivedStatus === "PAID").length;
  const leftInPeriod = Math.max(0, periodItems.length - paidInPeriod);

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
    <div className="space-y-4">
      {/* Prototype 3 Left-Bordered Personal Metric Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <Card className="border-l-4 border-l-emerald-500 p-3 sm:p-4">
          <p className="min-h-[30px] text-[11px] leading-tight text-slate-500 sm:min-h-0 sm:text-xs dark:text-slate-400">
            {isBn ? "আমার মোট পরিশোধিত" : "My total paid"}
          </p>
          <p className="mt-1 text-[17px] font-bold text-emerald-500 tabular-nums sm:text-xl">
            {formatBdt(ownSummary.totalPaidPoisha, { locale: lang })}
          </p>
        </Card>

        <Card className="border-l-4 border-l-amber-500 p-3 sm:p-4">
          <p className="min-h-[30px] text-[11px] leading-tight text-slate-500 sm:min-h-0 sm:text-xs dark:text-slate-400">
            {isBn ? "আমার বাকি চাঁদা" : "My pending dues"}
          </p>
          <p className="mt-1 text-[17px] font-bold text-amber-500 tabular-nums sm:text-xl">
            {formatBdt(ownSummary.totalDuePoisha, { locale: lang })}
          </p>
        </Card>

        <Card className="border-l-4 border-l-orange-600 p-3 sm:p-4">
          <p className="min-h-[30px] text-[11px] leading-tight text-slate-500 sm:min-h-0 sm:text-xs dark:text-slate-400">
            {isBn ? "বকেয়া মাস" : "Overdue months"}
          </p>
          <p className="mt-1 text-[17px] font-bold text-orange-600 tabular-nums sm:text-xl dark:text-orange-400">
            {formatLocalizedNumber(ownSummary.overdueCount, lang)}
          </p>
        </Card>
      </div>

      {/* Unallocated Credit Allocator (when member has excess approved credit) */}
      {unallocatedDeposits.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {isBn
                ? "অবরাদ্দকৃত ক্রেডিট ব্যবহার করুন"
                : "Allocate unallocated deposit credit"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "আপনার অনুমোদিত ডিপোজিটের অব্যবহৃত ক্রেডিট নির্দিষ্ট মাসে বরাদ্দ করুন।"
                : "Apply your approved unallocated deposit credit to a target contribution month."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAllocateSubmit} className="space-y-4">
              {allocAlert ? (
                <Alert tone={allocAlert.tone}>{allocAlert.text}</Alert>
              ) : null}

              <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="lg:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {isBn ? "অনুমোদিত ডিপোজিট" : "Approved deposit"}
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
                  <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {isBn ? "লক্ষ্য মাস" : "Target month"}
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
                  <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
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

      {/* Filter & Search Card */}
      <Card className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
              {isBn ? "সদস্যদের চাঁদার অবস্থা" : "Member dues status"}
            </h2>
            <p className="text-[12px] text-slate-500 dark:text-slate-400">
              {isBn
                ? "অনুমোদিত ডিপোজিট বরাদ্দ এবং মাস-শেষের সময়সীমা থেকে হিসাবকৃত।"
                : "Computed from approved allocations and month-end deadlines."}
            </p>
          </div>
          {scope === "MINE" ? (
            <button
              type="button"
              onClick={() => {
                setAllMonthsForMine((prev) => !prev);
                setPage(1);
              }}
              className="rounded-full bg-[#EEEDFB] px-3 py-1 text-xs font-semibold text-[#2E2A85] ring-1 ring-[#2E2A85]/10 dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE]"
            >
              {allMonthsForMine
                ? isBn
                  ? "নির্দিষ্ট মাস দেখুন"
                  : "Filter single month"
                : isBn
                  ? "আমার সব মাস দেখুন"
                  : "Show all my months"}
            </button>
          ) : null}
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-12 lg:items-center">
          {/* Search Input */}
          <div className="relative lg:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={isBn ? "সদস্য খুঁজুন..." : "Search members..."}
              className="pr-9 pl-10"
              aria-label={isBn ? "সদস্য খুঁজুন" : "Search members"}
            />
            {search ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {/* 3-Way Segmented Control */}
          <div className="lg:col-span-4">
            <SegmentedControl
              fullWidth
              value={scope}
              onChange={(val) => {
                setScope(val);
                if (val !== "MINE") setAllMonthsForMine(false);
                setPage(1);
              }}
              options={[
                { value: "ALL", label: isBn ? "সকল সদস্য" : "All members" },
                { value: "MINE", label: isBn ? "আমার চাঁদা" : "My dues" },
                { value: "UNPAID", label: isBn ? "বকেয়া" : "Unpaid" },
              ]}
            />
          </div>

          {/* Month Picker + Paid/Left Counter */}
          <div className="flex items-center gap-2.5 lg:col-span-3">
            <div className="min-w-0 flex-1">
              <MonthPicker
                value={periodYm}
                disabled={allMonthsForMine}
                onChange={(nextYm) => {
                  setPeriodYm(nextYm);
                  setAllMonthsForMine(false);
                  setPage(1);
                }}
              />
            </div>
            {!allMonthsForMine ? (
              <span className="shrink-0 text-[12px] text-slate-500 tabular-nums dark:text-slate-400">
                {formatLocalizedNumber(paidInPeriod, lang)}{" "}
                {isBn ? "পরিশোধিত" : "paid"} ·{" "}
                {formatLocalizedNumber(leftInPeriod, lang)}{" "}
                {isBn ? "বাকি" : "left"}
              </span>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Expandable Member Breakdown Cards (Responsive Grid on Desktop) */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-4 w-4" />}
          title={
            isBn ? "কোনো সদস্য পাওয়া যায়নি" : "No contribution records found"
          }
          description={
            isBn
              ? "অনুসন্ধান বা ফিল্টার পরিবর্তন করে দেখুন।"
              : "Try another search, filter, or contribution month."
          }
        />
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 lg:grid-cols-2">
            {paged.items.map((c) => {
              const isExpanded = expandedId === c.id;
              const isSelf = c.memberId === currentMemberId;
              const pct =
                c.expectedPoisha > 0
                  ? Math.min(
                      100,
                      (c.approvedAllocatedPoisha * 100) / c.expectedPoisha
                    )
                  : 0;
              const meta = memberMeta[c.memberId];
              const displayUsername = meta?.username
                ? `@${meta.username}`
                : c.email.endsWith("@member.barakat.local")
                  ? `@${c.email.replace("@member.barakat.local", "")}`
                  : c.email;

              return (
                <div
                  key={c.id}
                  className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] dark:border-[#1F2937] dark:bg-[#151A25] dark:shadow-[0_10px_28px_-16px_rgba(0,0,0,0.7)]"
                >
                  <span
                    className={`absolute inset-y-0 left-0 w-1 ${
                      STATUS_ACCENT_BAR[c.derivedStatus]
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : c.id)
                    }
                    className="w-full p-3.5 pl-4 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <MemberAvatar name={c.fullName} seed={c.memberId} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-[14px] font-bold text-slate-900 dark:text-white">
                            {c.fullName}
                            {isSelf ? (
                              <span className="ml-1.5 text-[11px] font-semibold text-[#2E2A85] dark:text-[#A5B4FC]">
                                ({isBn ? "আপনি" : "you"})
                              </span>
                            ) : null}
                          </p>
                          <Badge tone={statusToBadgeTone(c.derivedStatus)}>
                            {translateContributionStatus(c.derivedStatus, lang)}
                          </Badge>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[12px] tabular-nums">
                          <span className="text-slate-500 dark:text-slate-400">
                            {allMonthsForMine ? (
                              <span className="mr-1.5 font-semibold text-slate-700 dark:text-slate-200">
                                {formatMonthLabel(c.periodYear, c.periodMonth, lang)} ·
                              </span>
                            ) : null}
                            {isBn ? "জমা" : "Paid"}:{" "}
                            <b className="text-emerald-500">
                              {formatBdt(c.approvedAllocatedPoisha, { locale: lang })}
                            </b>{" "}
                            / {isBn ? "নির্ধারিত" : "Due"}:{" "}
                            <b className="text-slate-600 dark:text-slate-300">
                              {formatBdt(c.expectedPoisha, { locale: lang })}
                            </b>
                          </span>
                          <span
                            className={`font-semibold ${
                              c.remainingPoisha > 0
                                ? "text-amber-500"
                                : "text-emerald-500"
                            }`}
                          >
                            {isBn ? "বাকি" : "Left"}:{" "}
                            {formatBdt(c.remainingPoisha, { locale: lang })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      <ProgressBar percent={pct} className="h-1.5" />
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {isExpanded ? (
                    <div className="mx-3.5 mb-3.5 ml-4 rounded-xl bg-slate-100/90 p-3 dark:bg-[#1B2130]">
                      <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-[12px]">
                        {[
                          [
                            isBn ? "মাস" : "Month",
                            formatMonthLabel(c.periodYear, c.periodMonth, lang),
                          ],
                          [
                            isBn ? "মাস-শেষ সময়সীমা" : "Month-end deadline",
                            formatDhakaDate(c.dueDate, lang),
                          ],
                          [isBn ? "ইউজারনেম" : "Username", displayUsername],
                          [
                            isBn ? "ফোন" : "Phone",
                            meta?.phone
                              ? formatLocalizedNumber(meta.phone, lang)
                              : "—",
                          ],
                          [
                            isBn ? "শেষ জমা" : "Last deposit",
                            meta?.lastDepositDate
                              ? formatDhakaDate(meta.lastDepositDate, lang)
                              : "—",
                          ],
                          [
                            isBn ? "পরিশোধের হার" : "Paid share",
                            `${formatLocalizedNumber(Math.round(pct), lang)}%`,
                          ],
                        ].map(([label, val]) => (
                          <div key={label}>
                            <p className="text-slate-500 dark:text-slate-400">
                              {label}
                            </p>
                            <p className="truncate font-semibold text-slate-900 tabular-nums dark:text-white">
                              {val}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 flex gap-2">
                        {isSelf && c.remainingPoisha > 0 ? (
                          <Link
                            href="/submit-deposit"
                            className="flex h-9 flex-1 items-center justify-center rounded-full bg-[#2E2A85] text-[12.5px] font-bold text-white transition hover:bg-[#25217A] dark:bg-[#4F46E5] dark:hover:bg-[#5B53F0]"
                          >
                            {isBn ? "এখনই জমা দিন" : "Deposit now"}
                          </Link>
                        ) : null}
                        <Link
                          href="/transactions"
                          className="flex h-9 flex-1 items-center justify-center rounded-full bg-white text-[12.5px] font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-[#0F131C] dark:text-slate-200 dark:ring-[#2A3344]"
                        >
                          {isBn ? "জমার খতিয়ান দেখুন" : "View ledger"}
                        </Link>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {paged.totalCount > pageSize ? (
            <Card className="overflow-hidden">
              <PaginationControls
                page={paged.page}
                pageSize={pageSize}
                totalCount={paged.totalCount}
                onPageChange={setPage}
              />
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
