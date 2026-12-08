import * as React from "react";

export type BadgeTone = "success" | "warning" | "danger" | "neutral" | "info";

const TONE_CLASSES: Record<BadgeTone, string> = {
  success:
    "bg-[#F2F1F9] text-[#332A92] border-[#332A92]/15 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70",
  warning:
    "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
  danger:
    "bg-[#FFF0F3] text-[#FF4267] border-[#FF4267]/20 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
  info: "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70",
  neutral:
    "bg-[#F2F1F9] text-slate-700 border-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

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
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
