"use client";

import * as React from "react";
import { MoreVertical } from "lucide-react";

export interface RowActionItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  loading?: boolean;
  tone?: "default" | "danger";
  dividerBefore?: boolean;
}

export function RowActionsMenu({
  label = "Member actions",
  items,
}: {
  label?: string;
  items: RowActionItem[];
}) {
  const [open, setOpen] = React.useState(false);
  const [coords, setCoords] = React.useState<{
    top: number;
    left: number;
    openUpward: boolean;
  }>({ top: 0, left: 0, openUpward: false });

  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const menuRef = React.useRef<HTMLDivElement | null>(null);

  const visibleItems = items.filter(Boolean);

  function updatePosition() {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 200;
    const estimatedHeight = visibleItems.length * 38 + 16;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight + 12 && rect.top > estimatedHeight;

    const left = Math.max(
      12,
      Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12)
    );
    const top = openUpward ? rect.top - 6 : rect.bottom + 6;
    setCoords({ top, left, openUpward });
  }

  React.useEffect(() => {
    if (!open) return;

    function handleMouseDown(e: MouseEvent) {
      const target = e.target as Node;
      if (
        menuRef.current?.contains(target) ||
        buttonRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    function handleClose() {
      setOpen(false);
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleClose, true);
    window.addEventListener("resize", handleClose);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleClose, true);
      window.removeEventListener("resize", handleClose);
    };
  }, [open]);

  if (visibleItems.length === 0) return null;

  return (
    <div className="relative inline-flex">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          if (!open) {
            updatePosition();
          }
          setOpen((prev) => !prev);
        }}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-[#F1F0FB] hover:text-[#2E2A85] focus:outline-none focus:ring-2 focus:ring-[#2E2A85]/20 dark:bg-[#1B2130] dark:text-slate-300 dark:hover:bg-[#4F46E5]/20 dark:hover:text-[#C7D2FE]"
      >
        <MoreVertical className="h-4 w-4" aria-hidden="true" />
      </button>

      {open ? (
        <div
          ref={menuRef}
          role="menu"
          style={{
            top: coords.top,
            left: coords.left,
            transform: coords.openUpward ? "translateY(-100%)" : undefined,
          }}
          className="fixed z-50 w-52 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-[0_14px_36px_-10px_rgba(46,42,133,0.25)] dark:border-[#1F2937] dark:bg-[#151A25] dark:shadow-[0_14px_36px_-10px_rgba(0,0,0,0.85)]"
        >
          {visibleItems.map((item) => (
            <React.Fragment key={item.key}>
              {item.dividerBefore ? (
                <div className="my-1 border-t border-slate-100 dark:border-[#1F2937]" />
              ) : null}
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled || item.loading}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  item.tone === "danger"
                    ? "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                    : "text-slate-700 hover:bg-[#F1F0FB] hover:text-[#2E2A85] dark:text-slate-200 dark:hover:bg-[#1B2130] dark:hover:text-white"
                }`}
              >
                {item.icon ? (
                  <span className="shrink-0 opacity-80">{item.icon}</span>
                ) : null}
                <span className="truncate">
                  {item.loading ? "Working..." : item.label}
                </span>
              </button>
            </React.Fragment>
          ))}
        </div>
      ) : null}
    </div>
  );
}
