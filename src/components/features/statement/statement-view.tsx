"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Button } from "@/components/ui/button";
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
    <div className="space-y-5">
      {/* Controls Bar (hidden when printing) */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between print:hidden dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {isBn ? "অফিশিয়াল মাসিক হিসাব বিবরণী" : "Official Monthly Statement"}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isBn
              ? `${formatDhakaDate(statement.monthEnd, lang)} পর্যন্ত যাচাইকৃত জমা ও ক্রমবর্ধমান ব্যালেন্স।`
              : `Verified deposits & cumulative balances as of ${formatDhakaDate(statement.monthEnd)}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap shrink-0">
          <Select
            aria-label="Statement month"
            value={month}
            onChange={(e) => navigatePeriod(year, Number(e.target.value))}
            className="h-9 w-[136px]"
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
            className="h-9 w-[92px]"
          >
            {statement.availableYears.map((y) => (
              <option key={y} value={y}>
                {formatLocalizedNumber(y, lang)}
              </option>
            ))}
          </Select>

          <Button
            size="sm"
            className="h-9 shrink-0 whitespace-nowrap"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            {isBn ? "প্রিন্ট / PDF সেভ" : "Print / Save PDF"}
          </Button>
        </div>
      </div>

      {/* Printable Official Statement Sheet */}
      <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs print:rounded-none print:border-0 print:bg-white print:text-slate-900 print:shadow-none dark:border-slate-800 dark:bg-slate-900">
        {/* Branded Emerald Header */}
        <div className="border-b-2 border-emerald-700 bg-linear-to-r from-emerald-50 via-white to-slate-50 px-6 py-5 print:bg-white print:px-2 print:py-4 dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-900">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-emerald-200 bg-white p-0.5">
                <Image
                  src="/logo.png"
                  alt={displayGroupName}
                  width={56}
                  height={56}
                  className="h-full w-full object-contain"
                  priority
                />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-100 print:text-slate-900">
                  {displayGroupName}
                </h2>
                <p className="text-xs font-medium text-emerald-800 dark:text-emerald-400 print:text-emerald-800">
                  {isBn
                    ? "মাসিক জমা ও তহবিলের হিসাব বিবরণী"
                    : "Monthly Deposits & Fund Statement"}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <span className="inline-block rounded-full bg-emerald-700 px-3 py-1 text-xs font-semibold text-white">
                {periodLabel}
              </span>
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 print:text-slate-500">
                {isBn
                  ? `সময়কাল শেষ: ${formatDhakaDate(statement.monthEnd, lang)} · তৈরি: ${formatDhakaDate(generatedDate, lang)}`
                  : `Period End: ${formatDhakaDate(statement.monthEnd)} · Generated: ${formatDhakaDate(generatedDate)}`}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6 print:space-y-4 print:px-2 print:py-4">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/60 print:border-slate-200 print:bg-slate-50/70">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 print:text-slate-500">
                {isBn ? "পূর্বের মোট জমা" : "Previous Total"}
              </p>
              <p className="mt-1 text-base font-bold text-slate-900 tabular-nums sm:text-lg dark:text-slate-100 print:text-slate-900">
                {formatBdt(statement.previousTotalPoisha, { locale: lang })}
              </p>
            </div>

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-800/60 dark:bg-emerald-950/40 print:border-emerald-200 print:bg-emerald-50/70">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 print:text-emerald-800">
                {isBn ? `চলতি মাস (${monthOnlyLabel})` : `This Month (${monthOnlyLabel})`}
              </p>
              <p className="mt-1 text-base font-bold text-emerald-800 tabular-nums sm:text-lg dark:text-emerald-300 print:text-emerald-800">
                {formatBdt(statement.thisMonthTotalPoisha, { locale: lang })}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/60 print:border-slate-200 print:bg-slate-50/70">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 print:text-slate-500">
                {isBn ? "সর্বমোট জমা" : "Total Deposited"}
              </p>
              <p className="mt-1 text-base font-bold text-slate-900 tabular-nums sm:text-lg dark:text-slate-100 print:text-slate-900">
                {formatBdt(statement.grandTotalDepositedPoisha, { locale: lang })}
              </p>
            </div>

            <div className="rounded-lg border border-emerald-700/20 bg-emerald-700 p-3 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
                {isBn ? "নিট যাচাইকৃত তহবিল" : "Net Verified Fund"}
              </p>
              <p className="mt-1 text-base font-bold tabular-nums sm:text-lg">
                {formatBdt(statement.netVerifiedBalancePoisha, { locale: lang })}
              </p>
            </div>
          </div>

          {/* Mobile Screen Cards */}
          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 sm:hidden print:hidden dark:divide-slate-800 dark:border-slate-800">
            {statement.rows.length === 0 ? (
              <p className="p-4 text-center text-sm text-slate-500 dark:text-slate-400">
                {isBn
                  ? "এই সময়কালে কোনো সক্রিয় সদস্য বা অনুমোদিত জমা নেই।"
                  : "No active members or approved deposits recorded for this period."}
              </p>
            ) : (
              statement.rows.map((row) => (
                <div key={row.memberId} className="space-y-2 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      <span className="mr-1.5 text-xs text-slate-400">
                        {formatLocalizedNumber(String(row.serial).padStart(2, "0"), lang)}.
                      </span>
                      {row.fullName}
                    </p>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {row.depositDates.length > 0
                        ? row.depositDates.map((d) => formatDhakaDate(d, lang)).join(", ")
                        : "—"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="block text-slate-400">
                        {isBn ? "পূর্বের জমা" : "Previous"}
                      </span>
                      <span className="font-medium tabular-nums">
                        {row.previousPoisha > 0
                          ? formatBdt(row.previousPoisha, { locale: lang })
                          : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">
                        {isBn ? "চলতি মাস" : "This Month"}
                      </span>
                      <span className="font-semibold text-emerald-800 tabular-nums dark:text-emerald-400">
                        {row.thisMonthPoisha > 0
                          ? formatBdt(row.thisMonthPoisha, { locale: lang })
                          : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">
                        {isBn ? "মোট" : "Total"}
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                        {formatBdt(row.totalPoisha, { locale: lang })}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop & Print Official Table */}
          <div className="hidden overflow-x-auto rounded-lg border border-slate-200 sm:block print:block print:border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm print:divide-slate-200 print:text-xs dark:divide-slate-800">
              <thead>
                <tr className="bg-slate-100 text-slate-700 print:bg-slate-100 print:text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <th className="w-12 px-3 py-2.5 text-center font-semibold uppercase tracking-wider">
                    {isBn ? "ক্র." : "Sl."}
                  </th>
                  <th className="px-3 py-2.5 font-semibold uppercase tracking-wider">
                    {isBn ? "সদস্যের নাম" : "Member Name"}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold uppercase tracking-wider">
                    {isBn ? "পূর্বের জমা" : "Previous Deposit"}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold uppercase tracking-wider">
                    {isBn ? "চলতি মাস" : "This Month"}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold uppercase tracking-wider">
                    {isBn ? "মোট জমা" : "Total Deposited"}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold uppercase tracking-wider">
                    {isBn ? "জমার তারিখ" : "Deposit Date"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white print:divide-slate-200 print:bg-white dark:divide-slate-800 dark:bg-slate-900">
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
                      <td className="px-3 py-2 text-center font-medium text-slate-500 tabular-nums dark:text-slate-400 print:text-slate-500">
                        {formatLocalizedNumber(
                          String(row.serial).padStart(2, "0"),
                          lang
                        )}
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100 print:text-slate-900">
                        {row.fullName}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-700 tabular-nums dark:text-slate-300 print:text-slate-700">
                        {row.previousPoisha > 0
                          ? formatBdt(row.previousPoisha, { locale: lang })
                          : "—"}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-emerald-800 tabular-nums dark:text-emerald-400 print:text-emerald-800">
                        {row.thisMonthPoisha > 0
                          ? formatBdt(row.thisMonthPoisha, { locale: lang })
                          : "—"}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-900 tabular-nums dark:text-slate-100 print:text-slate-900">
                        {formatBdt(row.totalPoisha, { locale: lang })}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right text-slate-600 dark:text-slate-400 print:text-slate-600">
                        {row.depositDates.length > 0
                          ? row.depositDates.map((d) => formatDhakaDate(d, lang)).join(", ")
                          : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-emerald-700 bg-emerald-50/80 font-bold text-slate-900 print:bg-emerald-50/80 print:text-slate-900 dark:bg-emerald-950/40 dark:text-slate-100">
                  <td colSpan={2} className="px-3 py-2.5 text-right uppercase">
                    {isBn ? "সর্বমোট" : "Grand Total"}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {formatBdt(statement.previousTotalPoisha, { locale: lang })}
                  </td>
                  <td className="px-3 py-2.5 text-right text-emerald-800 tabular-nums dark:text-emerald-400 print:text-emerald-800">
                    {formatBdt(statement.thisMonthTotalPoisha, { locale: lang })}
                  </td>
                  <td className="px-3 py-2.5 text-right text-emerald-900 tabular-nums dark:text-emerald-300 print:text-emerald-900">
                    {formatBdt(statement.grandTotalDepositedPoisha, { locale: lang })}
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
            <div className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 sm:flex-row sm:items-center sm:justify-between print:border-slate-200 print:bg-slate-50 print:text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
              <span>
                {isBn ? "নিট সোসাইটি খরচ — চলতি মাস: " : "Net Society Expenses — This Month: "}
                <strong className="text-rose-700 tabular-nums dark:text-rose-400 print:text-rose-700">
                  {formatBdt(statement.thisMonthExpensesPoisha, { locale: lang })}
                </strong>{" "}
                · {isBn ? "মোট: " : "Cumulative: "}
                <strong className="text-rose-700 tabular-nums dark:text-rose-400 print:text-rose-700">
                  {formatBdt(statement.totalExpensesUpToEndPoisha, { locale: lang })}
                </strong>
              </span>
              <span>
                {isBn ? "নিট যাচাইকৃত ব্যালেন্স: " : "Net Verified Balance: "}
                <strong className="text-emerald-800 tabular-nums dark:text-emerald-400 print:text-emerald-800">
                  {formatBdt(statement.netVerifiedBalancePoisha, { locale: lang })}
                </strong>
              </span>
            </div>
          ) : null}

          {/* In Words Box */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3 text-xs sm:text-sm print:border-slate-200 print:bg-slate-50/60 print:text-xs dark:border-slate-800 dark:bg-slate-800/60">
            <p className="text-slate-700 dark:text-slate-300 print:text-slate-700">
              <span className="font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                {isBn ? "চলতি মাসের সংগ্রহ (কথায়):" : "Monthly Collection (In Words):"}
              </span>{" "}
              {toWords(statement.thisMonthTotalPoisha)}
            </p>
            <p className="mt-1 text-slate-700 dark:text-slate-300 print:text-slate-700">
              <span className="font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                {isBn ? "সর্বমোট জমা (কথায়):" : "Total Cumulative Deposits (In Words):"}
              </span>{" "}
              {toWords(statement.grandTotalDepositedPoisha)}
            </p>
          </div>

          {/* Official 3-Column Signature Block */}
          <div className="grid grid-cols-3 gap-4 pt-10 text-center text-xs text-slate-700 print:pt-12 dark:text-slate-300 print:text-slate-700">
            <div>
              <div className="mx-auto mb-1.5 w-36 border-t border-slate-400 pt-1.5 font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                {isBn ? "সভাপতি" : "President"}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 print:text-slate-500">
                {displayGroupName}
              </p>
            </div>
            <div>
              <div className="mx-auto mb-1.5 w-36 border-t border-slate-400 pt-1.5 font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                {isBn ? "সাধারণ সম্পাদক" : "Secretary"}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 print:text-slate-500">
                {displayGroupName}
              </p>
            </div>
            <div>
              <div className="mx-auto mb-1.5 w-36 border-t border-slate-400 pt-1.5 font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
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
