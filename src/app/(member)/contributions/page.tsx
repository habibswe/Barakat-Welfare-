import type { Metadata } from "next";
import { requireMemberContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import { getServerLocale } from "@/lib/i18n/server";
import {
  ensureCurrentMonthContributions,
  getContributionsForGroup,
  getMemberOwnDeposits,
} from "@/lib/queries/financial";
import { createSupabaseServerClient } from "@/lib/supabase/server";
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
  const supabase = await createSupabaseServerClient();

  const [contributions, ownDeposits, membersRes, approvedDepositsRes] =
    await Promise.all([
      getContributionsForGroup(ctx.groupId),
      getMemberOwnDeposits(ctx.groupId, ctx.memberId),
      supabase
        .from("group_members")
        .select(
          `
          id,
          profiles!group_members_user_id_fkey (
            username,
            phone
          )
        `
        )
        .eq("group_id", ctx.groupId),
      supabase
        .from("deposits")
        .select("member_id, deposit_date")
        .eq("group_id", ctx.groupId)
        .eq("status", "APPROVED")
        .order("deposit_date", { ascending: false }),
    ]);

  const memberMeta: Record<
    string,
    { username: string | null; phone: string | null; lastDepositDate: string | null }
  > = {};

  for (const row of membersRes.data ?? []) {
    const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    memberMeta[row.id] = {
      username: prof?.username ?? null,
      phone: prof?.phone ?? null,
      lastDepositDate: null,
    };
  }

  for (const dep of approvedDepositsRes.data ?? []) {
    const entry = memberMeta[dep.member_id];
    if (entry && !entry.lastDepositDate) {
      entry.lastDepositDate = dep.deposit_date;
    }
  }

  const unallocatedDeposits = ownDeposits.filter(
    (d) => d.status === "APPROVED" && d.unallocatedPoisha > 0
  );
  const today = getDhakaToday();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-bold leading-tight text-slate-900 dark:text-white">
          {isBn ? "মাসিক চাঁদা ও বকেয়া" : "Monthly dues & arrears"}
        </h1>
        <p className="mt-1 text-[13px] leading-snug text-slate-500 dark:text-slate-400">
          {isBn
            ? "অনুমোদিত ডিপোজিট এবং মাস-শেষের সময়সীমা (Asia/Dhaka) অনুযায়ী স্বয়ংক্রিয় হিসাব।"
            : "Calculated from approved deposits and month-end deadlines (Asia/Dhaka)."}
        </p>
      </div>

      <ContributionsView
        contributions={contributions}
        unallocatedDeposits={unallocatedDeposits}
        memberMeta={memberMeta}
        currentMemberId={ctx.memberId}
        defaultYear={today.year}
        defaultMonth={today.month}
      />
    </div>
  );
}
