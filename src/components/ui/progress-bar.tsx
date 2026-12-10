import * as React from "react";

export function ProgressBar({
  percent,
  className = "",
}: {
  percent: number;
  className?: string;
}) {
  const clamped = Math.max(percent > 0 ? 3 : 0, Math.min(100, percent));

  return (
    <div
      className={`h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#1F2937] ${className}`}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
