import { Suspense } from "react";
import type { Metadata } from "next";
import { requireMemberContext } from "@/lib/auth/guards";
import { formatDhakaDate } from "@/lib/finance/dates";
import { formatBdt } from "@/lib/finance/money";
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

const LEDGER_TYPE_OPTIONS = [
  { value: "DEPOSIT_CREDIT", label: "Deposit Credit" },
  { value: "EXPENSE_DEBIT", label: "Expense Debit" },
  { value: "EXPENSE_REVERSAL", label: "Expense Reversal" },
];

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireMemberContext();
  const params = await searchParams;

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
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Verified Transactions &amp; Expenses
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Immutable ledger of approved deposits, posted expenses, and reversals.
          Pending or rejected deposits never appear here.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ledger Entries</CardTitle>
          <CardDescription>
            {ledgerResult.totalCount} verified{" "}
            {ledgerResult.totalCount === 1 ? "entry" : "entries"} recorded.
          </CardDescription>
        </CardHeader>
        <Suspense fallback={null}>
          <TableFilterBar
            searchPlaceholder="Search ledger or expense description..."
            searchParam="q"
            selectParam="type"
            selectLabel="All Entry Types"
            selectOptions={LEDGER_TYPE_OPTIONS}
            resetPageParams={["lPage", "ePage"]}
          />
        </Suspense>
        <CardContent className="p-0">
          {ledgerResult.items.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No matching transactions"
                description="Approved member deposits and posted society expenses will appear here."
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 sm:hidden">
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
                          {entry.entryType.replace("_", " ")}
                        </Badge>
                        <span
                          className={`font-semibold tabular-nums ${
                            isCredit ? "text-emerald-700" : "text-rose-700"
                          }`}
                        >
                          {formatBdt(
                            isCredit ? entry.amountPoisha : -entry.amountPoisha,
                            { showPlusSign: true }
                          )}
                        </span>
                      </div>
                      <p className="text-sm text-slate-800">{entry.description}</p>
                      <p className="text-xs text-slate-500">
                        {formatDhakaDate(entry.effectiveDate)}
                      </p>
                    </div>
                  );
                })}
              </div>
              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>Effective Date</Th>
                      <Th>Type</Th>
                      <Th>Description</Th>
                      <Th className="text-right">Amount</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {ledgerResult.items.map((entry) => {
                      const isCredit = entry.direction === "CREDIT";
                      return (
                        <tr key={entry.id}>
                          <Td className="whitespace-nowrap">
                            {formatDhakaDate(entry.effectiveDate)}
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
                              {entry.entryType.replace("_", " ")}
                            </Badge>
                          </Td>
                          <Td className="max-w-md">{entry.description}</Td>
                          <Td
                            className={`text-right font-semibold tabular-nums ${
                              isCredit ? "text-emerald-700" : "text-rose-700"
                            }`}
                          >
                            {formatBdt(
                              isCredit ? entry.amountPoisha : -entry.amountPoisha,
                              { showPlusSign: true }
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
                buildHref={(next) => buildPageHref("lPage", next)}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Society Expenses</CardTitle>
          <CardDescription>
            {expensesResult.totalCount} total{" "}
            {expensesResult.totalCount === 1 ? "expense" : "expenses"} recorded.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {expensesResult.items.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No matching expenses"
                description="Society expenses posted by administrators will appear here."
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 sm:hidden">
                {expensesResult.items.map((exp) => (
                  <div key={exp.id} className="space-y-1.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-slate-900">
                          {exp.category}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDhakaDate(exp.expenseDate)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-rose-700 tabular-nums">
                          {formatBdt(exp.amountPoisha)}
                        </p>
                        <Badge
                          tone={exp.status === "POSTED" ? "neutral" : "warning"}
                        >
                          {exp.status}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600">{exp.description}</p>
                    {exp.status === "REVERSED" && exp.reversalReason ? (
                      <p className="text-xs text-slate-500">
                        Reversed: {exp.reversalReason}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>Date</Th>
                      <Th>Category</Th>
                      <Th>Description</Th>
                      <Th>Status</Th>
                      <Th className="text-right">Amount</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {expensesResult.items.map((exp) => (
                      <tr key={exp.id}>
                        <Td className="whitespace-nowrap">
                          {formatDhakaDate(exp.expenseDate)}
                        </Td>
                        <Td className="whitespace-nowrap font-medium">
                          {exp.category}
                        </Td>
                        <Td className="max-w-md">
                          <div>{exp.description}</div>
                          {exp.status === "REVERSED" && exp.reversalReason ? (
                            <div className="mt-1 text-xs text-slate-500">
                              Reversed: {exp.reversalReason}
                            </div>
                          ) : null}
                        </Td>
                        <Td>
                          <Badge
                            tone={exp.status === "POSTED" ? "neutral" : "warning"}
                          >
                            {exp.status}
                          </Badge>
                        </Td>
                        <Td className="text-right font-semibold text-rose-700 tabular-nums">
                          {formatBdt(exp.amountPoisha)}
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
                buildHref={(next) => buildPageHref("ePage", next)}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
