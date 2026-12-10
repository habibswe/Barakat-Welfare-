import * as React from "react";

export type BadgeTone =
  | "success"
  | "warning"
  | "info"
  | "overdue"
  | "danger"
  | "brand"
  | "neutral";

const TONE_CLASSES: Record<BadgeTone, string> = {
  success:
    "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30",
  warning:
    "bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30",
  info:
    "bg-sky-50 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/30",
  overdue:
    "bg-orange-50 text-orange-700 ring-1 ring-orange-200 dark:bg-orange-500/10 dark:text-orange-300 dark:ring-orange-500/30",
  danger:
    "bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30",
  brand:
    "bg-[#EEEDFB] text-[#2E2A85] ring-1 ring-[#2E2A85]/10 dark:bg-[#4F46E5]/15 dark:text-[#A5B4FC] dark:ring-[#4F46E5]/30",
  neutral:
    "bg-slate-100 text-slate-700 ring-1 ring-slate-200/80 dark:bg-[#1B2130] dark:text-slate-300 dark:ring-[#2A3344]",
};

export function statusToBadgeTone(status: string): BadgeTone {
  switch (status.toUpperCase()) {
    case "PAID":
    case "APPROVED":
    case "ACTIVE":
    case "POSTED":
      return "success";
    case "PENDING":
    case "INVITED":
      return "warning";
    case "PARTIAL":
      return "info";
    case "OVERDUE":
      return "overdue";
    case "REJECTED":
    case "REVERSED":
    case "DEACTIVATED":
    case "SUSPENDED":
      return "danger";
    default:
      return "neutral";
  }
}

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
