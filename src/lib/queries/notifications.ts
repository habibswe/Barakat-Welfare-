import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { NotificationType } from "@/types/domain";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export async function getUserNotifications(
  userId: string,
  groupId: string,
  limit = 25
): Promise<{ items: NotificationItem[]; unreadCount: number }> {
  const supabase = await createSupabaseServerClient();

  const [listRes, unreadRes] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .eq("group_id", groupId)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("group_id", groupId)
      .eq("is_read", false),
  ]);

  if (listRes.error) {
    // Gracefully degrade if migration 0013 has not yet been applied on the remote DB
    return { items: [], unreadCount: 0 };
  }

  const items: NotificationItem[] = (listRes.data ?? []).map((row) => ({
    id: row.id,
    type: (row.type as NotificationType) || "SYSTEM",
    titleBn: row.title_bn,
    titleEn: row.title_en,
    bodyBn: row.body_bn,
    bodyEn: row.body_en,
    link: row.link,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  }));

  const unreadCount =
    unreadRes.error || unreadRes.count === null
      ? items.filter((n) => !n.isRead).length
      : unreadRes.count;

  return { items, unreadCount };
}
