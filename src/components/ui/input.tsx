"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Eye, EyeOff } from "lucide-react";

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
        className="block text-sm font-medium text-slate-800 dark:text-slate-200"
      >
        {label}
        {required ? <span className="ml-0.5 text-rose-600 dark:text-rose-400">*</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-rose-700 dark:text-rose-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const baseFieldClasses =
  "block rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#332A92] focus:outline-none focus:ring-2 focus:ring-[#332A92]/15 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20 dark:disabled:bg-slate-900 dark:disabled:text-slate-500";

const baseInputClasses = `${baseFieldClasses} w-full py-2.5`;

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
          error ? "border-rose-500 focus:border-rose-600 focus:ring-rose-600/20" : ""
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
  function AmountInput({ onValueChange, ...props }, ref) {
    return (
      <Input
        ref={ref}
        type="text"
        inputMode="decimal"
        pattern="[0-9]*\.?[0-9]*"
        autoComplete="off"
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
        className={`pr-10 ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors hover:text-slate-600 focus:outline-none focus:text-[#332A92]"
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
        className={`${baseInputClasses} ${
          error ? "border-rose-500 focus:border-rose-600 focus:ring-rose-600/20" : ""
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
    if (!React.isValidElement<{ value?: string | number; disabled?: boolean; children?: React.ReactNode }>(child)) {
      return;
    }
    if (child.type === React.Fragment) {
      options.push(...parseSelectOptions(child.props.children));
      return;
    }
    if (child.type === "option") {
      const label = extractNodeText(child.props.children).trim();
      const rawValue = child.props.value !== undefined ? String(child.props.value) : label;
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
        left: Math.min(rect.left, window.innerWidth - Math.max(rect.width, 180) - 8),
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
            hasExplicitHeight ? "py-1.5" : "py-2.5"
          } pr-3 font-medium text-slate-800 shadow-2xs transition-all hover:border-[#332A92]/40 dark:text-slate-100 dark:hover:border-indigo-500/50 ${
            open
              ? "border-[#332A92] ring-2 ring-[#332A92]/15 dark:border-indigo-400"
              : ""
          } ${
            error
              ? "border-rose-500 focus:border-rose-600 focus:ring-rose-600/20"
              : ""
          } ${className}`}
        >
          <span className="truncate">{selectedOption?.label ?? ""}</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
              open ? "rotate-180 text-[#332A92] dark:text-indigo-400" : ""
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
                className="z-[90] max-h-64 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(54,41,183,0.2)] dark:border-slate-700 dark:bg-slate-900"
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
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        isSelected
                          ? "bg-[#F2F1F9] font-semibold text-[#332A92] dark:bg-indigo-950/70 dark:text-indigo-300"
                          : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected ? (
                        <Check className="h-4 w-4 shrink-0 text-[#332A92] dark:text-indigo-400" />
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
