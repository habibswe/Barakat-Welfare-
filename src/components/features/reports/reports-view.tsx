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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatBdt, poishaToDecimalString } from "@/lib/finance/money";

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
          <CardTitle>Monthly Verified Inflows vs. Outflows</CardTitle>
          <CardDescription>
            Derived strictly from immutable ledger entries (approved deposits
            and net posted expenses).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {monthlySeries.length === 0 ? (
            <EmptyState
              title="No cashflow data yet"
              description="Approved deposits and posted expenses will populate this monthly comparison."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#475569" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#475569" }} />
                  <Tooltip />
                  <Bar
                    dataKey="depositsBdt"
                    name="Approved Deposits (৳)"
                    fill="#15803d"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="expensesBdt"
                    name="Net Expenses (৳)"
                    fill="#be123c"
                    radius={[4, 4, 0, 0]}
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
            <CardTitle>Member Contribution Compliance Summary</CardTitle>
            <CardDescription>
              Aggregated across all recorded monthly obligations per member.
            </CardDescription>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={exportCsv}
            disabled={memberRows.length === 0}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {memberRows.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No contribution records yet"
                description="Member compliance summaries appear once monthly obligations are generated."
              />
            </div>
          ) : (
            <TableContainer>
              <thead>
                <tr>
                  <Th>Member</Th>
                  <Th className="text-right">Paid</Th>
                  <Th className="text-right">Partial</Th>
                  <Th className="text-right">Pending</Th>
                  <Th className="text-right">Overdue</Th>
                  <Th className="text-right">Total Allocated</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {memberRows.map((row) => (
                  <tr key={row.email}>
                    <Td>
                      <div className="font-medium text-slate-900">
                        {row.memberName}
                      </div>
                      <div className="text-xs text-slate-500">{row.email}</div>
                    </Td>
                    <Td className="text-right tabular-nums text-emerald-700 font-medium">
                      {row.paidMonths}
                    </Td>
                    <Td className="text-right tabular-nums">{row.partialMonths}</Td>
                    <Td className="text-right tabular-nums">{row.pendingMonths}</Td>
                    <Td className="text-right tabular-nums text-rose-700 font-medium">
                      {row.overdueMonths}
                    </Td>
                    <Td className="text-right font-semibold tabular-nums">
                      {formatBdt(row.totalAllocatedPoisha)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
