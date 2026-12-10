"use client";

import * as React from "react";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
}

export function SegmentedControl<T extends string = string>({
  value,
  onChange,
  options,
  fullWidth = false,
  className = "",
}: {
  value: T;
  onChange: (nextValue: T) => void;
  options: SegmentedOption<T>[];
  fullWidth?: boolean;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`flex rounded-full bg-slate-100 p-1 dark:border dark:border-[#1F2937] dark:bg-[#0F131C] ${
        fullWidth ? "w-full" : "w-max"
      } ${className}`}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={`h-8 whitespace-nowrap rounded-full px-3.5 text-[12.5px] font-semibold transition-all ${
              fullWidth ? "flex-1" : ""
            } ${
              isActive
                ? "bg-[#2E2A85] text-white shadow-sm dark:bg-[#4F46E5] dark:shadow-[0_0_18px_-4px_rgba(79,70,229,0.8)]"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
