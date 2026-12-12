"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

const emptySubscribe = () => () => {};

export function BottomSheet({
  open,
  title,
  subtitle,
  headerAction,
  maxWidthClass = "lg:max-w-lg",
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  maxWidthClass?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  React.useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !isClient) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] lg:items-center lg:p-6"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} rounded-t-[28px] border border-slate-200/80 bg-white pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-2xl animate-[bws-slideup_0.25s_cubic-bezier(0.2,0.8,0.2,1)] lg:rounded-3xl lg:pb-0 lg:animate-[bws-fadein_0.2s_ease-out] dark:border-[#1F2937] dark:bg-[#151A25]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200 lg:hidden dark:bg-[#2A3344]" />
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-[#1F2937]">
          <div className="min-w-0">
            <h3 className="text-[17px] font-bold text-slate-900 dark:text-white">
              {title}
            </h3>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {subtitle}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {headerAction}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800 dark:bg-[#1B2130] dark:text-slate-400 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="max-h-[76vh] overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>,
    document.body
  );
}
