"use client";

import * as React from "react";
import Image from "next/image";
import { Printer, ScrollText } from "lucide-react";
import { ConstitutionArticlesGrid } from "@/components/features/constitution/constitution-articles";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Button } from "@/components/ui/button";
import { formatBdt, formatLocalizedNumber } from "@/lib/finance/money";
import { formatCommitteeRoleLabel, type CommitteeRole } from "@/types/domain";

export interface CommitteeRosterItem {
  id: string;
  fullName: string;
  committeeRole: CommitteeRole;
}

export function ConstitutionView({
  groupName,
  monthlyExpectedPoisha,
  monthlyDueDay,
  committeeMembers,
}: {
  groupName: string;
  monthlyExpectedPoisha: number;
  monthlyDueDay: number;
  committeeMembers: CommitteeRosterItem[];
}) {
  const { lang, setLang } = usePreferences();
  const monthlyFormatted = formatBdt(monthlyExpectedPoisha, { locale: lang });
  const dueDayFormatted = formatLocalizedNumber(monthlyDueDay, lang);

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between print:hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
            <ScrollText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {lang === "bn"
                ? "সমিতির নীতিমালা ও গঠনতন্ত্র"
                : "Society Constitution & Policies"}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === "bn"
                ? "সদস্যদের প্রস্তাবনাসহ বারাকাত ওয়েলফেয়ার সোসাইটির সমন্বিত নীতিমালা।"
                : "Consolidated constitution & member-proposed bylaws for Barakat Welfare Society."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap shrink-0">
          <div className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setLang("bn")}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                lang === "bn"
                  ? "bg-white text-emerald-800 shadow-xs dark:bg-slate-900 dark:text-emerald-400"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                lang === "en"
                  ? "bg-white text-emerald-800 shadow-xs dark:bg-slate-900 dark:text-emerald-400"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              English
            </button>
          </div>

          <Button
            size="sm"
            className="h-9 shrink-0 whitespace-nowrap"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            {lang === "bn" ? "প্রিন্ট / PDF" : "Print / Save PDF"}
          </Button>
        </div>
      </div>

      {/* Printable Official Document */}
      <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs print:rounded-none print:border-0 print:bg-white print:text-slate-900 print:shadow-none dark:border-slate-800 dark:bg-slate-900">
        {/* Emerald Branded Header */}
        <div className="border-b-2 border-emerald-700 bg-linear-to-r from-emerald-50 via-white to-slate-50 px-6 py-5 print:bg-white print:px-2 print:py-4 dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-900">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-emerald-200 bg-white p-0.5">
                <Image
                  src="/logo.png"
                  alt={groupName}
                  width={56}
                  height={56}
                  className="h-full w-full object-contain"
                  priority
                />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-100 print:text-slate-900">
                  {lang === "bn" ? "বারাকাত ওয়েলফেয়ার সোসাইটি" : groupName}
                </h2>
                <p className="text-xs font-medium text-emerald-800 dark:text-emerald-400 print:text-emerald-800">
                  {lang === "bn"
                    ? "সাবালিয়া, টাঙ্গাইল সদর · প্রতিষ্ঠাকাল: ০১/০৮/২০২৬"
                    : "Sabalia, Tangail Sadar · Established: 01/08/2026"}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300 print:bg-amber-100 print:text-amber-800">
                {lang === "bn"
                  ? "খসড়া ও সমন্বিত নীতিমালা"
                  : "Draft & Consolidated Bylaws"}
              </span>
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 print:text-slate-500">
                {lang === "bn"
                  ? `মাসিক চাঁদা: ${monthlyFormatted} · জমার শেষ তারিখ: প্রতি মাসের ${dueDayFormatted} তারিখ`
                  : `Monthly Fee: ${monthlyFormatted} · Due Day: ${dueDayFormatted}th of each month`}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6 print:space-y-4 print:px-2 print:py-4">
          {/* Active Committee Roster (if assigned) */}
          {committeeMembers.length > 0 ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/30 print:border-emerald-200 print:bg-emerald-50/50">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-900 dark:text-emerald-300 print:text-emerald-900">
                {lang === "bn"
                  ? "বর্তমান কার্যকরী কমিটি"
                  : "Current Executive Committee"}
              </h3>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {committeeMembers.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-md border border-emerald-100 bg-white px-3 py-2 text-xs dark:border-emerald-800/50 dark:bg-slate-900 print:border-emerald-100 print:bg-white"
                  >
                    <span className="font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                      {m.fullName}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 print:bg-emerald-100 print:text-emerald-800">
                      {formatCommitteeRoleLabel(m.committeeRole, lang)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Articles Grid */}
          <ConstitutionArticlesGrid
            lang={lang}
            monthlyAmountFormatted={monthlyFormatted}
            monthlyDueDay={monthlyDueDay}
            forPrint
          />

          {/* Signature Block */}
          <div className="break-inside-avoid mt-6 grid grid-cols-2 gap-6 border-t border-slate-200 pt-8 sm:grid-cols-4 dark:border-slate-800 print:border-slate-200">
            <div className="text-center">
              <div className="mx-auto mb-1.5 w-32 border-b border-slate-400" />
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 print:text-slate-800">
                {lang === "bn" ? "সভাপতি" : "President"}
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-1.5 w-32 border-b border-slate-400" />
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 print:text-slate-800">
                {lang === "bn" ? "সাধারণ সম্পাদক" : "General Secretary"}
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-1.5 w-32 border-b border-slate-400" />
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 print:text-slate-800">
                {lang === "bn" ? "কোষাধ্যক্ষ" : "Treasurer"}
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-1.5 w-32 border-b border-slate-400" />
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 print:text-slate-800">
                {lang === "bn" ? "তারিখ" : "Date"}
              </p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
