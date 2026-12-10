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
  max,
  disabled,
  className = "",
}: {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
  max?: string;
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
    const clamped = max && iso > max ? max : iso;
    onChange(clamped);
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
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-left text-[14.5px] font-medium text-slate-800 transition-all hover:border-[#2E2A85]/40 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500 dark:border-[#1F2937] dark:bg-[#0F131C] dark:text-slate-100 dark:hover:border-[#4F46E5]/60 ${
          open
            ? "border-[#2E2A85] ring-4 ring-[#2E2A85]/10 dark:border-[#4F46E5] dark:ring-[#4F46E5]/20"
            : ""
        } ${className}`}
      >
        <span className="truncate tabular-nums">
          {value ? formatDhakaDate(value, lang) : isBn ? "তারিখ নির্বাচন করুন" : "Select date"}
        </span>
        <Calendar
          className={`h-4 w-4 shrink-0 ${
            open ? "text-[#2E2A85] dark:text-[#A5B4FC]" : "text-slate-400"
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
              className="z-[90] w-[290px] rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_16px_40px_-8px_rgba(46,42,133,0.22)] dark:border-[#1F2937] dark:bg-[#151A25] dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.8)]"
            >
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={prevMonth}
                  aria-label="Previous month"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-[#F1F0FB] hover:text-[#2E2A85] dark:text-slate-300 dark:hover:bg-[#1B2130]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {formatMonthLabel(viewYear, viewMonth, lang)}
                </span>
                <button
                  type="button"
                  onClick={nextMonth}
                  aria-label="Next month"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-[#F1F0FB] hover:text-[#2E2A85] dark:text-slate-300 dark:hover:bg-[#1B2130]"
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
                  const isDisabled = Boolean(max && iso > max);
                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => {
                        if (isDisabled) return;
                        onChange(iso);
                        setOpen(false);
                      }}
                      className={`flex h-8 w-full items-center justify-center rounded-xl text-xs font-medium tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
                        isSelected
                          ? "bg-[#2E2A85] font-bold text-white shadow-xs dark:bg-[#4F46E5]"
                          : "text-slate-700 hover:bg-[#F1F0FB] hover:text-[#2E2A85] dark:text-slate-200 dark:hover:bg-[#1B2130]"
                      }`}
                    >
                      {formatLocalizedNumber(day, lang)}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-[#1F2937]">
                <button
                  type="button"
                  onClick={selectToday}
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#2E2A85] transition-colors hover:bg-[#F1F0FB] dark:text-[#A5B4FC] dark:hover:bg-[#4F46E5]/15"
                >
                  {isBn ? "আজ" : "Today"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#1B2130]"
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
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-left text-[13.5px] font-medium text-slate-800 transition-all hover:border-[#2E2A85]/40 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500 dark:border-[#1F2937] dark:bg-[#0F131C] dark:text-slate-100 dark:hover:border-[#4F46E5]/60 ${
          open
            ? "border-[#2E2A85] ring-4 ring-[#2E2A85]/10 dark:border-[#4F46E5] dark:ring-[#4F46E5]/20"
            : ""
        } ${className}`}
      >
        <span className="flex items-center gap-2 truncate">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#2E2A85] dark:text-[#A5B4FC]" />
          <span className="truncate">
            {value
              ? formatMonthLabel(parsed.year, parsed.month, lang)
              : isBn
                ? "মাস নির্বাচন করুন"
                : "Select month"}
          </span>
        </span>
        <ChevronRight
          className={`h-4 w-4 shrink-0 rotate-90 text-slate-400 transition-transform ${
            open ? "-rotate-90 text-[#2E2A85] dark:text-[#A5B4FC]" : ""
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
              className="z-[90] w-[272px] rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_16px_40px_-8px_rgba(46,42,133,0.22)] dark:border-[#1F2937] dark:bg-[#151A25] dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.8)]"
            >
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y - 1)}
                  aria-label="Previous year"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-[#F1F0FB] hover:text-[#2E2A85] dark:text-slate-300 dark:hover:bg-[#1B2130]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                  {formatLocalizedNumber(viewYear, lang)}
                </span>
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y + 1)}
                  aria-label="Next year"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-[#F1F0FB] hover:text-[#2E2A85] dark:text-slate-300 dark:hover:bg-[#1B2130]"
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
                          ? "bg-[#2E2A85] text-white shadow-xs dark:bg-[#4F46E5]"
                          : "text-slate-700 hover:bg-[#F1F0FB] hover:text-[#2E2A85] dark:text-slate-200 dark:hover:bg-[#1B2130]"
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
