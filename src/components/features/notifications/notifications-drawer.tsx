"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, CheckCircle2, Clock, XCircle } from "lucide-react";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/notifications";
import { usePreferences } from "@/components/providers/preferences-provider";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDhakaDateTime } from "@/lib/finance/dates";
import type { NotificationItem } from "@/lib/queries/notifications";

export function NotificationsDrawer({
  open,
  onClose,
  items,
  onOptimisticRead,
  onOptimisticReadAll,
}: {
  open: boolean;
  onClose: () => void;
  items: NotificationItem[];
  onOptimisticRead: (id: string) => void;
  onOptimisticReadAll: () => void;
}) {
  const router = useRouter();
  const { lang } = usePreferences();
  const isBn = lang === "bn";
  const [markingAll, setMarkingAll] = React.useState(false);

  const hasUnread = items.some((n) => !n.isRead);

  async function handleMarkAllRead() {
    if (!hasUnread || markingAll) return;
    setMarkingAll(true);
    onOptimisticReadAll();
    try {
      await markAllNotificationsReadAction();
      router.refresh();
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleSelect(item: NotificationItem) {
    if (!item.isRead) {
      onOptimisticRead(item.id);
      void markNotificationReadAction(item.id);
    }
    onClose();
    if (item.link) {
      router.push(item.link);
    }
  }

  function renderIcon(type: NotificationItem["type"]) {
    switch (type) {
      case "DEPOSIT_APPROVED":
        return (
          <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        );
      case "DEPOSIT_REJECTED":
        return (
          <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
            <XCircle className="h-4 w-4" />
          </div>
        );
      case "DEPOSIT_SUBMITTED":
        return (
          <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
            <Clock className="h-4 w-4" />
          </div>
        );
      default:
        return (
          <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[#2E2A85] dark:bg-[#4F46E5]/20 dark:text-[#A5B4FC]">
            <Bell className="h-4 w-4" />
          </div>
        );
    }
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isBn ? "নোটিফিকেশন" : "Notifications"}
      headerAction={
        hasUnread ? (
          <button
            type="button"
            disabled={markingAll}
            onClick={handleMarkAllRead}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#EEEDFB] px-3 text-xs font-semibold text-[#2E2A85] ring-1 ring-[#2E2A85]/10 transition hover:bg-[#E3E1F8] disabled:opacity-50 dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE] dark:ring-[#4F46E5]/30"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>{isBn ? "সব পঠিত করুন" : "Mark all read"}</span>
          </button>
        ) : null
      }
    >
      {items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-4 w-4" />}
          title={isBn ? "কোনো নোটিফিকেশন নেই" : "No notifications yet"}
          description={
            isBn
              ? "জমা প্রদান, অনুমোদন বা বাতিলের আপডেট এখানে দেখা যাবে।"
              : "Updates on deposit submissions, approvals, and rejections will appear here."
          }
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const title = isBn ? item.titleBn : item.titleEn;
            const body = isBn ? item.bodyBn : item.bodyEn;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item)}
                className={`flex w-full items-start gap-3 rounded-2xl p-3.5 text-left transition active:scale-[0.99] ${
                  item.isRead
                    ? "bg-slate-100/90 hover:bg-slate-100 dark:bg-[#1B2130]/75 dark:hover:bg-[#1B2130]"
                    : "bg-[#F1F0FB] ring-1 ring-[#2E2A85]/10 hover:bg-[#EAE8FA] dark:bg-[#4F46E5]/12 dark:ring-[#4F46E5]/30 dark:hover:bg-[#4F46E5]/20"
                }`}
              >
                {renderIcon(item.type)}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-bold leading-snug text-slate-900 dark:text-white">
                      {title}
                    </p>
                    {!item.isRead ? (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-slate-700 dark:text-slate-300">
                    {body}
                  </p>
                  <p className="mt-1 text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400">
                    {formatDhakaDateTime(item.createdAt, lang)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </BottomSheet>
  );
}
