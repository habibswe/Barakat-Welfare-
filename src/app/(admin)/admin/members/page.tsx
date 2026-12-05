import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { getDhakaToday, getMonthStartIsoDate } from "@/lib/finance/dates";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  MembersManager,
  type MemberListItem,
} from "@/components/features/members/members-manager";
import type { MemberRole, MemberStatus } from "@/types/domain";

export const metadata: Metadata = {
  title: "Manage Members",
};

export default async function AdminMembersPage() {
  const ctx = await requireAdminContext();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("group_members")
    .select(
      `
      id,
      user_id,
      role,
      status,
      joined_month,
      invited_at,
      profiles!group_members_user_id_fkey!inner (
        full_name,
        email,
        username,
        phone
      )
    `
    )
    .eq("group_id", ctx.groupId)
    .order("invited_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to load members: ${error.message}`);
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
        role: row.role as MemberRole,
        status: row.status as MemberStatus,
        joinedMonth: row.joined_month,
        invitedAt: row.invited_at,
      };
    })
    .sort((a, b) => rolePriority[a.role] - rolePriority[b.role]);

  const today = getDhakaToday();
  const defaultJoinedMonth = getMonthStartIsoDate(today.year, today.month);
  const isSuperAdmin = ctx.role === "SUPER_ADMIN";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {isSuperAdmin ? "Member Management" : "Member Directory"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isSuperAdmin
            ? "Create accounts with username & password, send email invitations, and manage roles or active status."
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
