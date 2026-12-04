import * as React from "react";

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
        className="block text-sm font-medium text-slate-800"
      >
        {label}
        {required ? <span className="ml-0.5 text-rose-600">*</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const baseInputClasses =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 disabled:bg-slate-50 disabled:text-slate-500";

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
    return (
      <select
        ref={ref}
        aria-invalid={Boolean(error)}
        className={`${baseInputClasses} ${
          error ? "border-rose-500 focus:border-rose-600 focus:ring-rose-600/20" : ""
        } ${className}`}
        {...props}
      >
        {children}
      </select>
    );
  }
);
