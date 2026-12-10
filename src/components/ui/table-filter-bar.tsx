"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";

export interface FilterOption {
  value: string;
  label: string;
}

export function TableFilterBar({
  searchPlaceholder = "Search...",
  searchParam = "q",
  selectParam,
  selectLabel,
  selectOptions = [],
  resetPageParams = ["page"],
}: {
  searchPlaceholder?: string;
  searchParam?: string;
  selectParam?: string;
  selectLabel?: string;
  selectOptions?: FilterOption[];
  resetPageParams?: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { lang } = usePreferences();

  const urlQuery = searchParams.get(searchParam) ?? "";
  const urlSelect = selectParam ? searchParams.get(selectParam) ?? "ALL" : "ALL";

  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const query = draftQuery ?? urlQuery;

  function applyFilters(nextQuery: string, nextSelect: string) {
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = nextQuery.trim();
    if (trimmed) {
      params.set(searchParam, trimmed);
    } else {
      params.delete(searchParam);
    }

    if (selectParam) {
      if (nextSelect && nextSelect !== "ALL") {
        params.set(selectParam, nextSelect);
      } else {
        params.delete(selectParam);
      }
    }

    for (const pageKey of resetPageParams) {
      params.delete(pageKey);
    }

    setDraftQuery(null);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyFilters(query, urlSelect);
  }

  function handleClear() {
    setDraftQuery(null);
    applyFilters("", "ALL");
  }

  const hasActiveFilters = Boolean(urlQuery) || (selectParam ? urlSelect !== "ALL" : false);

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2.5 border-b border-slate-100 bg-slate-50/40 px-4 py-3.5 sm:flex-row sm:items-center dark:border-[#1F2937] dark:bg-[#0F131C]/50"
    >
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={query}
          onChange={(e) => setDraftQuery(e.target.value)}
          placeholder={searchPlaceholder}
          className="pl-10"
          aria-label={searchPlaceholder}
        />
      </div>

      {selectParam && selectOptions.length > 0 ? (
        <Select
          aria-label={selectLabel ?? "Filter"}
          value={urlSelect}
          onChange={(e) => applyFilters(query, e.target.value)}
          className="sm:w-52"
        >
          <option value="ALL">{selectLabel ?? "All Types"}</option>
          {selectOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      ) : null}

      <div className="flex gap-2">
        <Button type="submit" size="sm" variant="soft" pill>
          {lang === "bn" ? "খুঁজুন" : "Search"}
        </Button>
        {hasActiveFilters ? (
          <Button type="button" size="sm" variant="ghost" pill onClick={handleClear}>
            <X className="h-3.5 w-3.5" />
            {lang === "bn" ? "মুছুন" : "Clear"}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
