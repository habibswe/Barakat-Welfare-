import * as React from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-8 text-center dark:border-[#2A3344] dark:bg-[#0F131C]/60">
      {icon ? (
        <div className="mb-2.5 grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-500 dark:bg-[#1B2130] dark:text-slate-400">
          {icon}
        </div>
      ) : null}
      <p className="text-[14px] font-bold text-slate-900 dark:text-white">{title}</p>
      <p className="mt-1 max-w-sm text-[12.5px] leading-snug text-slate-500 dark:text-slate-400">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
