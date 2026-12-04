"use server";

import { revalidatePath } from "next/cache";
import { requireAdminContext, requireMemberContext } from "@/lib/auth/guards";
import { getAppOrigin } from "@/lib/env";
import { parseBdtToPoisha, poishaToDecimalString } from "@/lib/finance/money";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  inviteMemberSchema,
  updateGroupSettingsSchema,
  updateMemberStatusSchema,
  updateProfileSchema,
} from "@/lib/validation/member";

export interface ActionResult {
  ok: boolean;
  message: string;
}

export async function updateProfileAction(input: {
  fullName: string;
  phone?: string;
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
  const ctx = await requireAdminContext();
  const parsed = inviteMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid invitation details",
    };
  }

  const supabase = await createSupabaseServerClient();
  const adminClient = createSupabaseAdminClient();

  // Check if user already has a profile in this group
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

export async function updateMemberStatusAction(input: {
  memberId: string;
  newStatus: "ACTIVE" | "INACTIVE";
}): Promise<ActionResult> {
  await requireAdminContext();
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

export async function updateGroupSettingsAction(input: {
  name: string;
  monthlyContributionAmount: string;
}): Promise<ActionResult> {
  const ctx = await requireAdminContext();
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
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/settings");
  revalidatePath("/admin/dashboard");
  revalidatePath("/dashboard");
  return { ok: true, message: "Society settings saved." };
}
