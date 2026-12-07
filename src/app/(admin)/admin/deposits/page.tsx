import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import { parseBdtToPoisha, poishaToDecimalString } from "@/lib/finance/money";
import { getServerLocale } from "@/lib/i18n/server";
import { getAdminDepositsQueue } from "@/lib/queries/financial";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  AdminDepositsQueue,
  type ActiveMemberOption,
} from "@/components/features/deposits/admin-deposits-queue";

export const metadata: Metadata = {
  title: "Deposit Approvals",
};

export default async function AdminDepositsPage() {
  const [ctx, lang] = await Promise.all([
    requireAdminContext(),
    getServerLocale(),
  ]);
  const isBn = lang === "bn";
  const isSuperAdmin = ctx.role === "SUPER_ADMIN";
  const today = getDhakaToday();

  const supabase = await createSupabaseServerClient();

  const [deposits, membersResult, groupResult] = await Promise.all([
    getAdminDepositsQueue(ctx.groupId),
    isSuperAdmin
      ? supabase
          .from("group_members")
          .select(
            `
            id,
            user_id,
            profiles!group_members_user_id_fkey!inner (
              full_name,
              username,
              email
            )
          `
          )
          .eq("group_id", ctx.groupId)
          .eq("status", "ACTIVE")
          .order("invited_at", { ascending: true })
      : Promise.resolve({ data: null }),
    isSuperAdmin
      ? supabase
          .from("groups")
          .select("monthly_contribution_amount")
          .eq("id", ctx.groupId)
          .single()
      : Promise.resolve({ data: null }),
  ]);

  const activeMembers: ActiveMemberOption[] = (membersResult.data ?? []).map(
    (row) => {
      const profile = Array.isArray(row.profiles)
        ? row.profiles[0]
        : row.profiles;
      return {
        id: row.id,
        userId: row.user_id,
        fullName:
          profile?.full_name || profile?.username || profile?.email || "Member",
        username: profile?.username ?? null,
      };
    }
  );

  const monthlyExpectedBdt = poishaToDecimalString(
    parseBdtToPoisha(groupResult.data?.monthly_contribution_amount ?? "5000.00")
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isBn ? "ডিপোজিট অনুমোদন" : "Deposit Approvals"}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isBn
            ? "সদস্যদের জমা যাচাই করে অনুমোদন অথবা বাতিল করুন।"
            : "Inspect deposit records and verify member contributions."}
        </p>
      </div>

      <AdminDepositsQueue
        deposits={deposits}
        currentUserId={ctx.userId}
        isSuperAdmin={isSuperAdmin}
        activeMembers={activeMembers}
        defaultDate={today.isoDate}
        monthlyExpectedBdt={monthlyExpectedBdt}
      />
    </div>
  );
}
