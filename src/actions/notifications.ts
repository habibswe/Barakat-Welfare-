"use server";

import { revalidatePath } from "next/cache";
import { requireMemberContext } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function markNotificationReadAction(
  notificationId: string
): Promise<{ ok: boolean }> {
  const ctx = await requireMemberContext();
  if (!notificationId) return { ok: false };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("notifications")
    .update({
      is_read: true,
      read_at: new Date().toISOString(),
    })
    .eq("id", notificationId)
    .eq("user_id", ctx.userId);

  if (error) {
    return { ok: false };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllNotificationsReadAction(): Promise<{ ok: boolean }> {
  const ctx = await requireMemberContext();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("notifications")
    .update({
      is_read: true,
      read_at: new Date().toISOString(),
    })
    .eq("user_id", ctx.userId)
    .eq("group_id", ctx.groupId)
    .eq("is_read", false);

  if (error) {
    return { ok: false };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
