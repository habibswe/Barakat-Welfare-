import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { getDhakaToday, getMonthStartIsoDate } from "@/lib/finance/dates";
import { parseBdtToPoisha } from "@/lib/finance/money";
import { getServerLocale } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  MembersManager,
  type MemberListItem,
} from "@/components/features/members/members-manager";
import type { CommitteeRole, MemberRole, MemberStatus } from "@/types/domain";

export const metadata: Metadata = {
  title: "Manage Members",
};

export default async function AdminMembersPage() {
  const [ctx, lang] = await Promise.all([
    requireAdminContext(),
    getServerLocale(),
  ]);
  const isBn = lang === "bn";
  const supabase = await createSupabaseServerClient();

  const [
    { data, error },
    { data: overdueRows },
    { data: approvedDepositRows },
  ] = await Promise.all([
    supabase
      .from("group_members")
      .select(
        `
      id,
      user_id,
      role,
      committee_role,
      status,
      joined_month,
      invited_at,
      profiles!group_members_user_id_fkey!inner (
        full_name,
        email,
        username,
        phone,
        address
      )
    `
      )
      .eq("group_id", ctx.groupId)
      .order("invited_at", { ascending: true }),
    supabase
      .from("contribution_status_view")
      .select("member_id, derived_status")
      .eq("group_id", ctx.groupId)
      .eq("derived_status", "OVERDUE"),
    supabase
      .from("deposits")
      .select("member_id, amount")
      .eq("group_id", ctx.groupId)
      .eq("status", "APPROVED"),
  ]);

  if (error) {
    throw new Error(`Failed to load members: ${error.message}`);
  }

  const overdueCounts = new Map<string, number>();
  for (const row of overdueRows ?? []) {
    if (!row.member_id) continue;
    overdueCounts.set(row.member_id, (overdueCounts.get(row.member_id) ?? 0) + 1);
  }

  const principalTotals = new Map<string, number>();
  for (const row of approvedDepositRows ?? []) {
    if (!row.member_id) continue;
    principalTotals.set(
      row.member_id,
      (principalTotals.get(row.member_id) ?? 0) + parseBdtToPoisha(row.amount ?? 0)
    );
  }

  const rolePriority: Record<MemberRole, number> = {
    SUPER_ADMIN: 0,
    ADMIN: 1,
    MEMBER: 2,
  };

  const members: MemberListItem[] = (data ?? [])
    .map((row) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      return {
        id: row.id,
        userId: row.user_id,
        fullName:
          profile?.full_name || profile?.username || profile?.email || "Unnamed Member",
        email: profile?.email || "",
        username: profile?.username ?? null,
        phone: profile?.phone ?? null,
        address: profile?.address ?? null,
        role: row.role as MemberRole,
        committeeRole: ((row.committee_role as CommitteeRole | null) ?? "MEMBER"),
        status: row.status as MemberStatus,
        joinedMonth: row.joined_month,
        invitedAt: row.invited_at,
        overdueMonthsCount: overdueCounts.get(row.id) ?? 0,
        principalDepositedPoisha: principalTotals.get(row.id) ?? 0,
      };
    })
    .sort((a, b) => rolePriority[a.role] - rolePriority[b.role]);

  const today = getDhakaToday();
  const defaultJoinedMonth = getMonthStartIsoDate(today.year, today.month);
  const isSuperAdmin = ctx.role === "SUPER_ADMIN";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isSuperAdmin
            ? isBn
              ? "সদস্য ব্যবস্থাপনা"
              : "Member Management"
            : isBn
            ? "সদস্য তালিকা"
            : "Member Directory"}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isSuperAdmin
            ? isBn
              ? "ইউজারনেম ও পাসওয়ার্ড দিয়ে নতুন অ্যাকাউন্ট তৈরি করুন, ইমেইল আমন্ত্রণ পাঠান এবং তথ্য, রোল বা স্ট্যাটাস পরিচালনা করুন।"
              : "Create accounts with username & password, send email invitations, and manage details, roles, or active status."
            : isBn
            ? "সোসাইটির সদস্যদের তালিকা, কমিটির পদবী এবং বর্তমান অবস্থা দেখুন।"
            : "View society members and their current roles and statuses."}
        </p>
      </div>

      <MembersManager
        members={members}
        currentUserId={ctx.userId}
        isSuperAdmin={isSuperAdmin}
        defaultJoinedMonth={defaultJoinedMonth}
      />
    </div>
  );
}
