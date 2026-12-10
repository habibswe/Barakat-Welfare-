"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ExternalLink,
  Receipt,
  Search,
  X,
} from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Badge, statusToBadgeTone } from "@/components/ui/badge";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { FilterOption } from "@/components/ui/table-filter-bar";
import { formatDhakaDate } from "@/lib/finance/dates";
import { formatBdt, formatLocalizedNumber } from "@/lib/finance/money";
import {
  translateExpenseCategory,
  translateExpenseStatus,
  translateLedgerEntryType,
} from "@/lib/i18n/labels";
import type { ExpenseItem } from "@/lib/queries/admin";
import type {
  LedgerTransactionItem,
  PaginatedResult,
} from "@/lib/queries/financial";

interface TransactionsViewProps {
  ledgerResult: PaginatedResult<LedgerTransactionItem>;
  expensesResult: PaginatedResult<ExpenseItem>;
  totalInPoisha: number;
  totalOutPoisha: number;
  initialSearch: string;
  initialType: string;
  ledgerPrevHref?: string;
  ledgerNextHref?: string;
  expensePrevHref?: string;
  expenseNextHref?: string;
  filterOptions: FilterOption[];
}

function groupByDate<T>(
  items: T[],
  getDate: (item: T) => string
): Array<[string, T[]]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = getDate(item);
    const bucket = map.get(key);
    if (bucket) {
      bucket.push(item);
    } else {
      map.set(key, [item]);
    }
  }
  return Array.from(map.entries());
}

export function TransactionsView({
  ledgerResult,
  expensesResult,
  totalInPoisha,
  totalOutPoisha,
  initialSearch,
  initialType,
  ledgerPrevHref,
  ledgerNextHref,
  expensePrevHref,
  expenseNextHref,
  filterOptions,
}: TransactionsViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const [tab, setTab] = React.useState<"ledger" | "expenses">("ledger");
  const [query, setQuery] = React.useState(initialSearch);
  const [selectedLedger, setSelectedLedger] =
    React.useState<LedgerTransactionItem | null>(null);
  const [selectedExpense, setSelectedExpense] =
    React.useState<ExpenseItem | null>(null);

  const groupedLedger = React.useMemo(
    () => groupByDate(ledgerResult.items, (item) => item.effectiveDate),
    [ledgerResult.items]
  );

  const groupedExpenses = React.useMemo(
    () => groupByDate(expensesResult.items, (item) => item.expenseDate),
    [expensesResult.items]
  );

  function pushFilters(nextQuery: string, nextType: string) {
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = nextQuery.trim();
    if (trimmed) {
      params.set("q", trimmed);
    } else {
      params.delete("q");
    }
    if (nextType && nextType !== "ALL") {
      params.set("type", nextType);
    } else {
      params.delete("type");
    }
    params.delete("lPage");
    params.delete("ePage");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-bold leading-tight text-slate-900 dark:text-white">
          {isBn ? "আর্থিক লেনদেন" : "Financial transactions"}
        </h1>
        <p className="mt-1 text-[13px] leading-snug text-slate-500 dark:text-slate-400">
          {isBn
            ? "অনুমোদিত জমা, খরচ এবং রিভার্সালের অপরিবর্তনীয় খতিয়ান।"
            : "Immutable ledger of approved deposits, expenses and reversals."}
        </p>
      </div>

      {/* Prototype Filter Card + Total In / Total Out Strip */}
      <Card className="space-y-3 p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            pushFilters(query, initialType);
          }}
          className="grid gap-3 sm:grid-cols-12"
        >
          <div className="relative sm:col-span-7">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isBn
                  ? "বিবরণ বা খাত খুঁজুন..."
                  : "Search description or category..."
              }
              className="pr-10 pl-10"
              aria-label={isBn ? "লেনদেন খুঁজুন" : "Search transactions"}
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  pushFilters("", initialType);
                }}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          <div className="sm:col-span-5">
            <Select
              value={initialType}
              onChange={(e) => pushFilters(query, e.target.value)}
              aria-label={isBn ? "খতিয়ানের ধরন" : "Ledger type"}
            >
              <option value="ALL">
                {isBn ? "খতিয়ানের ধরন: সকল" : "Ledger type: All"}
              </option>
              {filterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-100 px-3.5 py-2 text-[12px] tabular-nums dark:bg-[#1B2130]">
          <span className="text-slate-500 dark:text-slate-400">
            {isBn ? "মোট আগত" : "Total in"}:{" "}
            <b className="text-emerald-500">
              {formatBdt(totalInPoisha, { locale: lang })}
            </b>
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {isBn ? "মোট বহির্গামী" : "Total out"}:{" "}
            <b className="text-rose-500">
              {formatBdt(totalOutPoisha, { locale: lang })}
            </b>
          </span>
        </div>
      </Card>

      {/* Segmented Tabs: Ledger vs Expenses */}
      <SegmentedControl
        fullWidth
        value={tab}
        onChange={setTab}
        options={[
          {
            value: "ledger",
            label: `${isBn ? "খতিয়ান" : "Ledger"} (${formatLocalizedNumber(
              ledgerResult.totalCount,
              lang
            )})`,
          },
          {
            value: "expenses",
            label: `${isBn ? "খরচসমূহ" : "Expenses"} (${formatLocalizedNumber(
              expensesResult.totalCount,
              lang
            )})`,
          },
        ]}
      />

      {/* Tab 1: Date-Grouped Immutable Ledger Cards */}
      {tab === "ledger" ? (
        ledgerResult.items.length === 0 ? (
          <EmptyState
            icon={<Search className="h-4 w-4" />}
            title={isBn ? "কোনো এন্ট্রি পাওয়া যায়নি" : "No entries found"}
            description={
              isBn
                ? "অন্য শব্দ বা ধরন দিয়ে খুঁজে দেখুন।"
                : "Try a different search keyword or ledger type."
            }
          />
        ) : (
          <div className="space-y-4">
            {groupedLedger.map(([dateKey, entries]) => (
              <div key={dateKey} className="space-y-2">
                <p className="px-0.5 text-[12.5px] font-bold text-slate-500 tabular-nums dark:text-slate-400">
                  {formatDhakaDate(dateKey, lang)}
                </p>
                <div className="grid gap-2.5 lg:grid-cols-2">
                  {entries.map((entry) => {
                    const isCredit = entry.direction === "CREDIT";
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setSelectedLedger(entry)}
                        className="flex w-full items-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-3 text-left shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] transition hover:border-[#2E2A85]/30 active:scale-[0.99] dark:border-[#1F2937] dark:bg-[#151A25] dark:shadow-[0_10px_28px_-16px_rgba(0,0,0,0.7)]"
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
                            {entry.description}
                          </p>
                          <p className="text-[12px] text-slate-500 dark:text-slate-400">
                            {translateLedgerEntryType(entry.entryType, lang)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-[14px] font-bold tabular-nums ${
                            isCredit ? "text-emerald-500" : "text-rose-500"
                          }`}
                        >
                          {isCredit ? "+" : "−"}
                          {formatBdt(entry.amountPoisha, { locale: lang })}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <Card className="overflow-hidden">
              <PaginationControls
                page={ledgerResult.page}
                pageSize={ledgerResult.pageSize}
                totalCount={ledgerResult.totalCount}
                prevHref={ledgerPrevHref}
                nextHref={ledgerNextHref}
              />
            </Card>
          </div>
        )
      ) : expensesResult.items.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-4 w-4" />}
          title={isBn ? "এখনো কোনো খরচ নেই" : "No expenses yet"}
          description={
            isBn
              ? "সোসাইটির কোনো খরচ রেকর্ড হলে এখানে দেখা যাবে।"
              : "Society expenses will appear here once recorded."
          }
        />
      ) : (
        <div className="space-y-4">
          {groupedExpenses.map(([dateKey, items]) => (
            <div key={dateKey} className="space-y-2">
              <p className="px-0.5 text-[12.5px] font-bold text-slate-500 tabular-nums dark:text-slate-400">
                {formatDhakaDate(dateKey, lang)}
              </p>
              <div className="grid gap-2.5 lg:grid-cols-2">
                {items.map((exp) => {
                  const isReversed = exp.status === "REVERSED";
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => setSelectedExpense(exp)}
                      className="flex w-full items-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-3 text-left shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] transition hover:border-[#2E2A85]/30 active:scale-[0.99] dark:border-[#1F2937] dark:bg-[#151A25] dark:shadow-[0_10px_28px_-16px_rgba(0,0,0,0.7)]"
                    >
                      <div
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                          isReversed
                            ? "bg-slate-100 text-slate-500 dark:bg-[#1B2130] dark:text-slate-400"
                            : "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"
                        }`}
                      >
                        <Receipt className="h-[18px] w-[18px]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-[13.5px] font-semibold text-slate-900 dark:text-white">
                            {exp.description}
                          </p>
                          {isReversed ? (
                            <Badge tone="danger">
                              {translateExpenseStatus(exp.status, lang)}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-[12px] text-slate-500 dark:text-slate-400">
                          {translateExpenseCategory(exp.category, lang)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-[14px] font-bold tabular-nums ${
                          isReversed
                            ? "text-slate-400 line-through"
                            : "text-rose-500"
                        }`}
                      >
                        −{formatBdt(exp.amountPoisha, { locale: lang })}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <Card className="overflow-hidden">
            <PaginationControls
              page={expensesResult.page}
              pageSize={expensesResult.pageSize}
              totalCount={expensesResult.totalCount}
              prevHref={expensePrevHref}
              nextHref={expenseNextHref}
            />
          </Card>
        </div>
      )}

      {/* Ledger Entry Detail Sheet / Modal */}
      <BottomSheet
        open={Boolean(selectedLedger)}
        onClose={() => setSelectedLedger(null)}
        title={isBn ? "লেনদেনের বিবরণ" : "Transaction details"}
      >
        {selectedLedger ? (
          <div>
            <div className="mb-4 text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isBn ? "পরিমাণ" : "Amount"}
              </p>
              <p
                className={`mt-0.5 text-[30px] font-bold tabular-nums ${
                  selectedLedger.direction === "CREDIT"
                    ? "text-emerald-500"
                    : "text-rose-500"
                }`}
              >
                {selectedLedger.direction === "CREDIT" ? "+" : "−"}
                {formatBdt(selectedLedger.amountPoisha, { locale: lang })}
              </p>
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 dark:divide-[#1F2937] dark:border-[#1F2937]">
              {[
                [
                  isBn ? "তারিখ" : "Date",
                  formatDhakaDate(selectedLedger.effectiveDate, lang),
                ],
                [
                  isBn ? "খাত" : "Category",
                  translateLedgerEntryType(selectedLedger.entryType, lang),
                ],
                [isBn ? "বিবরণ" : "Description", selectedLedger.description],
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

      {/* Expense Detail Sheet / Modal */}
      <BottomSheet
        open={Boolean(selectedExpense)}
        onClose={() => setSelectedExpense(null)}
        title={isBn ? "খরচের বিবরণ" : "Expense details"}
      >
        {selectedExpense ? (
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isBn ? "খরচের পরিমাণ" : "Expense amount"}
              </p>
              <p className="mt-0.5 text-[30px] font-bold text-rose-500 tabular-nums">
                −{formatBdt(selectedExpense.amountPoisha, { locale: lang })}
              </p>
              <div className="mt-1">
                <Badge tone={statusToBadgeTone(selectedExpense.status)}>
                  {translateExpenseStatus(selectedExpense.status, lang)}
                </Badge>
              </div>
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 dark:divide-[#1F2937] dark:border-[#1F2937]">
              {[
                [
                  isBn ? "তারিখ" : "Date",
                  formatDhakaDate(selectedExpense.expenseDate, lang),
                ],
                [
                  isBn ? "খাত" : "Category",
                  translateExpenseCategory(selectedExpense.category, lang),
                ],
                [
                  isBn ? "এন্ট্রি দিয়েছেন" : "Recorded by",
                  selectedExpense.createdByName,
                ],
                [isBn ? "বিবরণ" : "Description", selectedExpense.description],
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

            {selectedExpense.receiptPath ? (
              <a
                href={`/api/expenses/${selectedExpense.id}/receipt`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#EEEDFB] text-[13.5px] font-bold text-[#2E2A85] ring-1 ring-[#2E2A85]/10 transition hover:bg-[#E3E1F8] dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE]"
              >
                <ExternalLink className="h-4 w-4" />
                <span>{isBn ? "ভাউচার / রসিদ দেখুন" : "View voucher / receipt"}</span>
              </a>
            ) : null}

            {selectedExpense.reversalReason ? (
              <div className="rounded-2xl bg-rose-50 p-3.5 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-200">
                <p className="font-bold">
                  {isBn ? "রিভার্সালের কারণ" : "Reversal reason"}
                </p>
                <p className="mt-0.5">{selectedExpense.reversalReason}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}
