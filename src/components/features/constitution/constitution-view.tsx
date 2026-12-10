"use client";

import * as React from "react";
import Image from "next/image";
import { ConstitutionArticlesGrid } from "@/components/features/constitution/constitution-articles";
import { usePreferences } from "@/components/providers/preferences-provider";
import { formatBdt, formatLocalizedNumber } from "@/lib/finance/money";
import type { CommitteeRole } from "@/types/domain";

export interface CommitteeRosterItem {
  id: string;
  fullName: string;
  committeeRole: CommitteeRole;
}

export function ConstitutionView({
  groupName,
  monthlyExpectedPoisha,
  monthlyDueDay,
}: {
  groupName: string;
  monthlyExpectedPoisha: number;
  monthlyDueDay: number;
  committeeMembers?: CommitteeRosterItem[];
}) {
  const { lang } = usePreferences();
  const monthlyFormatted = formatBdt(monthlyExpectedPoisha, { locale: lang });
  const dueDayFormatted = formatLocalizedNumber(monthlyDueDay, lang);

  return (
    <div className="space-y-5">
      {/* Printable Official Document */}
      <article className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] print:rounded-none print:border-0 print:bg-white print:text-slate-900 print:shadow-none dark:border-[#1F2937] dark:bg-[#151A25]">
        {/* Royal Indigo Branded Header */}
        <div className="border-b-2 border-[#2E2A85] bg-[#F6F5FD] px-5 py-5 sm:px-6 print:bg-white print:px-2 print:py-4 dark:border-[#4F46E5] dark:bg-[#4F46E5]/8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#2E2A85]/20 bg-white p-0.5">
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
                <h2 className="text-[18px] font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white print:text-slate-900">
                  {lang === "bn" ? "বারাকাত ওয়েলফেয়ার সোসাইটি" : groupName}
                </h2>
                <p className="text-xs font-semibold text-[#2E2A85] dark:text-[#A5B4FC] print:text-[#2E2A85]">
                  {lang === "bn"
                    ? "সাবালিয়া, টাঙ্গাইল সদর · প্রতিষ্ঠাকাল: ০১/০৮/২০২৬"
                    : "Sabalia, Tangail Sadar · Established: 01/08/2026"}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <span className="inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30 print:bg-amber-100 print:text-amber-800">
                {lang === "bn"
                  ? "খসড়া ও সমন্বিত নীতিমালা"
                  : "Draft & Consolidated Bylaws"}
              </span>
              <p className="mt-1.5 text-[11.5px] text-slate-500 dark:text-slate-400 print:text-slate-500">
                {lang === "bn"
                  ? `মাসিক চাঁদা: ${monthlyFormatted} · জমার শেষ তারিখ: প্রতি মাসের ${dueDayFormatted} তারিখ`
                  : `Monthly Fee: ${monthlyFormatted} · Due Day: ${dueDayFormatted}th of every month`}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6 print:space-y-4 print:px-2 print:py-4">
          <ConstitutionArticlesGrid
            lang={lang}
            monthlyAmountFormatted={monthlyFormatted}
            monthlyDueDay={monthlyDueDay}
            forPrint
          />

          {/* Signature Block */}
          <div className="mt-6 grid break-inside-avoid grid-cols-2 gap-6 border-t border-slate-100 pt-8 sm:grid-cols-4 dark:border-[#1F2937] print:border-slate-200">
            <div className="text-center">
              <div className="mx-auto mb-1.5 w-32 border-b border-slate-400" />
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 print:text-slate-800">
                {lang === "bn" ? "সভাপতি" : "President"}
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-1.5 w-32 border-b border-slate-400" />
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 print:text-slate-800">
                {lang === "bn" ? "সাধারণ সম্পাদক" : "General Secretary"}
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-1.5 w-32 border-b border-slate-400" />
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 print:text-slate-800">
                {lang === "bn" ? "কোষাধ্যক্ষ" : "Treasurer"}
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-1.5 w-32 border-b border-slate-400" />
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 print:text-slate-800">
                {lang === "bn" ? "তারিখ" : "Date"}
              </p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
