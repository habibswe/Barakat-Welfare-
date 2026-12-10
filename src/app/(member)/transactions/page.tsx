import * as React from "react";
import type { Metadata } from "next";
import { TransactionsView } from "@/components/features/transactions/transactions-view";
import { requireMemberContext } from "@/lib/auth/guards";
import { getServerLocale } from "@/lib/i18n/server";
import { normalizePage } from "@/lib/pagination";
import { getExpensesPage } from "@/lib/queries/admin";
import {
  getGroupFinancialSummary,
  getLedgerTransactionsPage,
} from "@/lib/queries/financial";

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
      label: isBn ? "ডিপোজিট জমা" : "Deposits",
    },
    {
      value: "EXPENSE_DEBIT",
      label: isBn ? "খরচ" : "Expenses",
    },
    {
      value: "EXPENSE_REVERSAL",
      label: isBn ? "রিভার্সাল" : "Reversals",
    },
  ];

  const search = typeof params.q === "string" ? params.q : "";
  const entryType = typeof params.type === "string" ? params.type : "ALL";
  const ledgerPage = normalizePage(params.lPage);
  const expensePage = normalizePage(params.ePage);

  const [summary, ledgerResult, expensesResult] = await Promise.all([
    getGroupFinancialSummary(ctx.groupId),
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

  const ledgerTotalPages = Math.max(
    1,
    Math.ceil(ledgerResult.totalCount / ledgerResult.pageSize)
  );
  const expenseTotalPages = Math.max(
    1,
    Math.ceil(expensesResult.totalCount / expensesResult.pageSize)
  );

  return (
    <React.Suspense fallback={null}>
      <TransactionsView
        ledgerResult={ledgerResult}
        expensesResult={expensesResult}
        totalInPoisha={summary?.totalApprovedDepositsPoisha ?? 0}
        totalOutPoisha={summary?.totalPostedExpensesPoisha ?? 0}
        initialSearch={search}
        initialType={entryType}
        ledgerPrevHref={
          ledgerResult.page > 1
            ? buildPageHref("lPage", ledgerResult.page - 1)
            : undefined
        }
        ledgerNextHref={
          ledgerResult.page < ledgerTotalPages
            ? buildPageHref("lPage", ledgerResult.page + 1)
            : undefined
        }
        expensePrevHref={
          expensesResult.page > 1
            ? buildPageHref("ePage", expensesResult.page - 1)
            : undefined
        }
        expenseNextHref={
          expensesResult.page < expenseTotalPages
            ? buildPageHref("ePage", expensesResult.page + 1)
            : undefined
        }
        filterOptions={LEDGER_TYPE_OPTIONS}
      />
    </React.Suspense>
  );
}
