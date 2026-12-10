"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { formatDhakaDate, formatMonthLabel, getMonthName } from "@/lib/finance/dates";
import { formatBdt, formatLocalizedNumber } from "@/lib/finance/money";
import { poishaToBanglaWords, poishaToEnglishWords } from "@/lib/finance/words";
import type { MonthlyStatementData } from "@/lib/queries/financial";

export function StatementView({
  groupName,
  generatedDate,
  statement,
}: {
  groupName: string;
  generatedDate: string;
  statement: MonthlyStatementData;
}) {
  const router = useRouter();
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const [year, setYear] = React.useState(statement.year);
  const [month, setMonth] = React.useState(statement.month);

  function navigatePeriod(nextYear: number, nextMonth: number) {
    setYear(nextYear);
    setMonth(nextMonth);
    router.push(`/statement?year=${nextYear}&month=${nextMonth}`);
  }

  const periodLabel = formatMonthLabel(statement.year, statement.month, lang);
  const monthOnlyLabel = getMonthName(statement.month, lang);
  const displayGroupName =
    isBn && groupName === "Barakat Welfare Society"
      ? "বারাকাত ওয়েলফেয়ার সোসাইটি"
      : groupName;

  const toWords = (poisha: number) =>
    isBn ? poishaToBanglaWords(poisha) : poishaToEnglishWords(poisha);

  return (
    <div className="space-y-4">
      {/* Controls Bar (hidden when printing) */}
      <Card className="p-4 print:hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[20px] font-bold leading-tight text-slate-900 dark:text-white">
              {isBn
                ? "অফিশিয়াল মাসিক হিসাব বিবরণী"
                : "Official monthly statement"}
            </h1>
            <p className="mt-1 text-[12.5px] text-slate-500 tabular-nums dark:text-slate-400">
              {isBn
                ? `${formatDhakaDate(statement.monthEnd, lang)} পর্যন্ত যাচাইকৃত জমা ও ক্রমবর্ধমান ব্যালেন্স।`
                : `${formatDhakaDate(statement.monthEnd)} — verified deposits and running balance.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap shrink-0">
            <Select
              aria-label="Statement month"
              value={month}
              onChange={(e) => navigatePeriod(year, Number(e.target.value))}
              className="h-10 w-[138px]"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {getMonthName(m, lang)}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Statement year"
              value={year}
              onChange={(e) => navigatePeriod(Number(e.target.value), month)}
              className="h-10 w-[96px]"
            >
              {statement.availableYears.map((y) => (
                <option key={y} value={y}>
                  {formatLocalizedNumber(y, lang)}
                </option>
              ))}
            </Select>

            <Button
              size="sm"
              pill={false}
              className="h-10 shrink-0 whitespace-nowrap rounded-xl"
              onClick={() => window.print()}
            >
              <Printer className="h-4 w-4" />
              {isBn ? "প্রিন্ট / PDF" : "Print / PDF"}
            </Button>
          </div>
        </div>
      </Card>

      {/* Printable Official Statement Sheet */}
      <article className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] print:rounded-none print:border-0 print:bg-white print:text-slate-900 print:shadow-none dark:border-[#1F2937] dark:bg-[#151A25]">
        {/* Branded Header */}
        <div className="border-b-2 border-[#2E2A85] bg-[#F6F5FD] p-4 sm:px-6 sm:py-5 print:bg-white print:px-2 print:py-4 dark:border-[#4F46E5] dark:bg-[#4F46E5]/8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#2E2A85]/20 bg-white p-0.5">
                <Image
                  src="/logo.png"
                  alt={displayGroupName}
                  width={52}
                  height={52}
                  className="h-full w-full object-contain"
                  priority
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-[17px] font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white print:text-slate-900">
                  {displayGroupName}
                </h2>
                <p className="text-xs font-medium text-[#2E2A85] dark:text-[#A5B4FC] print:text-[#2E2A85]">
                  {isBn
                    ? "মাসিক জমা ও তহবিলের হিসাব বিবরণী"
                    : "Monthly deposit & fund statement"}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <span className="inline-block rounded-full bg-[#2E2A85] px-3 py-1 text-xs font-bold text-white dark:bg-[#4F46E5] print:bg-[#2E2A85] print:text-white">
                {periodLabel}
              </span>
              <p className="mt-1.5 text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400 print:text-slate-500">
                {isBn
                  ? `সময়কাল শেষ: ${formatDhakaDate(statement.monthEnd, lang)} · তৈরি: ${formatDhakaDate(generatedDate, lang)}`
                  : `Period ends: ${formatDhakaDate(statement.monthEnd)} · Generated: ${formatDhakaDate(generatedDate)}`}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-4 sm:p-6 print:space-y-4 print:px-2 print:py-4">
          {/* 4 Summary Tiles */}
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-100 p-3 dark:bg-[#1B2130] print:border print:border-slate-200 print:bg-slate-50">
              <p className="text-[11.5px] leading-tight text-slate-500 dark:text-slate-400 print:text-slate-500">
                {isBn ? "পূর্বের মোট জমা" : "Previous total"}
              </p>
              <p className="mt-1 text-[18px] font-bold text-slate-900 tabular-nums dark:text-white print:text-slate-900">
                {formatBdt(statement.previousTotalPoisha, { locale: lang })}
              </p>
            </div>

            <div className="rounded-xl bg-[#F1F0FB] p-3 ring-1 ring-[#2E2A85]/10 dark:bg-[#4F46E5]/10 dark:ring-[#4F46E5]/30 print:border print:border-[#2E2A85]/20 print:bg-[#F1F0FB]">
              <p className="text-[11.5px] leading-tight text-slate-500 dark:text-slate-400 print:text-[#2E2A85]">
                {isBn
                  ? `চলতি মাস (${monthOnlyLabel})`
                  : `This month (${monthOnlyLabel})`}
              </p>
              <p className="mt-1 text-[18px] font-bold text-[#2E2A85] tabular-nums dark:text-[#A5B4FC] print:text-[#2E2A85]">
                {formatBdt(statement.thisMonthTotalPoisha, { locale: lang })}
              </p>
            </div>

            <div className="rounded-xl bg-slate-100 p-3 dark:bg-[#1B2130] print:border print:border-slate-200 print:bg-slate-50">
              <p className="text-[11.5px] leading-tight text-slate-500 dark:text-slate-400 print:text-slate-500">
                {isBn ? "সর্বমোট জমা" : "Grand total"}
              </p>
              <p className="mt-1 text-[18px] font-bold text-slate-900 tabular-nums dark:text-white print:text-slate-900">
                {formatBdt(statement.grandTotalDepositedPoisha, { locale: lang })}
              </p>
            </div>

            <div className="rounded-xl bg-[#2E2A85] p-3 text-white dark:bg-[#4F46E5] dark:shadow-[0_0_24px_-8px_rgba(79,70,229,0.9)] print:bg-[#2E2A85] print:text-white">
              <p className="text-[11.5px] leading-tight text-indigo-100">
                {isBn ? "নিট যাচাইকৃত তহবিল" : "Net verified fund"}
              </p>
              <p className="mt-1 text-[18px] font-bold text-white tabular-nums">
                {formatBdt(statement.netVerifiedBalancePoisha, { locale: lang })}
              </p>
            </div>
          </div>

          {/* Mobile Screen Member Breakdown Cards */}
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100 sm:hidden print:hidden dark:divide-[#1F2937] dark:border-[#1F2937]">
            {statement.rows.length === 0 ? (
              <p className="p-4 text-center text-sm text-slate-500 dark:text-slate-400">
                {isBn
                  ? "এই সময়কালে কোনো সক্রিয় সদস্য বা অনুমোদিত জমা নেই।"
                  : "No active members or approved deposits recorded for this period."}
              </p>
            ) : (
              statement.rows.map((row) => (
                <div key={row.memberId} className="px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-[13.5px] font-bold text-slate-900 dark:text-white">
                      <span className="mr-1 font-semibold text-slate-400 tabular-nums">
                        {formatLocalizedNumber(
                          String(row.serial).padStart(2, "0"),
                          lang
                        )}
                        .
                      </span>
                      {row.fullName}
                    </p>
                    <span className="shrink-0 text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400">
                      {row.depositDates.length > 0
                        ? row.depositDates
                            .map((d) => formatDhakaDate(d, lang))
                            .join(", ")
                        : "—"}
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-3 gap-2 text-[11.5px] tabular-nums">
                    <div>
                      <p className="text-slate-400 dark:text-slate-500">
                        {isBn ? "পূর্বের জমা" : "Previous"}
                      </p>
                      <p className="font-semibold text-slate-600 dark:text-slate-300">
                        {row.previousPoisha > 0
                          ? formatBdt(row.previousPoisha, { locale: lang })
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 dark:text-slate-500">
                        {isBn ? "চলতি মাস" : "This month"}
                      </p>
                      <p className="font-semibold text-[#2E2A85] dark:text-[#A5B4FC]">
                        {row.thisMonthPoisha > 0
                          ? formatBdt(row.thisMonthPoisha, { locale: lang })
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 dark:text-slate-500">
                        {isBn ? "মোট" : "Total"}
                      </p>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {formatBdt(row.totalPoisha, { locale: lang })}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop & Print Official Table */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200/80 sm:block print:block print:border-slate-200 dark:border-[#1F2937]">
            <table className="min-w-full divide-y divide-slate-100 text-left text-xs sm:text-[13.5px] print:divide-slate-200 print:text-xs dark:divide-[#1F2937]">
              <thead>
                <tr className="bg-slate-50 text-slate-600 print:bg-slate-100 print:text-slate-700 dark:bg-[#0F131C] dark:text-slate-300">
                  <th className="w-12 px-3 py-2.5 text-center font-bold uppercase tracking-wider">
                    {isBn ? "ক্র." : "Sl."}
                  </th>
                  <th className="px-3 py-2.5 font-bold uppercase tracking-wider">
                    {isBn ? "সদস্যের নাম" : "Member Name"}
                  </th>
                  <th className="px-3 py-2.5 text-right font-bold uppercase tracking-wider">
                    {isBn ? "পূর্বের জমা" : "Previous"}
                  </th>
                  <th className="px-3 py-2.5 text-right font-bold uppercase tracking-wider">
                    {isBn ? "চলতি মাস" : "This Month"}
                  </th>
                  <th className="px-3 py-2.5 text-right font-bold uppercase tracking-wider">
                    {isBn ? "মোট জমা" : "Total"}
                  </th>
                  <th className="px-3 py-2.5 text-right font-bold uppercase tracking-wider">
                    {isBn ? "জমার তারিখ" : "Deposit Date"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white print:divide-slate-200 print:bg-white dark:divide-[#1F2937] dark:bg-[#151A25]">
                {statement.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-6 text-center text-slate-500 dark:text-slate-400"
                    >
                      {isBn
                        ? "এই সময়কালে কোনো সক্রিয় সদস্য বা অনুমোদিত জমা নেই।"
                        : "No active members or approved deposits recorded for this period."}
                    </td>
                  </tr>
                ) : (
                  statement.rows.map((row) => (
                    <tr key={row.memberId}>
                      <td className="px-3 py-2.5 text-center font-medium text-slate-400 tabular-nums dark:text-slate-500 print:text-slate-500">
                        {formatLocalizedNumber(
                          String(row.serial).padStart(2, "0"),
                          lang
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-white print:text-slate-900">
                        {row.fullName}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-600 tabular-nums dark:text-slate-300 print:text-slate-700">
                        {row.previousPoisha > 0
                          ? formatBdt(row.previousPoisha, { locale: lang })
                          : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-[#2E2A85] tabular-nums dark:text-[#A5B4FC] print:text-[#2E2A85]">
                        {row.thisMonthPoisha > 0
                          ? formatBdt(row.thisMonthPoisha, { locale: lang })
                          : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-slate-900 tabular-nums dark:text-white print:text-slate-900">
                        {formatBdt(row.totalPoisha, { locale: lang })}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-500 tabular-nums dark:text-slate-400 print:text-slate-600">
                        {row.depositDates.length > 0
                          ? row.depositDates
                              .map((d) => formatDhakaDate(d, lang))
                              .join(", ")
                          : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#2E2A85] bg-[#F1F0FB] font-bold text-slate-900 print:bg-[#F1F0FB] print:text-slate-900 dark:border-[#4F46E5] dark:bg-[#4F46E5]/12 dark:text-white">
                  <td colSpan={2} className="px-3 py-2.5 text-right uppercase">
                    {isBn ? "সর্বমোট" : "Grand Total"}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {formatBdt(statement.previousTotalPoisha, { locale: lang })}
                  </td>
                  <td className="px-3 py-2.5 text-right text-[#2E2A85] tabular-nums dark:text-[#A5B4FC] print:text-[#2E2A85]">
                    {formatBdt(statement.thisMonthTotalPoisha, { locale: lang })}
                  </td>
                  <td className="px-3 py-2.5 text-right text-[#2E2A85] tabular-nums dark:text-[#C7D2FE] print:text-[#2E2A85]">
                    {formatBdt(statement.grandTotalDepositedPoisha, {
                      locale: lang,
                    })}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs font-medium text-slate-500 dark:text-slate-400 print:text-slate-500">
                    {isBn
                      ? `${formatLocalizedNumber(statement.rows.length, lang)} জন সদস্য`
                      : `${statement.rows.length} members`}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Expenses Summary */}
          {statement.totalExpensesUpToEndPoisha > 0 ? (
            <div className="flex flex-col gap-1 rounded-xl border border-slate-200/70 bg-slate-50 px-4 py-3 text-xs text-slate-700 sm:flex-row sm:items-center sm:justify-between print:border-slate-200 print:bg-slate-50 print:text-slate-700 dark:border-[#1F2937] dark:bg-[#0F131C] dark:text-slate-300">
              <span>
                {isBn
                  ? "নিট সোসাইটি খরচ — চলতি মাস: "
                  : "Net Society Expenses — This Month: "}
                <strong className="text-rose-500 tabular-nums print:text-rose-700">
                  {formatBdt(statement.thisMonthExpensesPoisha, { locale: lang })}
                </strong>{" "}
                · {isBn ? "মোট: " : "Cumulative: "}
                <strong className="text-rose-500 tabular-nums print:text-rose-700">
                  {formatBdt(statement.totalExpensesUpToEndPoisha, {
                    locale: lang,
                  })}
                </strong>
              </span>
              <span>
                {isBn ? "নিট যাচাইকৃত ব্যালেন্স: " : "Net Verified Balance: "}
                <strong className="text-[#2E2A85] tabular-nums dark:text-[#A5B4FC] print:text-[#2E2A85]">
                  {formatBdt(statement.netVerifiedBalancePoisha, {
                    locale: lang,
                  })}
                </strong>
              </span>
            </div>
          ) : null}

          {/* Amount In Words Box */}
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-4 py-3 text-xs sm:text-[13.5px] print:border-slate-200 print:bg-slate-50/60 print:text-xs dark:border-[#1F2937] dark:bg-[#0F131C]">
            <p className="text-slate-700 dark:text-slate-300 print:text-slate-700">
              <span className="font-bold text-slate-900 dark:text-white print:text-slate-900">
                {isBn ? "চলতি মাসের সংগ্রহ (কথায়):" : "Monthly Collection (In Words):"}
              </span>{" "}
              {toWords(statement.thisMonthTotalPoisha)}
            </p>
            <p className="mt-1 text-slate-700 dark:text-slate-300 print:text-slate-700">
              <span className="font-bold text-slate-900 dark:text-white print:text-slate-900">
                {isBn
                  ? "সর্বমোট জমা (কথায়):"
                  : "Total Cumulative Deposits (In Words):"}
              </span>{" "}
              {toWords(statement.grandTotalDepositedPoisha)}
            </p>
          </div>

          {/* Official 3-Column Signature Block */}
          <div className="grid grid-cols-3 gap-4 pt-10 text-center text-xs text-slate-700 print:pt-12 dark:text-slate-300 print:text-slate-700">
            <div>
              <div className="mx-auto mb-1.5 w-36 border-t border-slate-400 pt-1.5 font-bold text-slate-900 dark:text-white print:text-slate-900">
                {isBn ? "সভাপতি" : "President"}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 print:text-slate-500">
                {displayGroupName}
              </p>
            </div>
            <div>
              <div className="mx-auto mb-1.5 w-36 border-t border-slate-400 pt-1.5 font-bold text-slate-900 dark:text-white print:text-slate-900">
                {isBn ? "সাধারণ সম্পাদক" : "General Secretary"}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 print:text-slate-500">
                {displayGroupName}
              </p>
            </div>
            <div>
              <div className="mx-auto mb-1.5 w-36 border-t border-slate-400 pt-1.5 font-bold text-slate-900 dark:text-white print:text-slate-900">
                {isBn ? "কোষাধ্যক্ষ" : "Treasurer"}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 print:text-slate-500">
                {displayGroupName}
              </p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
