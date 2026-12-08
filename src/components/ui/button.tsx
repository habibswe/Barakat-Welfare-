import * as React from "react";

export type ButtonVariant = "primary" | "secondary" | "soft" | "danger" | "ghost";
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
    "bg-[#332A92] text-white hover:bg-[#241D6E] focus-visible:ring-[#332A92] disabled:bg-[#332A92]/45 dark:bg-indigo-600 dark:hover:bg-indigo-500 shadow-sm shadow-[#332A92]/25",
  soft:
    "bg-[#F2F1F9] text-[#332A92] hover:bg-[#E7E5F6] focus-visible:ring-[#332A92] disabled:opacity-50 dark:bg-indigo-950/70 dark:text-indigo-200 dark:hover:bg-indigo-900/70",
  secondary:
    "bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50 focus-visible:ring-slate-400 disabled:bg-slate-50 disabled:text-slate-400 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-700 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-500",
  danger:
    "bg-[#FF4267] text-white hover:bg-[#E63357] focus-visible:ring-[#FF4267] disabled:bg-[#FF4267]/50 dark:bg-rose-600 dark:hover:bg-rose-500",
  ghost:
    "bg-transparent text-slate-700 hover:bg-[#F2F1F9]/70 focus-visible:ring-[#332A92]/40 disabled:text-slate-400 dark:text-slate-300 dark:hover:bg-slate-800 dark:disabled:text-slate-600",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs font-medium gap-1.5",
  md: "h-11 px-4.5 text-sm font-medium gap-2",
  lg: "h-12 px-5 text-sm font-semibold gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      className = "",
      variant = "primary",
      size = "md",
      pill = false,
      isLoading = false,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref
  ) {
    const radiusClass = pill
      ? "rounded-full"
      : size === "sm"
      ? "rounded-xl"
      : "rounded-xl";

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
