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

  const { data } = await supabase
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
        phone
      )
    `
    )
    .eq("group_id", ctx.groupId)
    .order("role", { ascending: true })
    .order("invited_at", { ascending: true });

  const members: MemberListItem[] = (data ?? []).map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id,
      userId: row.user_id,
      fullName: profile?.full_name || profile?.email || "Unnamed Member",
      email: profile?.email || "",
      phone: profile?.phone ?? null,
      role: row.role as MemberRole,
      status: row.status as MemberStatus,
      joinedMonth: row.joined_month,
      invitedAt: row.invited_at,
    };
  });

  const today = getDhakaToday();
  const defaultJoinedMonth = getMonthStartIsoDate(today.year, today.month);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Member Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Invite new members and manage active or inactive society memberships.
        </p>
      </div>

      <MembersManager
        members={members}
        currentUserId={ctx.userId}
        defaultJoinedMonth={defaultJoinedMonth}
      />
    </div>
  );
}
