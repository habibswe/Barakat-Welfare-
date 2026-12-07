import type { Metadata } from "next";
import { requireMemberContext } from "@/lib/auth/guards";
import { parseBdtToPoisha } from "@/lib/finance/money";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ConstitutionView,
  type CommitteeRosterItem,
} from "@/components/features/constitution/constitution-view";
import type { CommitteeRole } from "@/types/domain";

export const metadata: Metadata = {
  title: "Society Constitution & Policies",
};

const COMMITTEE_ORDER: Record<CommitteeRole, number> = {
  PRESIDENT: 0,
  VICE_PRESIDENT: 1,
  GENERAL_SECRETARY: 2,
  JOINT_SECRETARY: 3,
  TREASURER: 4,
  AUDIT_SECRETARY: 5,
  RELIGIOUS_SECRETARY: 6,
  MEMBER: 99,
};

export default async function ConstitutionPage() {
  const ctx = await requireMemberContext();
  const supabase = await createSupabaseServerClient();

  const [{ data: group }, { data: committeeRows }] = await Promise.all([
    supabase
      .from("groups")
      .select("name, monthly_contribution_amount, monthly_due_day")
      .eq("id", ctx.groupId)
      .single(),
    supabase
      .from("group_members")
      .select(
        `
        id,
        committee_role,
        profiles!group_members_user_id_fkey!inner (
          full_name,
          email
        )
      `
      )
      .eq("group_id", ctx.groupId)
      .eq("status", "ACTIVE")
      .neq("committee_role", "MEMBER"),
  ]);

  const committeeMembers: CommitteeRosterItem[] = (committeeRows ?? [])
    .map((row) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      return {
        id: row.id,
        fullName: profile?.full_name || profile?.email || "Committee Member",
        committeeRole: (row.committee_role as CommitteeRole) ?? "MEMBER",
      };
    })
    .sort((a, b) => COMMITTEE_ORDER[a.committeeRole] - COMMITTEE_ORDER[b.committeeRole]);

  const monthlyExpectedPoisha = parseBdtToPoisha(
    group?.monthly_contribution_amount ?? "5000.00"
  );

  return (
    <ConstitutionView
      groupName={group?.name ?? ctx.groupName}
      monthlyExpectedPoisha={monthlyExpectedPoisha}
      monthlyDueDay={group?.monthly_due_day ?? 20}
      committeeMembers={committeeMembers}
    />
  );
}
