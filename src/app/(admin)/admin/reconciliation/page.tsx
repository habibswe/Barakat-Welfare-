import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import { getServerLocale } from "@/lib/i18n/server";
import { getReconciliationsForGroup } from "@/lib/queries/admin";
import { getGroupFinancialSummary } from "@/lib/queries/financial";
import { ReconciliationView } from "@/components/features/reconciliation/reconciliation-view";

export const metadata: Metadata = {
  title: "Bank Reconciliation",
};

export default async function AdminReconciliationPage() {
  const [ctx, lang] = await Promise.all([
    requireAdminContext(),
    getServerLocale(),
  ]);
  const isBn = lang === "bn";
  const [summary, reconciliations] = await Promise.all([
    getGroupFinancialSummary(ctx.groupId),
    getReconciliationsForGroup(ctx.groupId),
  ]);

  const today = getDhakaToday();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isBn ? "ব্যাংক রিকনসিলিয়েশন" : "Bank Reconciliation"}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isBn
            ? "আর্থিক ইতিহাস পরিবর্তন না করেই ব্যাংক স্টেটমেন্টের সাথে সোসাইটি লেজার মিলিয়ে দেখুন।"
            : "Verify bank statement balances against the authoritative society ledger without altering financial history."}
        </p>
      </div>

      <ReconciliationView
        currentLedgerBalancePoisha={summary?.verifiedBalancePoisha ?? 0}
        reconciliations={reconciliations}
        defaultDate={today.isoDate}
      />
    </div>
  );
}
