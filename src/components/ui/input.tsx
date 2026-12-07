"use client";

import * as React from "react";
import { ChevronDown, Eye, EyeOff } from "lucide-react";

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
  "block rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500/20 dark:disabled:bg-slate-900 dark:disabled:text-slate-500";

const baseInputClasses = `${baseFieldClasses} w-full py-2`;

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
        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors hover:text-slate-600 focus:outline-none focus:text-emerald-700"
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
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ className = "", error, children, ...props }, ref) {
    const hasExplicitWidth = /(?:^|\s)w-/.test(className);
    const hasExplicitHeight = /(?:^|\s)h-/.test(className);

    return (
      <div
        className={`relative ${
          hasExplicitWidth ? "inline-flex shrink-0" : "w-full"
        }`}
      >
        <select
          ref={ref}
          aria-invalid={Boolean(error)}
          className={`${baseFieldClasses} ${
            hasExplicitWidth ? "" : "w-full"
          } ${
            hasExplicitHeight ? "py-1.5" : "py-2"
          } appearance-none pr-8 font-medium text-slate-800 shadow-2xs transition-colors hover:border-slate-400 dark:text-slate-100 dark:hover:border-slate-600 ${
            error
              ? "border-rose-500 focus:border-rose-600 focus:ring-rose-600/20"
              : ""
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
      </div>
    );
  }
);
