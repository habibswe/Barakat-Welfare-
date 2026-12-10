"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Check, ChevronDown, Eye, EyeOff } from "lucide-react";

interface FieldWrapperProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}

export function FieldWrapper({
  id,
  label,
  hint,
  error,
  required,
  children,
}: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-[13px] font-medium text-slate-600 dark:text-slate-300"
      >
        {label}
        {required ? (
          <span className="ml-0.5 text-rose-500">*</span>
        ) : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-center gap-1 text-xs text-rose-500 dark:text-rose-400"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

const baseFieldClasses =
  "block rounded-xl border border-slate-200 bg-white px-3.5 text-base lg:text-[14.5px] text-slate-900 placeholder:text-slate-400 transition focus:border-[#2E2A85] focus:outline-none focus:ring-4 focus:ring-[#2E2A85]/10 disabled:bg-slate-50 disabled:text-slate-500 read-only:bg-slate-50 read-only:text-slate-500 dark:border-[#1F2937] dark:bg-[#0F131C] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#4F46E5] dark:focus:ring-[#4F46E5]/20 dark:disabled:bg-[#121722] dark:disabled:text-slate-400 dark:read-only:bg-[#121722] dark:read-only:text-slate-400";

const baseInputClasses = `${baseFieldClasses} h-11 w-full`;

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ className = "", error, ...props }, ref) {
    return (
      <input
        ref={ref}
        aria-invalid={Boolean(error)}
        className={`${baseInputClasses} ${
          error ? "border-rose-500 focus:border-rose-600 focus:ring-rose-500/20" : ""
        } ${className}`}
        {...props}
      />
    );
  }
);

export function sanitizeDecimalAmount(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const dotIndex = cleaned.indexOf(".");
  if (dotIndex === -1) return cleaned;
  const intPart = cleaned.slice(0, dotIndex);
  const decPart = cleaned.slice(dotIndex + 1).replace(/\./g, "").slice(0, 2);
  return `${intPart}.${decPart}`;
}

export interface AmountInputProps
  extends Omit<InputProps, "type" | "inputMode" | "onChange"> {
  onValueChange: (value: string) => void;
}

export const AmountInput = React.forwardRef<HTMLInputElement, AmountInputProps>(
  function AmountInput({ onValueChange, className = "", ...props }, ref) {
    return (
      <Input
        ref={ref}
        type="text"
        inputMode="decimal"
        pattern="[0-9]*\.?[0-9]*"
        autoComplete="off"
        className={`tabular-nums ${className}`}
        onChange={(e) => onValueChange(sanitizeDecimalAmount(e.target.value))}
        {...props}
      />
    );
  }
);

export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  Omit<InputProps, "type">
>(function PasswordInput({ className = "", error, ...props }, ref) {
  const [visible, setVisible] = React.useState(false);

  return (
    <div className="relative">
      <Input
        ref={ref}
        type={visible ? "text" : "password"}
        error={error}
        className={`pr-11 ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 transition-colors hover:text-slate-600 focus:text-[#2E2A85] focus:outline-none dark:hover:text-slate-200 dark:focus:text-[#A5B4FC]"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
});

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ className = "", error, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        aria-invalid={Boolean(error)}
        className={`${baseFieldClasses} w-full py-2.5 ${
          error ? "border-rose-500 focus:border-rose-600 focus:ring-rose-500/20" : ""
        } ${className}`}
        {...props}
      />
    );
  }
);

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  error?: string;
  children?: React.ReactNode;
}

interface ParsedOption {
  value: string;
  label: string;
  disabled?: boolean;
}

function extractNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join("");
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return "";
}

function parseSelectOptions(children: React.ReactNode): ParsedOption[] {
  const options: ParsedOption[] = [];
  React.Children.forEach(children, (child) => {
    if (
      !React.isValidElement<{
        value?: string | number;
        disabled?: boolean;
        children?: React.ReactNode;
      }>(child)
    ) {
      return;
    }
    if (child.type === React.Fragment) {
      options.push(...parseSelectOptions(child.props.children));
      return;
    }
    if (child.type === "option") {
      const label = extractNodeText(child.props.children).trim();
      const rawValue =
        child.props.value !== undefined ? String(child.props.value) : label;
      options.push({
        value: rawValue,
        label,
        disabled: child.props.disabled,
      });
    }
  });
  return options;
}

export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  function Select(
    {
      className = "",
      error,
      children,
      value,
      defaultValue,
      onChange,
      disabled,
      id,
      name,
      required,
      "aria-label": ariaLabel,
    },
    ref
  ) {
    const options = React.useMemo(() => parseSelectOptions(children), [children]);
    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = React.useState<string>(
      defaultValue !== undefined ? String(defaultValue) : options[0]?.value ?? ""
    );
    const currentValue = isControlled ? String(value) : internalValue;
    const selectedOption =
      options.find((opt) => opt.value === currentValue) ?? options[0];

    const [open, setOpen] = React.useState(false);
    const [menuRect, setMenuRect] = React.useState<{
      top: number;
      left: number;
      width: number;
      openUp: boolean;
    } | null>(null);
    const triggerRef = React.useRef<HTMLButtonElement | null>(null);
    const menuRef = React.useRef<HTMLDivElement | null>(null);

    const setMergedRef = React.useCallback(
      (node: HTMLButtonElement | null) => {
        triggerRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
        }
      },
      [ref]
    );

    const updatePosition = React.useCallback(() => {
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < 220 && rect.top > 220;
      setMenuRect({
        top: openUp ? rect.top - 6 : rect.bottom + 6,
        left: Math.min(
          rect.left,
          window.innerWidth - Math.max(rect.width, 180) - 8
        ),
        width: Math.max(rect.width, 160),
        openUp,
      });
    }, []);

    React.useEffect(() => {
      if (!open) return;
      updatePosition();

      function handleKey(e: KeyboardEvent) {
        if (e.key === "Escape") {
          setOpen(false);
        }
      }
      function handleClickOutside(e: MouseEvent) {
        const target = e.target as Node;
        if (
          triggerRef.current?.contains(target) ||
          menuRef.current?.contains(target)
        ) {
          return;
        }
        setOpen(false);
      }

      window.addEventListener("resize", updatePosition);
      window.addEventListener("scroll", updatePosition, true);
      document.addEventListener("keydown", handleKey);
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        window.removeEventListener("resize", updatePosition);
        window.removeEventListener("scroll", updatePosition, true);
        document.removeEventListener("keydown", handleKey);
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }, [open, updatePosition]);

    function handleSelect(nextValue: string) {
      if (!isControlled) {
        setInternalValue(nextValue);
      }
      if (onChange) {
        const syntheticEvent = {
          target: { value: nextValue, name: name ?? "" },
          currentTarget: { value: nextValue, name: name ?? "" },
        } as React.ChangeEvent<HTMLSelectElement>;
        onChange(syntheticEvent);
      }
      setOpen(false);
    }

    const hasExplicitWidth = /(?:^|\s)w-/.test(className);
    const hasExplicitHeight = /(?:^|\s)h-/.test(className);

    return (
      <div
        className={`relative ${
          hasExplicitWidth ? "inline-flex shrink-0" : "w-full"
        }`}
      >
        {name ? (
          <input
            type="hidden"
            name={name}
            value={currentValue}
            required={required}
          />
        ) : null}
        <button
          ref={setMergedRef}
          id={id}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={ariaLabel}
          onClick={() => {
            if (!disabled) setOpen((prev) => !prev);
          }}
          className={`${baseFieldClasses} flex items-center justify-between gap-2 text-left ${
            hasExplicitWidth ? "" : "w-full"
          } ${
            hasExplicitHeight ? "" : "h-11"
          } pr-3 text-base lg:text-[13.5px] font-medium text-slate-800 hover:border-[#2E2A85]/40 dark:text-slate-100 dark:hover:border-[#4F46E5]/60 ${
            open
              ? "border-[#2E2A85] ring-4 ring-[#2E2A85]/10 dark:border-[#4F46E5] dark:ring-[#4F46E5]/20"
              : ""
          } ${
            error
              ? "border-rose-500 focus:border-rose-600 focus:ring-rose-500/20"
              : ""
          } ${className}`}
        >
          <span className="truncate">{selectedOption?.label ?? ""}</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
              open ? "rotate-180 text-[#2E2A85] dark:text-[#A5B4FC]" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        {open && menuRect && typeof document !== "undefined"
          ? createPortal(
              <div
                ref={menuRef}
                role="listbox"
                style={{
                  position: "fixed",
                  top: menuRect.openUp ? undefined : menuRect.top,
                  bottom: menuRect.openUp
                    ? window.innerHeight - menuRect.top
                    : undefined,
                  left: Math.max(8, menuRect.left),
                  minWidth: menuRect.width,
                  maxWidth: "calc(100vw - 16px)",
                }}
                className="z-[90] max-h-64 overflow-y-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-[0_14px_36px_-10px_rgba(46,42,133,0.22)] dark:border-[#1F2937] dark:bg-[#151A25] dark:shadow-[0_14px_36px_-10px_rgba(0,0,0,0.8)]"
              >
                {options.map((opt) => {
                  const isSelected = opt.value === currentValue;
                  return (
                    <button
                      key={`${opt.value}-${opt.label}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={opt.disabled}
                      onClick={() => handleSelect(opt.value)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        isSelected
                          ? "bg-[#F1F0FB] font-semibold text-[#2E2A85] dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE]"
                          : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-[#1B2130]"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected ? (
                        <Check className="h-4 w-4 shrink-0 text-[#2E2A85] dark:text-[#A5B4FC]" />
                      ) : null}
                    </button>
                  );
                })}
              </div>,
              document.body
            )
          : null}
      </div>
    );
  }
);
