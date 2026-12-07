import type { Metadata } from "next";
import { requireMemberContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import { getServerLocale } from "@/lib/i18n/server";
import {
  ensureCurrentMonthContributions,
  getContributionsForGroup,
  getMemberOwnDeposits,
} from "@/lib/queries/financial";
import { ContributionsView } from "@/components/features/contributions/contributions-view";

export const metadata: Metadata = {
  title: "Contributions",
};

export default async function ContributionsPage() {
  const [ctx, lang] = await Promise.all([
    requireMemberContext(),
    getServerLocale(),
  ]);
  const isBn = lang === "bn";
  await ensureCurrentMonthContributions(ctx.groupId);

  const [contributions, ownDeposits] = await Promise.all([
    getContributionsForGroup(ctx.groupId),
    getMemberOwnDeposits(ctx.groupId, ctx.memberId),
  ]);

  const unallocatedDeposits = ownDeposits.filter(
    (d) => d.status === "APPROVED" && d.unallocatedPoisha > 0
  );
  const today = getDhakaToday();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isBn ? "মাসিক চাঁদা ও বকেয়া" : "Monthly Contributions"}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isBn
            ? "অনুমোদিত ডিপোজিট এবং মাস-শেষের সময়সীমা (Asia/Dhaka) অনুযায়ী স্বয়ংক্রিয় হিসাব।"
            : "Group contribution tracking based strictly on approved deposits and last-calendar-day deadlines (Asia/Dhaka)."}
        </p>
      </div>

      <ContributionsView
        contributions={contributions}
        unallocatedDeposits={unallocatedDeposits}
        currentMemberId={ctx.memberId}
        defaultYear={today.year}
        defaultMonth={today.month}
      />
    </div>
  );
}
