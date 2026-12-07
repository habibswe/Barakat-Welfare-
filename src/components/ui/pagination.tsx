"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { formatLocalizedNumber } from "@/lib/finance/money";
import { getTotalPages } from "@/lib/pagination";

interface PaginationControlsProps {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange?: (nextPage: number) => void;
  prevHref?: string;
  nextHref?: string;
}

export function PaginationControls({
  page,
  pageSize,
  totalCount,
  onPageChange,
  prevHref,
  nextHref,
}: PaginationControlsProps) {
  const { lang } = usePreferences();
  const totalPages = getTotalPages(totalCount, pageSize);
  if (totalCount <= pageSize && page <= 1) {
    return null;
  }

  const safePage = Math.min(Math.max(1, page), totalPages);
  const startItem = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalCount);
  const hasPrev = safePage > 1;
  const hasNext = safePage < totalPages;

  const prevLabel = lang === "bn" ? "আগের" : "Prev";
  const nextLabel = lang === "bn" ? "পরের" : "Next";

  const buttonClass =
    "inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700";
  const disabledClass =
    "inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-400 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600";

  return (
    <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900/60">
      <p className="text-xs text-slate-600 tabular-nums dark:text-slate-400">
        {lang === "bn" ? (
          <>
            মোট{" "}
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {formatLocalizedNumber(totalCount, lang)}
            </span>
            টির মধ্যে{" "}
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {formatLocalizedNumber(startItem, lang)}
            </span>
            –
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {formatLocalizedNumber(endItem, lang)}
            </span>
          </>
        ) : (
          <>
            Showing{" "}
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {startItem}
            </span>
            –
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {endItem}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {totalCount}
            </span>
          </>
        )}
      </p>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        {hasPrev && prevHref ? (
          <Link href={prevHref} className={buttonClass}>
            <ChevronLeft className="h-3.5 w-3.5" />
            {prevLabel}
          </Link>
        ) : hasPrev && onPageChange ? (
          <button
            type="button"
            onClick={() => onPageChange(safePage - 1)}
            className={buttonClass}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {prevLabel}
          </button>
        ) : (
          <span className={disabledClass} aria-disabled="true">
            <ChevronLeft className="h-3.5 w-3.5" />
            {prevLabel}
          </span>
        )}

        <span className="px-2 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
          {lang === "bn"
            ? `পৃষ্ঠা ${formatLocalizedNumber(safePage, lang)} / ${formatLocalizedNumber(totalPages, lang)}`
            : `Page ${safePage} of ${totalPages}`}
        </span>

        {hasNext && nextHref ? (
          <Link href={nextHref} className={buttonClass}>
            {nextLabel}
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        ) : hasNext && onPageChange ? (
          <button
            type="button"
            onClick={() => onPageChange(safePage + 1)}
            className={buttonClass}
          >
            {nextLabel}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        ) : (
          <span className={disabledClass} aria-disabled="true">
            {nextLabel}
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
    </div>
  );
}
