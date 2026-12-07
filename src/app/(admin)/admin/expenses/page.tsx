import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import { getServerLocale } from "@/lib/i18n/server";
import { getExpensesForGroup } from "@/lib/queries/admin";
import { ExpensesManager } from "@/components/features/expenses/expenses-manager";

export const metadata: Metadata = {
  title: "Manage Expenses",
};

export default async function AdminExpensesPage() {
  const [ctx, lang] = await Promise.all([
    requireAdminContext(),
    getServerLocale(),
  ]);
  const isBn = lang === "bn";
  const expenses = await getExpensesForGroup(ctx.groupId);
  const today = getDhakaToday();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isBn ? "খরচ ব্যবস্থাপনা" : "Expense Management"}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isBn
            ? "সোসাইটির যাচাইকৃত খরচ রেকর্ড করুন অথবা প্রয়োজনে রিভার্সাল এন্ট্রি দিন।"
            : "Record verified society expenses or issue audited reversals."}
        </p>
      </div>

      <ExpensesManager expenses={expenses} defaultDate={today.isoDate} />
    </div>
  );
}
