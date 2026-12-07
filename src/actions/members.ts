"use server";

import { revalidatePath } from "next/cache";
import { requireMemberContext, requireSuperAdminContext } from "@/lib/auth/guards";
import { getAppOrigin } from "@/lib/env";
import { parseBdtToPoisha, poishaToDecimalString } from "@/lib/finance/money";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  adminResetPasswordSchema,
  createDirectMemberSchema,
  inviteMemberSchema,
  updateCommitteeRoleSchema,
  updateGroupSettingsSchema,
  updateMemberDetailsSchema,
  updateMemberRoleSchema,
  updateMemberStatusSchema,
  updateProfileSchema,
} from "@/lib/validation/member";
import type { CommitteeRole } from "@/types/domain";

export interface ActionResult {
  ok: boolean;
  message: string;
}

export async function updateProfileAction(input: {
  fullName: string;
  phone?: string;
  address?: string;
}): Promise<ActionResult> {
  const ctx = await requireMemberContext();
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid profile input",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
      address: parsed.data.address || null,
    })
    .eq("id", ctx.userId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { ok: true, message: "Profile updated successfully." };
}

export async function inviteMemberAction(input: {
  email: string;
  fullName: string;
  phone?: string;
  role: "MEMBER" | "ADMIN";
  joinedMonth: string;
}): Promise<ActionResult> {
  const ctx = await requireSuperAdminContext();
  const parsed = inviteMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid invitation details",
    };
  }

  const supabase = await createSupabaseServerClient();
  const adminClient = createSupabaseAdminClient();

  const { data: existingProfile } = await adminClient
    .from("profiles")
    .select("id")
    .ilike("email", parsed.data.email)
    .maybeSingle();

  let targetUserId = existingProfile?.id ?? null;

  if (!targetUserId) {
    const { data: inviteData, error: inviteError } =
      await adminClient.auth.admin.inviteUserByEmail(parsed.data.email, {
        data: {
          full_name: parsed.data.fullName,
          phone: parsed.data.phone || null,
        },
        redirectTo: `${getAppOrigin()}/auth/callback?next=/reset-password`,
      });

    if (inviteError || !inviteData.user) {
      return {
        ok: false,
        message: inviteError?.message ?? "Failed to send invitation email",
      };
    }

    targetUserId = inviteData.user.id;
  }

  const { data: existingMembership } = await adminClient
    .from("group_members")
    .select("id")
    .eq("group_id", ctx.groupId)
    .eq("user_id", targetUserId)
    .maybeSingle();

  if (existingMembership) {
    return {
      ok: false,
      message: "This user is already registered in Barakat Welfare Society.",
    };
  }

  const { data: insertedMember, error: memberInsertError } = await adminClient
    .from("group_members")
    .insert({
      group_id: ctx.groupId,
      user_id: targetUserId,
      role: parsed.data.role,
      status: "INVITED",
      joined_month: parsed.data.joinedMonth,
      invited_by: ctx.userId,
    })
    .select("id")
    .single();

  if (memberInsertError || !insertedMember) {
    return {
      ok: false,
      message: memberInsertError?.message ?? "Failed to create membership record",
    };
  }

  await supabase.rpc("log_admin_audit_event", {
    p_group_id: ctx.groupId,
    p_action: "MEMBER_INVITED",
    p_entity_type: "group_members",
    p_entity_id: insertedMember.id,
    p_metadata: {
      role: parsed.data.role,
      joined_month: parsed.data.joinedMonth,
    },
  });

  revalidatePath("/admin/members");
  revalidatePath("/admin/dashboard");
  return {
    ok: true,
    message: `Invitation sent to ${parsed.data.email}.`,
  };
}

export async function createDirectMemberAction(input: {
  username: string;
  password: string;
  email?: string;
  fullName: string;
  phone?: string;
  role: "MEMBER" | "ADMIN";
  joinedMonth: string;
}): Promise<ActionResult> {
  const ctx = await requireSuperAdminContext();
  const parsed = createDirectMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid account details",
    };
  }

  const supabase = await createSupabaseServerClient();
  const adminClient = createSupabaseAdminClient();

  const { data: existingUsername } = await adminClient
    .from("profiles")
    .select("id")
    .ilike("username", parsed.data.username)
    .maybeSingle();

  if (existingUsername) {
    return {
      ok: false,
      message: `Username "${parsed.data.username}" is already taken.`,
    };
  }

  const effectiveEmail =
    parsed.data.email && parsed.data.email.length > 0
      ? parsed.data.email
      : `${parsed.data.username}@member.barakat.local`;

  const { data: existingEmailProfile } = await adminClient
    .from("profiles")
    .select("id")
    .ilike("email", effectiveEmail)
    .maybeSingle();

  if (existingEmailProfile) {
    return {
      ok: false,
      message: `Email "${effectiveEmail}" is already registered.`,
    };
  }

  const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
    email: effectiveEmail,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
      username: parsed.data.username,
    },
  });

  if (createErr || !created.user) {
    return {
      ok: false,
      message: createErr?.message ?? "Failed to create member account",
    };
  }

  const { data: insertedMember, error: memberInsertError } = await adminClient
    .from("group_members")
    .insert({
      group_id: ctx.groupId,
      user_id: created.user.id,
      role: parsed.data.role,
      status: "ACTIVE",
      joined_month: parsed.data.joinedMonth,
      invited_by: ctx.userId,
      activated_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (memberInsertError || !insertedMember) {
    await adminClient.auth.admin.deleteUser(created.user.id).catch(() => undefined);
    return {
      ok: false,
      message: memberInsertError?.message ?? "Failed to activate member in society",
    };
  }

  await supabase.rpc("log_admin_audit_event", {
    p_group_id: ctx.groupId,
    p_action: "MEMBER_CREATED_DIRECT",
    p_entity_type: "group_members",
    p_entity_id: insertedMember.id,
    p_metadata: {
      username: parsed.data.username,
      role: parsed.data.role,
      joined_month: parsed.data.joinedMonth,
      has_real_email: Boolean(parsed.data.email && parsed.data.email.length > 0),
    },
  });

  revalidatePath("/admin/members");
  revalidatePath("/admin/dashboard");
  revalidatePath("/dashboard");
  return {
    ok: true,
    message: `Account created and activated for @${parsed.data.username}. They can sign in immediately.`,
  };
}

export async function resendInviteAction(memberId: string): Promise<ActionResult> {
  const ctx = await requireSuperAdminContext();
  if (!memberId) {
    return { ok: false, message: "Invalid member ID" };
  }

  const supabase = await createSupabaseServerClient();
  const adminClient = createSupabaseAdminClient();

  const { data: target } = await adminClient
    .from("group_members")
    .select(
      `
      id,
      status,
      profiles!group_members_user_id_fkey!inner (
        email,
        full_name,
        phone
      )
    `
    )
    .eq("id", memberId)
    .eq("group_id", ctx.groupId)
    .maybeSingle();

  if (!target) {
    return { ok: false, message: "Member not found." };
  }
  if (target.status !== "INVITED") {
    return { ok: false, message: "Only INVITED members can receive an invite resend." };
  }

  const profile = Array.isArray(target.profiles) ? target.profiles[0] : target.profiles;
  const email = profile?.email;
  if (!email || email.endsWith("@member.barakat.local")) {
    return {
      ok: false,
      message: "This account has no real email address. Use Reset Password instead.",
    };
  }

  const { error: inviteErr } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: {
      full_name: profile.full_name,
      phone: profile.phone,
    },
    redirectTo: `${getAppOrigin()}/auth/callback?next=/reset-password`,
  });

  if (inviteErr) {
    const { error: recoveryErr } = await adminClient.auth.resetPasswordForEmail(email, {
      redirectTo: `${getAppOrigin()}/auth/callback?next=/reset-password`,
    });
    if (recoveryErr) {
      return { ok: false, message: inviteErr.message };
    }
  }

  await supabase.rpc("log_admin_audit_event", {
    p_group_id: ctx.groupId,
    p_action: "MEMBER_INVITE_RESENT",
    p_entity_type: "group_members",
    p_entity_id: target.id,
    p_metadata: { email },
  });

  return { ok: true, message: `Invitation link sent again to ${email}.` };
}

export async function updateMemberStatusAction(input: {
  memberId: string;
  newStatus: "ACTIVE" | "INACTIVE";
}): Promise<ActionResult> {
  await requireSuperAdminContext();
  const parsed = updateMemberStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid status change request",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("update_member_status", {
    p_member_id: parsed.data.memberId,
    p_new_status: parsed.data.newStatus,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/members");
  revalidatePath("/admin/dashboard");
  revalidatePath("/contributions");
  return {
    ok: true,
    message: `Member status updated to ${parsed.data.newStatus}.`,
  };
}

export async function updateMemberRoleAction(input: {
  memberId: string;
  newRole: "ADMIN" | "MEMBER";
}): Promise<ActionResult> {
  await requireSuperAdminContext();
  const parsed = updateMemberRoleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid role update request",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("update_member_role", {
    p_member_id: parsed.data.memberId,
    p_new_role: parsed.data.newRole,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/members");
  revalidatePath("/admin/dashboard");
  return {
    ok: true,
    message: `Role updated to ${parsed.data.newRole === "ADMIN" ? "Administration" : "Member"}.`,
  };
}

export async function resetMemberPasswordAction(input: {
  memberId: string;
  newPassword: string;
}): Promise<ActionResult> {
  const ctx = await requireSuperAdminContext();
  const parsed = adminResetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid password reset input",
    };
  }

  const supabase = await createSupabaseServerClient();
  const adminClient = createSupabaseAdminClient();

  const { data: target } = await adminClient
    .from("group_members")
    .select("id, user_id, role")
    .eq("id", parsed.data.memberId)
    .eq("group_id", ctx.groupId)
    .maybeSingle();

  if (!target) {
    return { ok: false, message: "Member not found." };
  }

  const { error: resetErr } = await adminClient.auth.admin.updateUserById(
    target.user_id,
    { password: parsed.data.newPassword }
  );

  if (resetErr) {
    return { ok: false, message: resetErr.message };
  }

  await supabase.rpc("log_admin_audit_event", {
    p_group_id: ctx.groupId,
    p_action: "MEMBER_PASSWORD_RESET",
    p_entity_type: "group_members",
    p_entity_id: target.id,
    p_metadata: { target_role: target.role },
  });

  return {
    ok: true,
    message: "Member password updated. Share the new password with them securely.",
  };
}

export async function updateMemberDetailsAction(input: {
  memberId: string;
  fullName: string;
  username?: string;
  email?: string;
  phone?: string;
  address?: string;
}): Promise<ActionResult> {
  const ctx = await requireSuperAdminContext();
  const parsed = updateMemberDetailsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid member details",
    };
  }

  const supabase = await createSupabaseServerClient();
  const adminClient = createSupabaseAdminClient();

  const { data: target } = await adminClient
    .from("group_members")
    .select("id, user_id")
    .eq("id", parsed.data.memberId)
    .eq("group_id", ctx.groupId)
    .maybeSingle();

  if (!target) {
    return { ok: false, message: "Member not found." };
  }

  const cleanUsername =
    parsed.data.username && parsed.data.username.length > 0
      ? parsed.data.username
      : null;

  if (cleanUsername) {
    const { data: existingUsername } = await adminClient
      .from("profiles")
      .select("id")
      .ilike("username", cleanUsername)
      .neq("id", target.user_id)
      .maybeSingle();

    if (existingUsername) {
      return {
        ok: false,
        message: `Username "${cleanUsername}" is already taken.`,
      };
    }
  }

  const effectiveEmail =
    parsed.data.email && parsed.data.email.length > 0
      ? parsed.data.email
      : cleanUsername
      ? `${cleanUsername}@member.barakat.local`
      : "";

  if (!effectiveEmail) {
    return {
      ok: false,
      message: "Email is required when no username is set.",
    };
  }

  const { data: existingEmailProfile } = await adminClient
    .from("profiles")
    .select("id")
    .ilike("email", effectiveEmail)
    .neq("id", target.user_id)
    .maybeSingle();

  if (existingEmailProfile) {
    return {
      ok: false,
      message: `Email "${effectiveEmail}" is already registered to another user.`,
    };
  }

  const cleanPhone =
    parsed.data.phone && parsed.data.phone.length > 0 ? parsed.data.phone : null;
  const cleanAddress =
    parsed.data.address && parsed.data.address.length > 0
      ? parsed.data.address
      : null;

  const { error: authUpdateErr } = await adminClient.auth.admin.updateUserById(
    target.user_id,
    {
      email: effectiveEmail,
      email_confirm: true,
      user_metadata: {
        full_name: parsed.data.fullName,
        phone: cleanPhone,
        username: cleanUsername,
      },
    }
  );

  if (authUpdateErr) {
    return { ok: false, message: authUpdateErr.message };
  }

  const { error: profileUpdateErr } = await adminClient
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      username: cleanUsername,
      email: effectiveEmail,
      phone: cleanPhone,
      address: cleanAddress,
    })
    .eq("id", target.user_id);

  if (profileUpdateErr) {
    return { ok: false, message: profileUpdateErr.message };
  }

  await supabase.rpc("log_admin_audit_event", {
    p_group_id: ctx.groupId,
    p_action: "MEMBER_DETAILS_UPDATED",
    p_entity_type: "group_members",
    p_entity_id: target.id,
    p_metadata: {
      full_name: parsed.data.fullName,
      username: cleanUsername,
      has_real_email: !effectiveEmail.endsWith("@member.barakat.local"),
    },
  });

  revalidatePath("/admin/members");
  revalidatePath("/statement");
  revalidatePath("/constitution");
  revalidatePath("/contributions");
  revalidatePath("/dashboard");
  revalidatePath("/profile");

  return {
    ok: true,
    message: `Updated details for ${parsed.data.fullName}.`,
  };
}

export async function updateCommitteeRoleAction(input: {
  memberId: string;
  committeeRole: CommitteeRole;
}): Promise<ActionResult> {
  await requireSuperAdminContext();
  const parsed = updateCommitteeRoleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid committee position request",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("update_committee_role", {
    p_member_id: parsed.data.memberId,
    p_committee_role: parsed.data.committeeRole,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/members");
  revalidatePath("/constitution");
  return {
    ok: true,
    message: "Committee position updated.",
  };
}

export async function updateGroupSettingsAction(input: {
  name: string;
  monthlyContributionAmount: string;
  monthlyDueDay?: number;
}): Promise<ActionResult> {
  const ctx = await requireSuperAdminContext();
  const parsed = updateGroupSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid group settings",
    };
  }

  let poisha = 0;
  try {
    poisha = parseBdtToPoisha(parsed.data.monthlyContributionAmount);
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Invalid BDT amount",
    };
  }

  if (poisha <= 0) {
    return { ok: false, message: "Monthly contribution must be greater than ৳0" };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("update_group_settings", {
    p_group_id: ctx.groupId,
    p_name: parsed.data.name,
    p_monthly_contribution_amount: poishaToDecimalString(poisha),
    p_monthly_due_day: parsed.data.monthlyDueDay,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/settings");
  revalidatePath("/admin/dashboard");
  revalidatePath("/dashboard");
  revalidatePath("/constitution");
  return { ok: true, message: "Society settings saved." };
}
