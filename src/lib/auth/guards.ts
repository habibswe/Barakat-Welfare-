import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminRole, type CommitteeRole, type MemberRole, type MemberStatus } from "@/types/domain";

export interface AuthContext {
  userId: string;
  email: string;
  username: string | null;
  fullName: string;
  phone: string | null;
  groupId: string;
  groupName: string;
  memberId: string;
  role: MemberRole;
  committeeRole: CommitteeRole;
  status: MemberStatus;
}

/**
 * Resolves the authenticated user and their Barakat Welfare Society membership.
 * Automatically activates an INVITED membership on first authenticated load.
 */
export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: membershipRow, error: membershipError } = await supabase
    .from("group_members")
    .select(
      `
      id,
      group_id,
      role,
      committee_role,
      status,
      groups!inner (
        id,
        name,
        slug
      ),
      profiles!group_members_user_id_fkey!inner (
        id,
        email,
        username,
        full_name,
        phone
      )
    `
    )
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    console.error("[auth] Failed to resolve group membership:", membershipError.message);
    return null;
  }

  if (!membershipRow) {
    return null;
  }

  let effectiveStatus = membershipRow.status as MemberStatus;
  if (effectiveStatus === "INVITED") {
    const { error: activateErr } = await supabase.rpc("activate_my_membership");
    if (!activateErr) {
      effectiveStatus = "ACTIVE";
    }
  }

  const groupData = Array.isArray(membershipRow.groups)
    ? membershipRow.groups[0]
    : membershipRow.groups;
  const profileData = Array.isArray(membershipRow.profiles)
    ? membershipRow.profiles[0]
    : membershipRow.profiles;

  if (!groupData || !profileData) {
    return null;
  }

  return {
    userId: user.id,
    email: profileData.email,
    username: profileData.username ?? null,
    fullName: profileData.full_name || profileData.username || profileData.email,
    phone: profileData.phone,
    groupId: groupData.id,
    groupName: groupData.name,
    memberId: membershipRow.id,
    role: membershipRow.role as MemberRole,
    committeeRole: (membershipRow.committee_role as CommitteeRole | null) ?? "MEMBER",
    status: effectiveStatus,
  };
}

export async function requireMemberContext(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login?error=membership_required");
  }
  if (ctx.status === "INACTIVE") {
    redirect("/login?error=account_inactive");
  }
  return ctx;
}

export async function requireAdminContext(): Promise<AuthContext> {
  const ctx = await requireMemberContext();
  if (!isAdminRole(ctx.role)) {
    redirect("/dashboard");
  }
  return ctx;
}

export async function requireSuperAdminContext(): Promise<AuthContext> {
  const ctx = await requireMemberContext();
  if (ctx.role !== "SUPER_ADMIN") {
    redirect(ctx.role === "ADMIN" ? "/admin/dashboard" : "/dashboard");
  }
  return ctx;
}

export async function requireMemberApiContext(): Promise<
  { ctx: AuthContext; errorResponse: null } | { ctx: null; errorResponse: NextResponse }
> {
  const ctx = await getAuthContext();
  if (!ctx) {
    return {
      ctx: null,
      errorResponse: NextResponse.json(
        { error: "Authentication and active membership required" },
        { status: 401 }
      ),
    };
  }
  if (ctx.status !== "ACTIVE") {
    return {
      ctx: null,
      errorResponse: NextResponse.json(
        { error: "Your membership is inactive" },
        { status: 403 }
      ),
    };
  }
  return { ctx, errorResponse: null };
}

export async function requireAdminApiContext(): Promise<
  { ctx: AuthContext; errorResponse: null } | { ctx: null; errorResponse: NextResponse }
> {
  const result = await requireMemberApiContext();
  if (result.errorResponse) {
    return result;
  }
  if (!isAdminRole(result.ctx.role)) {
    return {
      ctx: null,
      errorResponse: NextResponse.json(
        { error: "Administrator privileges required" },
        { status: 403 }
      ),
    };
  }
  return result;
}

export async function requireSuperAdminApiContext(): Promise<
  { ctx: AuthContext; errorResponse: null } | { ctx: null; errorResponse: NextResponse }
> {
  const result = await requireMemberApiContext();
  if (result.errorResponse) {
    return result;
  }
  if (result.ctx.role !== "SUPER_ADMIN") {
    return {
      ctx: null,
      errorResponse: NextResponse.json(
        { error: "Super Administrator privileges required" },
        { status: 403 }
      ),
    };
  }
  return result;
}
