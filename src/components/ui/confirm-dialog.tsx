"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Button } from "./button";

const emptySubscribe = () => () => {};

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "success" | "danger";
  isSubmitting?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = "primary",
  isSubmitting = false,
  confirmDisabled = false,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const { lang } = usePreferences();
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const resolvedConfirmLabel =
    confirmLabel ?? (lang === "bn" ? "নিশ্চিত করুন" : "Confirm");
  const resolvedCancelLabel =
    cancelLabel ?? (lang === "bn" ? "বাতিল" : "Cancel");

  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isSubmitting, onCancel]);

  if (!open || !isClient) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] lg:items-center lg:p-6"
    >
      <div className="flex max-h-[88dvh] w-full max-w-md flex-col rounded-t-[28px] border border-slate-200/80 bg-white pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-2xl animate-[bws-slideup_0.25s_cubic-bezier(0.2,0.8,0.2,1)] lg:rounded-3xl lg:pb-0 lg:animate-[bws-fadein_0.2s_ease-out] dark:border-[#1F2937] dark:bg-[#151A25]">
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200 lg:hidden dark:bg-[#2A3344]" />
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 dark:border-[#1F2937]">
          <h3
            id="confirm-dialog-title"
            className="text-[17px] font-bold text-slate-900 dark:text-white"
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-label="Close dialog"
            className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800 dark:bg-[#1B2130] dark:text-slate-400 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <p className="text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            {description}
          </p>
          {children}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 px-5 py-3.5 dark:border-[#1F2937]">
          <Button
            variant="secondary"
            size="sm"
            pill
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {resolvedCancelLabel}
          </Button>
          <Button
            variant={variant}
            size="sm"
            pill
            isLoading={isSubmitting}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {resolvedConfirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
