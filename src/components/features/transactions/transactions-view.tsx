"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight, Calendar, Receipt, Tag, User } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Badge } from "@/components/ui/badge";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PaginationControls } from "@/components/ui/pagination";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { TableFilterBar, type FilterOption } from "@/components/ui/table-filter-bar";
import { formatDhakaDate } from "@/lib/finance/dates";
import { formatBdt, formatLocalizedNumber } from "@/lib/finance/money";
import {
  translateExpenseCategory,
  translateExpenseStatus,
  translateLedgerEntryType,
} from "@/lib/i18n/labels";
import type { ExpenseItem } from "@/lib/queries/admin";
import type { LedgerTransactionItem, PaginatedResult } from "@/lib/queries/financial";

interface TransactionsViewProps {
  ledgerResult: PaginatedResult<LedgerTransactionItem>;
  expensesResult: PaginatedResult<ExpenseItem>;
  ledgerPrevHref?: string;
  ledgerNextHref?: string;
  expensePrevHref?: string;
  expenseNextHref?: string;
  filterOptions: FilterOption[];
}

function groupByDate<T>(items: T[], getDate: (item: T) => string): Array<[string, T[]]> {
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
  ledgerPrevHref,
  ledgerNextHref,
  expensePrevHref,
  expenseNextHref,
  filterOptions,
}: TransactionsViewProps) {
  const { lang } = usePreferences();
  const isBn = lang === "bn";
  const [mobileTab, setMobileTab] = React.useState<"ledger" | "expenses">("ledger");
  const [selectedLedger, setSelectedLedger] = React.useState<LedgerTransactionItem | null>(null);
  const [selectedExpense, setSelectedExpense] = React.useState<ExpenseItem | null>(null);

  const groupedLedger = React.useMemo(
    () => groupByDate(ledgerResult.items, (item) => item.effectiveDate),
    [ledgerResult.items]
  );

  const groupedExpenses = React.useMemo(
    () => groupByDate(expensesResult.items, (item) => item.expenseDate),
    [expensesResult.items]
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
          {isBn ? "আর্থিক লেনদেন" : "Financial Transactions"}
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          {isBn
            ? "অনুমোদিত জমা, খরচ এবং রিভার্সালের অপরিবর্তনীয় খতিয়ান।"
            : "Immutable ledger of all approved inflows, expenses, and reversals."}
        </p>
      </div>

      <React.Suspense fallback={null}>
        <TableFilterBar
          searchPlaceholder={
            isBn ? "বিবরণ বা খাত খুঁজুন..." : "Search description or category..."
          }
          searchParam="q"
          selectParam="type"
          selectLabel={isBn ? "খতিয়ানের ধরন" : "Ledger Type"}
          selectOptions={filterOptions}
          resetPageParams={["lPage", "ePage"]}
        />
      </React.Suspense>

      {/* Mobile Segmented Pill Tabs */}
      <div className="flex rounded-full bg-[#F2F1F9] p-1 sm:hidden dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setMobileTab("ledger")}
          className={`flex-1 rounded-full px-3 py-2 text-xs font-semibold transition-all ${
            mobileTab === "ledger"
              ? "bg-[#332A92] text-white shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          {isBn ? "খতিয়ান" : "Ledger"} ({formatLocalizedNumber(ledgerResult.totalCount, lang)})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("expenses")}
          className={`flex-1 rounded-full px-3 py-2 text-xs font-semibold transition-all ${
            mobileTab === "expenses"
              ? "bg-[#332A92] text-white shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          {isBn ? "খরচসমূহ" : "Expenses"} ({formatLocalizedNumber(expensesResult.totalCount, lang)})
        </button>
      </div>

      {/* Mobile Date-Grouped Ledger Feed */}
      <div className={`space-y-4 sm:hidden ${mobileTab === "ledger" ? "block" : "hidden"}`}>
        {ledgerResult.items.length === 0 ? (
          <Card>
            <EmptyState
              title={isBn ? "কোনো লেনদেন পাওয়া যায়নি" : "No ledger transactions found"}
              description={
                isBn ? "সার্চ বা ফিল্টার পরিবর্তন করে দেখুন।" : "Try clearing your search or type filter."
              }
            />
          </Card>
        ) : (
          <>
            {groupedLedger.map(([dateKey, entries]) => (
              <div key={dateKey} className="space-y-2">
                <p className="px-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {formatDhakaDate(dateKey, lang)}
                </p>
                <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_-2px_rgba(15,23,42,0.04)] dark:divide-slate-800/80 dark:border-slate-800 dark:bg-slate-900">
                  {entries.map((entry) => {
                    const isCredit = entry.direction === "CREDIT";
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setSelectedLedger(entry)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors active:bg-slate-50 dark:active:bg-slate-800/60"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                              isCredit
                                ? "bg-[#F2F1F9] text-[#332A92] dark:bg-indigo-950/60 dark:text-indigo-300"
                                : "bg-[#FFF0F3] text-[#FF4267] dark:bg-rose-950/60 dark:text-rose-300"
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {entry.description}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                              {translateLedgerEntryType(entry.entryType, lang)}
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
                          {isCredit ? "+" : "-"}
                          {formatBdt(entry.amountPoisha, { locale: lang })}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <PaginationControls
              page={ledgerResult.page}
              pageSize={ledgerResult.pageSize}
              totalCount={ledgerResult.totalCount}
              prevHref={ledgerPrevHref}
              nextHref={ledgerNextHref}
            />
          </>
        )}
      </div>

      {/* Mobile Date-Grouped Expenses Feed */}
      <div className={`space-y-4 sm:hidden ${mobileTab === "expenses" ? "block" : "hidden"}`}>
        {expensesResult.items.length === 0 ? (
          <Card>
            <EmptyState
              title={isBn ? "কোনো খরচ পাওয়া যায়নি" : "No expenses found"}
              description={
                isBn ? "সার্চ পরিবর্তন করে দেখুন।" : "Try clearing your search or check back later."
              }
            />
          </Card>
        ) : (
          <>
            {groupedExpenses.map(([dateKey, items]) => (
              <div key={dateKey} className="space-y-2">
                <p className="px-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {formatDhakaDate(dateKey, lang)}
                </p>
                <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_-2px_rgba(15,23,42,0.04)] dark:divide-slate-800/80 dark:border-slate-800 dark:bg-slate-900">
                  {items.map((exp) => {
                    const isReversed = exp.status === "REVERSED";
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => setSelectedExpense(exp)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors active:bg-slate-50 dark:active:bg-slate-800/60"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                              isReversed
                                ? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                                : "bg-[#FFF0F3] text-[#FF4267] dark:bg-rose-950/60 dark:text-rose-300"
                            }`}
                          >
                            <Receipt className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {exp.description}
                              </p>
                              {isReversed ? (
                                <Badge tone="danger">
                                  {translateExpenseStatus(exp.status, lang)}
                                </Badge>
                              ) : null}
                            </div>
                            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                              {translateExpenseCategory(exp.category, lang)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-sm font-bold tabular-nums ${
                            isReversed
                              ? "text-slate-400 line-through"
                              : "text-[#FF4267] dark:text-rose-400"
                          }`}
                        >
                          -{formatBdt(exp.amountPoisha, { locale: lang })}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <PaginationControls
              page={expensesResult.page}
              pageSize={expensesResult.pageSize}
              totalCount={expensesResult.totalCount}
              prevHref={expensePrevHref}
              nextHref={expenseNextHref}
            />
          </>
        )}
      </div>

      {/* Desktop Ledger Table */}
      <Card className="hidden sm:block">
        <CardHeader>
          <CardTitle>{isBn ? "যাচাইকৃত খতিয়ান এন্ট্রি" : "Verified Ledger Entries"}</CardTitle>
          <CardDescription>
            {isBn
              ? `মোট ${formatLocalizedNumber(ledgerResult.totalCount, lang)}টি এন্ট্রি`
              : `Showing ${ledgerResult.totalCount} ${
                  ledgerResult.totalCount === 1 ? "entry" : "entries"
                }.`}
          </CardDescription>
        </CardHeader>
        {ledgerResult.items.length === 0 ? (
          <EmptyState
            title={isBn ? "কোনো লেনদেন পাওয়া যায়নি" : "No ledger transactions found"}
            description={
              isBn ? "সার্চ বা ফিল্টার পরিবর্তন করে দেখুন।" : "Try clearing your search or type filter."
            }
          />
        ) : (
          <>
            <TableContainer>
              <thead>
                <tr>
                  <Th>{isBn ? "তারিখ" : "Date"}</Th>
                  <Th>{isBn ? "ধরন" : "Type"}</Th>
                  <Th>{isBn ? "বিবরণ" : "Description"}</Th>
                  <Th className="text-right">{isBn ? "পরিমাণ" : "Amount"}</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {ledgerResult.items.map((entry) => (
                  <tr key={entry.id}>
                    <Td className="whitespace-nowrap">
                      {formatDhakaDate(entry.effectiveDate, lang)}
                    </Td>
                    <Td>
                      <Badge tone={entry.direction === "CREDIT" ? "success" : "danger"}>
                        {translateLedgerEntryType(entry.entryType, lang)}
                      </Badge>
                    </Td>
                    <Td>{entry.description}</Td>
                    <Td
                      className={`text-right font-semibold tabular-nums ${
                        entry.direction === "CREDIT"
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-rose-700 dark:text-rose-400"
                      }`}
                    >
                      {entry.direction === "CREDIT" ? "+" : "-"}
                      {formatBdt(entry.amountPoisha, { locale: lang })}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableContainer>
            <PaginationControls
              page={ledgerResult.page}
              pageSize={ledgerResult.pageSize}
              totalCount={ledgerResult.totalCount}
              prevHref={ledgerPrevHref}
              nextHref={ledgerNextHref}
            />
          </>
        )}
      </Card>

      {/* Desktop Expenses Table */}
      <Card className="hidden sm:block">
        <CardHeader>
          <CardTitle>{isBn ? "গ্রুপের খরচসমূহ" : "Group Expenses"}</CardTitle>
          <CardDescription>
            {isBn
              ? `মোট ${formatLocalizedNumber(expensesResult.totalCount, lang)}টি খরচ`
              : `Showing ${expensesResult.totalCount} ${
                  expensesResult.totalCount === 1 ? "expense" : "expenses"
                }.`}
          </CardDescription>
        </CardHeader>
        {expensesResult.items.length === 0 ? (
          <EmptyState
            title={isBn ? "কোনো খরচ পাওয়া যায়নি" : "No expenses found"}
            description={
              isBn ? "সার্চ পরিবর্তন করে দেখুন।" : "Try clearing your search or check back later."
            }
          />
        ) : (
          <>
            <TableContainer>
              <thead>
                <tr>
                  <Th>{isBn ? "তারিখ" : "Date"}</Th>
                  <Th>{isBn ? "খাত" : "Category"}</Th>
                  <Th>{isBn ? "বিবরণ" : "Description"}</Th>
                  <Th>{isBn ? "অবস্থা" : "Status"}</Th>
                  <Th className="text-right">{isBn ? "পরিমাণ" : "Amount"}</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {expensesResult.items.map((exp) => (
                  <tr key={exp.id}>
                    <Td className="whitespace-nowrap">
                      {formatDhakaDate(exp.expenseDate, lang)}
                    </Td>
                    <Td className="font-medium">{translateExpenseCategory(exp.category, lang)}</Td>
                    <Td>
                      <p>{exp.description}</p>
                      {exp.reversalReason ? (
                        <p className="text-xs text-rose-600 dark:text-rose-400">
                          {isBn ? "রিভার্সালের কারণ:" : "Reversal:"} {exp.reversalReason}
                        </p>
                      ) : null}
                    </Td>
                    <Td>
                      <Badge tone={exp.status === "POSTED" ? "neutral" : "danger"}>
                        {translateExpenseStatus(exp.status, lang)}
                      </Badge>
                    </Td>
                    <Td className="text-right font-semibold tabular-nums">
                      {formatBdt(exp.amountPoisha, { locale: lang })}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableContainer>
            <PaginationControls
              page={expensesResult.page}
              pageSize={expensesResult.pageSize}
              totalCount={expensesResult.totalCount}
              prevHref={expensePrevHref}
              nextHref={expenseNextHref}
            />
          </>
        )}
      </Card>

      {/* Ledger Entry Detail BottomSheet */}
      <BottomSheet
        open={Boolean(selectedLedger)}
        onClose={() => setSelectedLedger(null)}
        title={isBn ? "লেনদেনের বিবরণ" : "Transaction Details"}
        subtitle={
          selectedLedger ? translateLedgerEntryType(selectedLedger.entryType, lang) : undefined
        }
      >
        {selectedLedger ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isBn ? "পরিমাণ" : "Amount"}
                </p>
                <p
                  className={`mt-0.5 text-2xl font-bold tabular-nums ${
                    selectedLedger.direction === "CREDIT"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-700 dark:text-rose-400"
                  }`}
                >
                  {selectedLedger.direction === "CREDIT" ? "+" : "-"}
                  {formatBdt(selectedLedger.amountPoisha, { locale: lang })}
                </p>
              </div>
              <Badge tone={selectedLedger.direction === "CREDIT" ? "success" : "danger"}>
                {selectedLedger.direction === "CREDIT"
                  ? isBn
                    ? "জমা"
                    : "Credit"
                  : isBn
                    ? "খরচ"
                    : "Debit"}
              </Badge>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-100 p-4 text-sm dark:border-slate-800">
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Calendar className="h-4 w-4" />
                  {isBn ? "তারিখ" : "Date"}
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {formatDhakaDate(selectedLedger.effectiveDate, lang)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Tag className="h-4 w-4" />
                  {isBn ? "ধরন" : "Type"}
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {translateLedgerEntryType(selectedLedger.entryType, lang)}
                </span>
              </div>
              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isBn ? "বিবরণ" : "Description"}
                </p>
                <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                  {selectedLedger.description}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </BottomSheet>

      {/* Expense Detail BottomSheet */}
      <BottomSheet
        open={Boolean(selectedExpense)}
        onClose={() => setSelectedExpense(null)}
        title={isBn ? "খরচের বিবরণ" : "Expense Details"}
        subtitle={
          selectedExpense ? translateExpenseCategory(selectedExpense.category, lang) : undefined
        }
      >
        {selectedExpense ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isBn ? "পরিমাণ" : "Amount"}
                </p>
                <p className="mt-0.5 text-2xl font-bold text-rose-700 tabular-nums dark:text-rose-400">
                  -{formatBdt(selectedExpense.amountPoisha, { locale: lang })}
                </p>
              </div>
              <Badge tone={selectedExpense.status === "POSTED" ? "neutral" : "danger"}>
                {translateExpenseStatus(selectedExpense.status, lang)}
              </Badge>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-100 p-4 text-sm dark:border-slate-800">
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Calendar className="h-4 w-4" />
                  {isBn ? "তারিখ" : "Date"}
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {formatDhakaDate(selectedExpense.expenseDate, lang)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Tag className="h-4 w-4" />
                  {isBn ? "খাত" : "Category"}
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {translateExpenseCategory(selectedExpense.category, lang)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <User className="h-4 w-4" />
                  {isBn ? "এন্ট্রি দিয়েছেন" : "Recorded By"}
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {selectedExpense.createdByName}
                </span>
              </div>
              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isBn ? "বিবরণ" : "Description"}
                </p>
                <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                  {selectedExpense.description}
                </p>
              </div>
              {selectedExpense.reversalReason ? (
                <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                  <p className="font-semibold">
                    {isBn ? "রিভার্সালের কারণ" : "Reversal Reason"}
                  </p>
                  <p className="mt-0.5">{selectedExpense.reversalReason}</p>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}
