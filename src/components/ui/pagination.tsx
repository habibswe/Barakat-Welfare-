import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getTotalPages } from "@/lib/pagination";

interface PaginationControlsProps {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange?: (nextPage: number) => void;
  buildHref?: (nextPage: number) => string;
}

export function PaginationControls({
  page,
  pageSize,
  totalCount,
  onPageChange,
  buildHref,
}: PaginationControlsProps) {
  const totalPages = getTotalPages(totalCount, pageSize);
  if (totalCount <= pageSize && page <= 1) {
    return null;
  }

  const safePage = Math.min(Math.max(1, page), totalPages);
  const startItem = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalCount);
  const hasPrev = safePage > 1;
  const hasNext = safePage < totalPages;

  const buttonClass =
    "inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50";
  const disabledClass =
    "inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-400 cursor-not-allowed";

  return (
    <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-slate-600 tabular-nums">
        Showing <span className="font-semibold text-slate-900">{startItem}</span>–
        <span className="font-semibold text-slate-900">{endItem}</span> of{" "}
        <span className="font-semibold text-slate-900">{totalCount}</span>
      </p>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        {hasPrev && buildHref ? (
          <Link href={buildHref(safePage - 1)} className={buttonClass}>
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </Link>
        ) : hasPrev && onPageChange ? (
          <button
            type="button"
            onClick={() => onPageChange(safePage - 1)}
            className={buttonClass}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>
        ) : (
          <span className={disabledClass} aria-disabled="true">
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </span>
        )}

        <span className="px-2 text-xs font-medium text-slate-600 tabular-nums">
          Page {safePage} of {totalPages}
        </span>

        {hasNext && buildHref ? (
          <Link href={buildHref(safePage + 1)} className={buttonClass}>
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        ) : hasNext && onPageChange ? (
          <button
            type="button"
            onClick={() => onPageChange(safePage + 1)}
            className={buttonClass}
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        ) : (
          <span className={disabledClass} aria-disabled="true">
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
    </div>
  );
}
