import * as React from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "soft"
  | "success"
  | "danger"
  | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
  isLoading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#2E2A85] text-white hover:bg-[#25217A] focus-visible:ring-[#2E2A85] disabled:bg-[#2E2A85]/45 dark:bg-[#4F46E5] dark:hover:bg-[#5B53F0] dark:shadow-[0_0_24px_-6px_rgba(79,70,229,0.7)] shadow-sm shadow-[#2E2A85]/20",
  soft:
    "bg-[#EEEDFB] text-[#2E2A85] ring-1 ring-[#2E2A85]/10 hover:bg-[#E3E1F8] focus-visible:ring-[#2E2A85] disabled:opacity-50 dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE] dark:ring-[#4F46E5]/30 dark:hover:bg-[#4F46E5]/25",
  secondary:
    "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 focus-visible:ring-slate-400 disabled:bg-slate-50 disabled:text-slate-400 dark:bg-[#0F131C] dark:text-slate-200 dark:border-[#1F2937] dark:hover:bg-[#1B2130] dark:disabled:bg-[#121722] dark:disabled:text-slate-500",
  success:
    "bg-emerald-500 text-white hover:bg-emerald-600 focus-visible:ring-emerald-500 disabled:bg-emerald-500/50 shadow-sm shadow-emerald-500/20",
  danger:
    "bg-rose-500 text-white hover:bg-rose-600 focus-visible:ring-rose-500 disabled:bg-rose-500/50 shadow-[0_10px_24px_-12px_rgba(244,63,94,0.8)] dark:bg-rose-600 dark:hover:bg-rose-500",
  ghost:
    "bg-transparent text-slate-700 hover:bg-[#F1F0FB] focus-visible:ring-[#2E2A85]/40 disabled:text-slate-400 dark:text-slate-300 dark:hover:bg-[#1B2130] dark:disabled:text-slate-600",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs font-semibold gap-1.5",
  md: "h-11 px-4.5 text-sm font-semibold gap-2",
  lg: "h-12 px-5 text-[15px] font-bold gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      className = "",
      variant = "primary",
      size = "md",
      pill = true,
      isLoading = false,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref
  ) {
    const radiusClass = pill ? "rounded-full" : "rounded-xl";

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={`inline-flex items-center justify-center transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:active:scale-100 ${radiusClass} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        ) : null}
        {children}
      </button>
    );
  }
);
