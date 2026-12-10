import type { Metadata } from "next";
import { requireMemberContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import { getServerLocale } from "@/lib/i18n/server";
import {
  ensureCurrentMonthContributions,
  getContributionsForGroup,
  getGroupFinancialSummary,
  getLedgerTransactions,
  getMemberOwnDeposits,
} from "@/lib/queries/financial";
import { DashboardView } from "@/components/features/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function MemberDashboardPage() {
  const [ctx, lang] = await Promise.all([
    requireMemberContext(),
    getServerLocale(),
  ]);
  const isBn = lang === "bn";
  await ensureCurrentMonthContributions(ctx.groupId);
  const today = getDhakaToday();

  const [
    summary,
    groupRowRes,
    allContributions,
    currentContributions,
    recentTransactions,
    ownDeposits,
  ] = await Promise.all([
    getGroupFinancialSummary(ctx.groupId),
    (await import("@/lib/supabase/server"))
      .createSupabaseServerClient()
      .then((sb) =>
        sb
          .from("groups")
          .select("monthly_due_day")
          .eq("id", ctx.groupId)
          .maybeSingle()
      ),
    getContributionsForGroup(ctx.groupId),
    getContributionsForGroup(ctx.groupId, {
      year: today.year,
      month: today.month,
    }),
    getLedgerTransactions(ctx.groupId, 8),
    getMemberOwnDeposits(ctx.groupId, ctx.memberId),
  ]);

  if (!summary) {
    return null;
  }

  const ownContributions = allContributions.filter(
    (c) => c.memberId === ctx.memberId
  );
  const monthlyDueDay = groupRowRes.data?.monthly_due_day ?? 20;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-bold leading-tight text-slate-900 dark:text-white">
          {isBn ? "সোসাইটির আর্থিক সারসংক্ষেপ" : "Society financial summary"}
        </h1>
        <p className="mt-1 text-[13px] leading-snug text-slate-500 dark:text-slate-400">
          {isBn
            ? "যাচাইকৃত লেজার ব্যালেন্স এবং মাসিক সঞ্চয়ের অগ্রগতি।"
            : "Verified ledger balance and monthly savings progress."}
        </p>
      </div>

      <DashboardView
        isAdminView={false}
        summary={summary}
        monthlyDueDay={monthlyDueDay}
        currentYear={today.year}
        currentMonth={today.month}
        currentMonthContributions={currentContributions}
        recentTransactions={recentTransactions}
        ownContributions={ownContributions}
        ownDeposits={ownDeposits}
      />
    </div>
  );
}
