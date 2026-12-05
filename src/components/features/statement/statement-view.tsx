"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { formatDhakaDate, formatMonthLabel } from "@/lib/finance/dates";
import { formatBdt } from "@/lib/finance/money";
import { poishaToEnglishWords } from "@/lib/finance/words";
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
  const [year, setYear] = React.useState(statement.year);
  const [month, setMonth] = React.useState(statement.month);

  function navigatePeriod(nextYear: number, nextMonth: number) {
    setYear(nextYear);
    setMonth(nextMonth);
    router.push(`/statement?year=${nextYear}&month=${nextMonth}`);
  }

  const periodLabel = formatMonthLabel(statement.year, statement.month);

  return (
    <div className="space-y-5">
      {/* Controls Bar (hidden when printing) */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Official Monthly Statement
          </h1>
          <p className="text-xs text-slate-500">
            Verified deposits &amp; cumulative balances as of{" "}
            {formatDhakaDate(statement.monthEnd)}.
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
                {formatMonthLabel(year, m).split(" ")[0]}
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
                {y}
              </option>
            ))}
          </Select>

          <Button
            size="sm"
            className="h-9 shrink-0 whitespace-nowrap"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </Button>
        </div>
      </div>

      {/* Printable Official Statement Sheet */}
      <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs print:rounded-none print:border-0 print:shadow-none">
        {/* Branded Emerald Header */}
        <div className="border-b-2 border-emerald-700 bg-linear-to-r from-emerald-50 via-white to-slate-50 px-6 py-5 print:px-2 print:py-4">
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
                <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  {groupName}
                </h2>
                <p className="text-xs font-medium text-emerald-800">
                  Monthly Deposits &amp; Fund Statement
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <span className="inline-block rounded-full bg-emerald-700 px-3 py-1 text-xs font-semibold text-white">
                {periodLabel}
              </span>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Period End: {formatDhakaDate(statement.monthEnd)} · Generated:{" "}
                {formatDhakaDate(generatedDate)}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6 print:space-y-4 print:px-2 print:py-4">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Previous Total
              </p>
              <p className="mt-1 text-base font-bold text-slate-900 tabular-nums sm:text-lg">
                {formatBdt(statement.previousTotalPoisha)}
              </p>
            </div>

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                This Month ({periodLabel.split(" ")[0]})
              </p>
              <p className="mt-1 text-base font-bold text-emerald-800 tabular-nums sm:text-lg">
                {formatBdt(statement.thisMonthTotalPoisha)}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Total Deposited
              </p>
              <p className="mt-1 text-base font-bold text-slate-900 tabular-nums sm:text-lg">
                {formatBdt(statement.grandTotalDepositedPoisha)}
              </p>
            </div>

            <div className="rounded-lg border border-emerald-700/20 bg-emerald-700 p-3 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
                Net Verified Fund
              </p>
              <p className="mt-1 text-base font-bold tabular-nums sm:text-lg">
                {formatBdt(statement.netVerifiedBalancePoisha)}
              </p>
            </div>
          </div>

          {/* Mobile Screen Cards (hidden on sm+ and hidden when printing) */}
          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 sm:hidden print:hidden">
            {statement.rows.length === 0 ? (
              <p className="p-4 text-center text-sm text-slate-500">
                No active members or approved deposits recorded for this period.
              </p>
            ) : (
              statement.rows.map((row) => (
                <div key={row.memberId} className="space-y-2 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900">
                      <span className="mr-1.5 text-xs text-slate-400">
                        {String(row.serial).padStart(2, "0")}.
                      </span>
                      {row.fullName}
                    </p>
                    <span className="text-xs text-slate-500">
                      {row.depositDates.length > 0
                        ? row.depositDates.map(formatDhakaDate).join(", ")
                        : "—"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="block text-slate-400">Previous</span>
                      <span className="font-medium tabular-nums">
                        {row.previousPoisha > 0
                          ? formatBdt(row.previousPoisha)
                          : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">This Month</span>
                      <span className="font-semibold text-emerald-800 tabular-nums">
                        {row.thisMonthPoisha > 0
                          ? formatBdt(row.thisMonthPoisha)
                          : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Total</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {formatBdt(row.totalPoisha)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop & Print Official Table */}
          <div className="hidden overflow-x-auto rounded-lg border border-slate-200 sm:block print:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm print:text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="w-12 px-3 py-2.5 text-center font-semibold uppercase tracking-wider">
                    Sl.
                  </th>
                  <th className="px-3 py-2.5 font-semibold uppercase tracking-wider">
                    Member Name
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold uppercase tracking-wider">
                    Previous Deposit
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold uppercase tracking-wider">
                    This Month
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold uppercase tracking-wider">
                    Total Deposited
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold uppercase tracking-wider">
                    Deposit Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {statement.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-6 text-center text-slate-500"
                    >
                      No active members or approved deposits recorded for this
                      period.
                    </td>
                  </tr>
                ) : (
                  statement.rows.map((row) => (
                    <tr key={row.memberId}>
                      <td className="px-3 py-2 text-center font-medium text-slate-500 tabular-nums">
                        {String(row.serial).padStart(2, "0")}
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-900">
                        {row.fullName}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-700 tabular-nums">
                        {row.previousPoisha > 0
                          ? formatBdt(row.previousPoisha)
                          : "—"}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-emerald-800 tabular-nums">
                        {row.thisMonthPoisha > 0
                          ? formatBdt(row.thisMonthPoisha)
                          : "—"}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-900 tabular-nums">
                        {formatBdt(row.totalPoisha)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right text-slate-600">
                        {row.depositDates.length > 0
                          ? row.depositDates.map(formatDhakaDate).join(", ")
                          : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-emerald-700 bg-emerald-50/80 font-bold text-slate-900">
                  <td colSpan={2} className="px-3 py-2.5 text-right uppercase">
                    Grand Total
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {formatBdt(statement.previousTotalPoisha)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-emerald-800 tabular-nums">
                    {formatBdt(statement.thisMonthTotalPoisha)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-emerald-900 tabular-nums">
                    {formatBdt(statement.grandTotalDepositedPoisha)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">
                    {statement.rows.length} members
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Expenses Summary (shown when expenses exist) */}
          {statement.totalExpensesUpToEndPoisha > 0 ? (
            <div className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Net Society Expenses — This Month:{" "}
                <strong className="text-rose-700 tabular-nums">
                  {formatBdt(statement.thisMonthExpensesPoisha)}
                </strong>{" "}
                · Cumulative:{" "}
                <strong className="text-rose-700 tabular-nums">
                  {formatBdt(statement.totalExpensesUpToEndPoisha)}
                </strong>
              </span>
              <span>
                Net Verified Balance:{" "}
                <strong className="text-emerald-800 tabular-nums">
                  {formatBdt(statement.netVerifiedBalancePoisha)}
                </strong>
              </span>
            </div>
          ) : null}

          {/* In Words Box */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3 text-xs sm:text-sm print:text-xs">
            <p className="text-slate-700">
              <span className="font-semibold text-slate-900">
                Monthly Collection (In Words):
              </span>{" "}
              {poishaToEnglishWords(statement.thisMonthTotalPoisha)}
            </p>
            <p className="mt-1 text-slate-700">
              <span className="font-semibold text-slate-900">
                Total Cumulative Deposits (In Words):
              </span>{" "}
              {poishaToEnglishWords(statement.grandTotalDepositedPoisha)}
            </p>
          </div>

          {/* Official 3-Column Signature Block */}
          <div className="grid grid-cols-3 gap-4 pt-10 text-center text-xs text-slate-700 print:pt-12">
            <div>
              <div className="mx-auto mb-1.5 w-36 border-t border-slate-400 pt-1.5 font-semibold text-slate-900">
                President
              </div>
              <p className="text-[11px] text-slate-500">{groupName}</p>
            </div>
            <div>
              <div className="mx-auto mb-1.5 w-36 border-t border-slate-400 pt-1.5 font-semibold text-slate-900">
                Secretary
              </div>
              <p className="text-[11px] text-slate-500">{groupName}</p>
            </div>
            <div>
              <div className="mx-auto mb-1.5 w-36 border-t border-slate-400 pt-1.5 font-semibold text-slate-900">
                Treasurer
              </div>
              <p className="text-[11px] text-slate-500">{groupName}</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
