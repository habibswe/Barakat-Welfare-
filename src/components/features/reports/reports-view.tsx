"use client";

import * as React from "react";
import { Download } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TableContainer, Td, Th } from "@/components/ui/table";
import {
  formatBdt,
  formatLocalizedNumber,
  poishaToDecimalString,
} from "@/lib/finance/money";

export interface MonthlyCashflowPoint {
  periodKey: string;
  label: string;
  depositsBdt: number;
  expensesBdt: number;
  depositsPoisha: number;
  expensesPoisha: number;
  netPoisha: number;
}

export interface MemberReportRow {
  memberName: string;
  email: string;
  paidMonths: number;
  partialMonths: number;
  pendingMonths: number;
  overdueMonths: number;
  totalAllocatedPoisha: number;
}

export function ReportsView({
  monthlySeries,
  memberRows,
}: {
  monthlySeries: MonthlyCashflowPoint[];
  memberRows: MemberReportRow[];
}) {
  const { lang, theme } = usePreferences();
  const isBn = lang === "bn";
  const isDark = theme === "dark";

  function exportCsv() {
    const headers = [
      "Member Name",
      "Email",
      "Paid Months",
      "Partial Months",
      "Pending Months",
      "Overdue Months",
      "Total Approved Allocated (BDT)",
    ];
    const lines = [
      headers.join(","),
      ...memberRows.map((row) =>
        [
          `"${row.memberName.replace(/"/g, '""')}"`,
          `"${row.email.replace(/"/g, '""')}"`,
          row.paidMonths,
          row.partialMonths,
          row.pendingMonths,
          row.overdueMonths,
          poishaToDecimalString(row.totalAllocatedPoisha),
        ].join(",")
      ),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "barakat-welfare-contribution-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {isBn
              ? "মাসিক যাচাইকৃত আয় বনাম খরচ"
              : "Monthly Verified Inflows vs. Outflows"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "অপরিবর্তনীয় লেজার এন্ট্রি (অনুমোদিত জমা এবং নিট খরচ) থেকে হিসাবকৃত।"
              : "Derived strictly from immutable ledger entries (approved deposits and net posted expenses)."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {monthlySeries.length === 0 ? (
            <EmptyState
              title={isBn ? "এখনো কোনো ক্যাশফ্লো তথ্য নেই" : "No cashflow data yet"}
              description={
                isBn
                  ? "অনুমোদিত জমা ও খরচ এন্ট্রি হলে এখানে মাসিক চার্ট দেখাবে।"
                  : "Approved deposits and posted expenses will populate this monthly comparison."
              }
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? "#1F2937" : "#e2e8f0"}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: isDark ? "#94a3b8" : "#475569" }}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: isDark ? "#94a3b8" : "#475569" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? "#151A25" : "#ffffff",
                      borderColor: isDark ? "#1F2937" : "#e2e8f0",
                      borderRadius: "12px",
                      color: isDark ? "#f8fafc" : "#0f172a",
                    }}
                  />
                  <Bar
                    dataKey="depositsBdt"
                    name={isBn ? "অনুমোদিত জমা (৳)" : "Approved Deposits (৳)"}
                    fill={isDark ? "#4F46E5" : "#2E2A85"}
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="expensesBdt"
                    name={isBn ? "নিট খরচ (৳)" : "Net Expenses (৳)"}
                    fill="#F43F5E"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              {isBn
                ? "সদস্যদের চাঁদা পরিশোধের সারসংক্ষেপ"
                : "Member Contribution Compliance Summary"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "প্রতিটি সদস্যের সকল মাসের চাঁদার সমন্বিত হিসাব।"
                : "Aggregated across all recorded monthly obligations per member."}
            </CardDescription>
          </div>
          <Button
            variant="secondary"
            size="sm"
            pill
            onClick={exportCsv}
            disabled={memberRows.length === 0}
          >
            <Download className="h-4 w-4" />
            {isBn ? "CSV ডাউনলোড" : "Export CSV"}
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {memberRows.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title={isBn ? "কোনো চাঁদার রেকর্ড নেই" : "No contribution records yet"}
                description={
                  isBn
                    ? "মাসিক চাঁদা তৈরি হলে সদস্যদের সারসংক্ষেপ এখানে দেখাবে।"
                    : "Member compliance summaries appear once monthly obligations are generated."
                }
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100 sm:hidden dark:divide-[#1F2937]">
                {memberRows.map((row) => (
                  <div key={row.email} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {row.memberName}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {row.email.endsWith("@member.barakat.local")
                            ? isBn
                              ? "ইউজারনেম লগইন"
                              : "Username login"
                            : row.email}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                        {formatBdt(row.totalAllocatedPoisha, { locale: lang })}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-100 p-2 text-center text-[11px] dark:bg-[#1B2130]">
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">
                          {isBn ? "পরিশোধিত" : "Paid"}
                        </p>
                        <p className="font-bold text-emerald-500 tabular-nums">
                          {formatLocalizedNumber(row.paidMonths, lang)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">
                          {isBn ? "আংশিক" : "Partial"}
                        </p>
                        <p className="font-bold text-sky-500 tabular-nums">
                          {formatLocalizedNumber(row.partialMonths, lang)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">
                          {isBn ? "অপেক্ষমাণ" : "Pending"}
                        </p>
                        <p className="font-bold text-amber-500 tabular-nums">
                          {formatLocalizedNumber(row.pendingMonths, lang)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">
                          {isBn ? "বকেয়া" : "Overdue"}
                        </p>
                        <p className="font-bold text-orange-600 tabular-nums dark:text-orange-400">
                          {formatLocalizedNumber(row.overdueMonths, lang)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>{isBn ? "সদস্য" : "Member"}</Th>
                      <Th className="text-right">{isBn ? "পরিশোধিত" : "Paid"}</Th>
                      <Th className="text-right">{isBn ? "আংশিক" : "Partial"}</Th>
                      <Th className="text-right">{isBn ? "অপেক্ষমাণ" : "Pending"}</Th>
                      <Th className="text-right">{isBn ? "বকেয়া" : "Overdue"}</Th>
                      <Th className="text-right">{isBn ? "মোট বরাদ্দ" : "Total Allocated"}</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-[#1F2937] dark:bg-[#151A25]">
                    {memberRows.map((row) => (
                      <tr key={row.email}>
                        <Td>
                          <div className="font-bold text-slate-900 dark:text-white">
                            {row.memberName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {row.email.endsWith("@member.barakat.local")
                              ? isBn
                                ? "ইউজারনেম লগইন"
                                : "Username login"
                              : row.email}
                          </div>
                        </Td>
                        <Td className="text-right font-bold text-emerald-500 tabular-nums">
                          {formatLocalizedNumber(row.paidMonths, lang)}
                        </Td>
                        <Td className="text-right font-semibold text-sky-500 tabular-nums">
                          {formatLocalizedNumber(row.partialMonths, lang)}
                        </Td>
                        <Td className="text-right font-semibold text-amber-500 tabular-nums">
                          {formatLocalizedNumber(row.pendingMonths, lang)}
                        </Td>
                        <Td className="text-right font-bold text-orange-600 tabular-nums dark:text-orange-400">
                          {formatLocalizedNumber(row.overdueMonths, lang)}
                        </Td>
                        <Td className="text-right font-bold text-slate-900 tabular-nums dark:text-white">
                          {formatBdt(row.totalAllocatedPoisha, { locale: lang })}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </TableContainer>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
