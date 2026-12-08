"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { formatDhakaDate, formatMonthLabel, getMonthName } from "@/lib/finance/dates";
import { formatLocalizedNumber } from "@/lib/finance/money";

const WEEKDAYS_EN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const WEEKDAYS_BN = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহ", "শুক্র", "শনি"];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseIsoDate(value: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
    };
  }
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

function parseIsoMonth(value: string): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]),
    };
  }
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  };
}

export function DatePicker({
  id,
  value,
  onChange,
  disabled,
  className = "",
}: {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  const { lang } = usePreferences();
  const isBn = lang === "bn";
  const parsed = React.useMemo(() => parseIsoDate(value), [value]);

  const [open, setOpen] = React.useState(false);
  const [viewYear, setViewYear] = React.useState(parsed.year);
  const [viewMonth, setViewMonth] = React.useState(parsed.month);
  const [menuRect, setMenuRect] = React.useState<{
    top: number;
    left: number;
    openUp: boolean;
  } | null>(null);

  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const menuRef = React.useRef<HTMLDivElement | null>(null);

  const updatePosition = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 320 && rect.top > 320;
    setMenuRect({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 300)),
      openUp,
    });
  }, []);

  React.useEffect(() => {
    if (!open) return;
    updatePosition();

    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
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

  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  const firstWeekday = new Date(viewYear, viewMonth - 1, 1).getDay();
  const weekdays = isBn ? WEEKDAYS_BN : WEEKDAYS_EN;

  function prevMonth() {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function selectToday() {
    const now = new Date();
    const iso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    onChange(iso);
    setOpen(false);
  }

  return (
    <div className="relative w-full">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          if (!open) {
            setViewYear(parsed.year);
            setViewMonth(parsed.month);
          }
          setOpen((prev) => !prev);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 shadow-2xs transition-all hover:border-[#332A92]/40 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-indigo-500/50 ${
          open ? "border-[#332A92] ring-2 ring-[#332A92]/15 dark:border-indigo-400" : ""
        } ${className}`}
      >
        <span className="truncate">
          {value ? formatDhakaDate(value, lang) : isBn ? "তারিখ নির্বাচন করুন" : "Select date"}
        </span>
        <Calendar
          className={`h-4 w-4 shrink-0 ${
            open ? "text-[#332A92] dark:text-indigo-400" : "text-slate-400"
          }`}
        />
      </button>

      {open && menuRect && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              role="dialog"
              aria-label={isBn ? "তারিখ নির্বাচন" : "Date picker"}
              style={{
                position: "fixed",
                top: menuRect.openUp ? undefined : menuRect.top,
                bottom: menuRect.openUp ? window.innerHeight - menuRect.top : undefined,
                left: menuRect.left,
              }}
              className="z-[90] w-[290px] rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_16px_40px_-8px_rgba(54,41,183,0.22)] dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={prevMonth}
                  aria-label="Previous month"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-[#F2F1F9] hover:text-[#332A92] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {formatMonthLabel(viewYear, viewMonth, lang)}
                </span>
                <button
                  type="button"
                  onClick={nextMonth}
                  aria-label="Next month"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-[#F2F1F9] hover:text-[#332A92] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-1.5 grid grid-cols-7 text-center">
                {weekdays.map((wd) => (
                  <span
                    key={wd}
                    className="py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500"
                  >
                    {wd}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: firstWeekday }).map((_, idx) => (
                  <span key={`empty-${idx}`} />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                  const iso = `${viewYear}-${pad2(viewMonth)}-${pad2(day)}`;
                  const isSelected = iso === value;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        onChange(iso);
                        setOpen(false);
                      }}
                      className={`flex h-8 w-full items-center justify-center rounded-xl text-xs font-medium tabular-nums transition-colors ${
                        isSelected
                          ? "bg-[#332A92] font-bold text-white shadow-xs dark:bg-indigo-600"
                          : "text-slate-700 hover:bg-[#F2F1F9] hover:text-[#332A92] dark:text-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      {formatLocalizedNumber(day, lang)}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={selectToday}
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#332A92] transition-colors hover:bg-[#F2F1F9] dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                >
                  {isBn ? "আজ" : "Today"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  {isBn ? "বন্ধ" : "Close"}
                </button>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

export function MonthPicker({
  id,
  value,
  onChange,
  disabled,
  className = "",
}: {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  const { lang } = usePreferences();
  const isBn = lang === "bn";
  const parsed = React.useMemo(() => parseIsoMonth(value), [value]);

  const [open, setOpen] = React.useState(false);
  const [viewYear, setViewYear] = React.useState(parsed.year);
  const [menuRect, setMenuRect] = React.useState<{
    top: number;
    left: number;
    openUp: boolean;
  } | null>(null);

  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const menuRef = React.useRef<HTMLDivElement | null>(null);

  const updatePosition = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 260 && rect.top > 260;
    setMenuRect({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 280)),
      openUp,
    });
  }, []);

  React.useEffect(() => {
    if (!open) return;
    updatePosition();

    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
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

  return (
    <div className="relative w-full">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          if (!open) {
            setViewYear(parsed.year);
          }
          setOpen((prev) => !prev);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 shadow-2xs transition-all hover:border-[#332A92]/40 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-indigo-500/50 ${
          open ? "border-[#332A92] ring-2 ring-[#332A92]/15 dark:border-indigo-400" : ""
        } ${className}`}
      >
        <span className="truncate">
          {value
            ? formatMonthLabel(parsed.year, parsed.month, lang)
            : isBn
              ? "মাস নির্বাচন করুন"
              : "Select month"}
        </span>
        <Calendar
          className={`h-4 w-4 shrink-0 ${
            open ? "text-[#332A92] dark:text-indigo-400" : "text-slate-400"
          }`}
        />
      </button>

      {open && menuRect && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              role="dialog"
              aria-label={isBn ? "মাস নির্বাচন" : "Month picker"}
              style={{
                position: "fixed",
                top: menuRect.openUp ? undefined : menuRect.top,
                bottom: menuRect.openUp ? window.innerHeight - menuRect.top : undefined,
                left: menuRect.left,
              }}
              className="z-[90] w-[272px] rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_16px_40px_-8px_rgba(54,41,183,0.22)] dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y - 1)}
                  aria-label="Previous year"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-[#F2F1F9] hover:text-[#332A92] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {formatLocalizedNumber(viewYear, lang)}
                </span>
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y + 1)}
                  aria-label="Next year"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-[#F2F1F9] hover:text-[#332A92] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => {
                  const ym = `${viewYear}-${pad2(month)}`;
                  const isSelected = ym === value;
                  return (
                    <button
                      key={month}
                      type="button"
                      onClick={() => {
                        onChange(ym);
                        setOpen(false);
                      }}
                      className={`rounded-xl px-2 py-2 text-xs font-semibold transition-colors ${
                        isSelected
                          ? "bg-[#332A92] text-white shadow-xs dark:bg-indigo-600"
                          : "text-slate-700 hover:bg-[#F2F1F9] hover:text-[#332A92] dark:text-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      {getMonthName(month, lang)}
                    </button>
                  );
                })}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
