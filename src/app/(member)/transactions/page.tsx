import { Suspense } from "react";
import type { Metadata } from "next";
import { requireMemberContext } from "@/lib/auth/guards";
import { formatDhakaDate } from "@/lib/finance/dates";
import { formatBdt, formatLocalizedNumber } from "@/lib/finance/money";
import {
  translateExpenseCategory,
  translateExpenseStatus,
  translateLedgerEntryType,
} from "@/lib/i18n/labels";
import { getServerLocale } from "@/lib/i18n/server";
import { normalizePage } from "@/lib/pagination";
import { getExpensesPage } from "@/lib/queries/admin";
import { getLedgerTransactionsPage } from "@/lib/queries/financial";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PaginationControls } from "@/components/ui/pagination";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { TableFilterBar } from "@/components/ui/table-filter-bar";

export const metadata: Metadata = {
  title: "Transactions",
};

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, lang, params] = await Promise.all([
    requireMemberContext(),
    getServerLocale(),
    searchParams,
  ]);
  const isBn = lang === "bn";

  const LEDGER_TYPE_OPTIONS = [
    {
      value: "DEPOSIT_CREDIT",
      label: isBn ? "ডিপোজিট জমা" : "Deposit Credit",
    },
    {
      value: "EXPENSE_DEBIT",
      label: isBn ? "খরচ" : "Expense Debit",
    },
    {
      value: "EXPENSE_REVERSAL",
      label: isBn ? "খরচ রিভার্সাল" : "Expense Reversal",
    },
  ];

  const search = typeof params.q === "string" ? params.q : "";
  const entryType = typeof params.type === "string" ? params.type : "ALL";
  const ledgerPage = normalizePage(params.lPage);
  const expensePage = normalizePage(params.ePage);

  const [ledgerResult, expensesResult] = await Promise.all([
    getLedgerTransactionsPage(ctx.groupId, {
      page: ledgerPage,
      pageSize: 25,
      search,
      entryType,
    }),
    getExpensesPage(ctx.groupId, {
      page: expensePage,
      pageSize: 25,
      search,
    }),
  ]);

  function buildPageHref(key: "lPage" | "ePage", nextPage: number): string {
    const qs = new URLSearchParams();
    if (search) qs.set("q", search);
    if (entryType && entryType !== "ALL") qs.set("type", entryType);
    if (key === "lPage") {
      qs.set("lPage", String(nextPage));
      if (expensePage > 1) qs.set("ePage", String(expensePage));
    } else {
      if (ledgerPage > 1) qs.set("lPage", String(ledgerPage));
      qs.set("ePage", String(nextPage));
    }
    return `/transactions?${qs.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isBn
            ? "যাচাইকৃত লেনদেন ও খরচ"
            : "Verified Transactions & Expenses"}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isBn
            ? "অনুমোদিত ডিপোজিট, খরচ এবং রিভার্সালের অপরিবর্তনীয় খাতা। অপেক্ষমাণ বা বাতিল ডিপোজিট এখানে আসে না।"
            : "Immutable ledger of approved deposits, posted expenses, and reversals. Pending or rejected deposits never appear here."}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{isBn ? "লেজার এন্ট্রি" : "Ledger Entries"}</CardTitle>
          <CardDescription>
            {isBn
              ? `${formatLocalizedNumber(ledgerResult.totalCount, lang)}টি যাচাইকৃত এন্ট্রি সংরক্ষিত।`
              : `${ledgerResult.totalCount} verified ${
                  ledgerResult.totalCount === 1 ? "entry" : "entries"
                } recorded.`}
          </CardDescription>
        </CardHeader>
        <Suspense fallback={null}>
          <TableFilterBar
            searchPlaceholder={
              isBn
                ? "বিবরণ বা খরচের তথ্য খুঁজুন..."
                : "Search ledger or expense description..."
            }
            searchParam="q"
            selectParam="type"
            selectLabel={isBn ? "সকল ধরন" : "All Entry Types"}
            selectOptions={LEDGER_TYPE_OPTIONS}
            resetPageParams={["lPage", "ePage"]}
          />
        </Suspense>
        <CardContent className="p-0">
          {ledgerResult.items.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title={isBn ? "কোনো লেনদেন পাওয়া যায়নি" : "No matching transactions"}
                description={
                  isBn
                    ? "অনুমোদিত সদস্য জমা ও সোসাইটির খরচ এখানে দেখাবে।"
                    : "Approved member deposits and posted society expenses will appear here."
                }
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 sm:hidden dark:divide-slate-800">
                {ledgerResult.items.map((entry) => {
                  const isCredit = entry.direction === "CREDIT";
                  return (
                    <div key={entry.id} className="space-y-1.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <Badge
                          tone={
                            entry.entryType === "DEPOSIT_CREDIT"
                              ? "success"
                              : entry.entryType === "EXPENSE_REVERSAL"
                              ? "info"
                              : "danger"
                          }
                        >
                          {translateLedgerEntryType(entry.entryType, lang)}
                        </Badge>
                        <span
                          className={`font-semibold tabular-nums ${
                            isCredit
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-rose-700 dark:text-rose-400"
                          }`}
                        >
                          {formatBdt(
                            isCredit ? entry.amountPoisha : -entry.amountPoisha,
                            { showPlusSign: true, locale: lang }
                          )}
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 dark:text-slate-200">
                        {entry.description}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDhakaDate(entry.effectiveDate, lang)}
                      </p>
                    </div>
                  );
                })}
              </div>
              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>{isBn ? "তারিখ" : "Effective Date"}</Th>
                      <Th>{isBn ? "ধরন" : "Type"}</Th>
                      <Th>{isBn ? "বিবরণ" : "Description"}</Th>
                      <Th className="text-right">{isBn ? "পরিমাণ" : "Amount"}</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {ledgerResult.items.map((entry) => {
                      const isCredit = entry.direction === "CREDIT";
                      return (
                        <tr key={entry.id}>
                          <Td className="whitespace-nowrap">
                            {formatDhakaDate(entry.effectiveDate, lang)}
                          </Td>
                          <Td>
                            <Badge
                              tone={
                                entry.entryType === "DEPOSIT_CREDIT"
                                  ? "success"
                                  : entry.entryType === "EXPENSE_REVERSAL"
                                  ? "info"
                                  : "danger"
                              }
                            >
                              {translateLedgerEntryType(entry.entryType, lang)}
                            </Badge>
                          </Td>
                          <Td className="max-w-md">{entry.description}</Td>
                          <Td
                            className={`text-right font-semibold tabular-nums ${
                              isCredit
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-rose-700 dark:text-rose-400"
                            }`}
                          >
                            {formatBdt(
                              isCredit ? entry.amountPoisha : -entry.amountPoisha,
                              { showPlusSign: true, locale: lang }
                            )}
                          </Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </TableContainer>
              </div>
              <PaginationControls
                page={ledgerResult.page}
                pageSize={ledgerResult.pageSize}
                totalCount={ledgerResult.totalCount}
                prevHref={
                  ledgerResult.page > 1
                    ? buildPageHref("lPage", ledgerResult.page - 1)
                    : undefined
                }
                nextHref={buildPageHref("lPage", ledgerResult.page + 1)}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{isBn ? "সোসাইটির খরচ" : "Society Expenses"}</CardTitle>
          <CardDescription>
            {isBn
              ? `মোট ${formatLocalizedNumber(expensesResult.totalCount, lang)}টি খরচ সংরক্ষিত।`
              : `${expensesResult.totalCount} total ${
                  expensesResult.totalCount === 1 ? "expense" : "expenses"
                } recorded.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {expensesResult.items.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title={isBn ? "কোনো খরচ পাওয়া যায়নি" : "No matching expenses"}
                description={
                  isBn
                    ? "অ্যাডমিনদের পোস্ট করা খরচ এখানে দেখাবে।"
                    : "Society expenses posted by administrators will appear here."
                }
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 sm:hidden dark:divide-slate-800">
                {expensesResult.items.map((exp) => (
                  <div key={exp.id} className="space-y-1.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {translateExpenseCategory(exp.category, lang)}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDhakaDate(exp.expenseDate, lang)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-rose-700 tabular-nums dark:text-rose-400">
                          {formatBdt(exp.amountPoisha, { locale: lang })}
                        </p>
                        <Badge
                          tone={exp.status === "POSTED" ? "neutral" : "warning"}
                        >
                          {translateExpenseStatus(exp.status, lang)}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {exp.description}
                    </p>
                    {exp.status === "REVERSED" && exp.reversalReason ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {isBn ? "রিভার্স কারণ:" : "Reversed:"} {exp.reversalReason}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
              <div className="hidden sm:block">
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
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {expensesResult.items.map((exp) => (
                      <tr key={exp.id}>
                        <Td className="whitespace-nowrap">
                          {formatDhakaDate(exp.expenseDate, lang)}
                        </Td>
                        <Td className="whitespace-nowrap font-medium">
                          {translateExpenseCategory(exp.category, lang)}
                        </Td>
                        <Td className="max-w-md">
                          <div>{exp.description}</div>
                          {exp.status === "REVERSED" && exp.reversalReason ? (
                            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {isBn ? "রিভার্স কারণ:" : "Reversed:"} {exp.reversalReason}
                            </div>
                          ) : null}
                        </Td>
                        <Td>
                          <Badge
                            tone={exp.status === "POSTED" ? "neutral" : "warning"}
                          >
                            {translateExpenseStatus(exp.status, lang)}
                          </Badge>
                        </Td>
                        <Td className="text-right font-semibold text-rose-700 tabular-nums dark:text-rose-400">
                          {formatBdt(exp.amountPoisha, { locale: lang })}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </TableContainer>
              </div>
              <PaginationControls
                page={expensesResult.page}
                pageSize={expensesResult.pageSize}
                totalCount={expensesResult.totalCount}
                prevHref={
                  expensesResult.page > 1
                    ? buildPageHref("ePage", expensesResult.page - 1)
                    : undefined
                }
                nextHref={buildPageHref("ePage", expensesResult.page + 1)}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
