"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { allocateCreditAction } from "@/actions/deposits";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate, formatMonthLabel } from "@/lib/finance/dates";
import { formatBdt, poishaToDecimalString } from "@/lib/finance/money";
import type {
  ContributionSummaryItem,
  DepositSummaryItem,
} from "@/lib/queries/financial";
import type { ContributionDerivedStatus } from "@/types/domain";

const STATUS_BADGE: Record<ContributionDerivedStatus, BadgeTone> = {
  PAID: "success",
  PARTIAL: "info",
  PENDING: "warning",
  OVERDUE: "danger",
};

export function ContributionsView({
  contributions,
  unallocatedDeposits,
  defaultYear,
  defaultMonth,
}: {
  contributions: ContributionSummaryItem[];
  unallocatedDeposits: DepositSummaryItem[];
  defaultYear: number;
  defaultMonth: number;
}) {
  const router = useRouter();
  const [selectedYear, setSelectedYear] = React.useState<number>(defaultYear);
  const [selectedMonth, setSelectedMonth] = React.useState<number | "ALL">(
    defaultMonth
  );

  const [allocDepositId, setAllocDepositId] = React.useState<string>(
    unallocatedDeposits[0]?.id ?? ""
  );
  const [allocYear, setAllocYear] = React.useState<number>(defaultYear);
  const [allocMonth, setAllocMonth] = React.useState<number>(defaultMonth);
  const [allocAmount, setAllocAmount] = React.useState<string>(
    unallocatedDeposits[0]
      ? poishaToDecimalString(unallocatedDeposits[0].unallocatedPoisha)
      : ""
  );
  const [allocAlert, setAllocAlert] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [allocating, setAllocating] = React.useState(false);

  const availableYears = React.useMemo(() => {
    const set = new Set<number>([defaultYear]);
    for (const c of contributions) set.add(c.periodYear);
    return Array.from(set).sort((a, b) => b - a);
  }, [contributions, defaultYear]);

  const filtered = React.useMemo(() => {
    return contributions.filter((c) => {
      if (c.periodYear !== selectedYear) return false;
      if (selectedMonth !== "ALL" && c.periodMonth !== selectedMonth) return false;
      return true;
    });
  }, [contributions, selectedYear, selectedMonth]);

  async function handleAllocateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!allocDepositId) return;
    setAllocAlert(null);
    setAllocating(true);
    try {
      const res = await allocateCreditAction({
        depositId: allocDepositId,
        year: allocYear,
        month: allocMonth,
        amount: allocAmount,
      });
      setAllocAlert({
        tone: res.ok ? "success" : "error",
        text: res.message,
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setAllocating(false);
    }
  }

  return (
    <div className="space-y-6">
      {unallocatedDeposits.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Allocate Your Unallocated Deposit Credit</CardTitle>
            <CardDescription>
              You have approved deposit credit not yet applied to a specific
              contribution month.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAllocateSubmit} className="space-y-4">
              {allocAlert ? (
                <Alert tone={allocAlert.tone}>{allocAlert.text}</Alert>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Approved Deposit
                  </label>
                  <Select
                    value={allocDepositId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setAllocDepositId(nextId);
                      const found = unallocatedDeposits.find(
                        (d) => d.id === nextId
                      );
                      if (found) {
                        setAllocAmount(
                          poishaToDecimalString(found.unallocatedPoisha)
                        );
                      }
                    }}
                  >
                    {unallocatedDeposits.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.bankReference} —{" "}
                        {formatBdt(d.unallocatedPoisha)} unallocated
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Target Month
                  </label>
                  <Select
                    value={allocMonth}
                    onChange={(e) => setAllocMonth(Number(e.target.value))}
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                      <option key={m} value={m}>
                        {formatMonthLabel(allocYear, m).split(" ")[0]}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Year
                  </label>
                  <Select
                    value={allocYear}
                    onChange={(e) => setAllocYear(Number(e.target.value))}
                  >
                    {[defaultYear - 1, defaultYear, defaultYear + 1].map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex gap-2">
                  <Input
                    inputMode="decimal"
                    placeholder="5000.00"
                    value={allocAmount}
                    onChange={(e) => setAllocAmount(e.target.value)}
                    aria-label="Amount to allocate"
                  />
                  <Button type="submit" isLoading={allocating}>
                    Apply
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Member Contribution Status</CardTitle>
            <CardDescription>
              Statuses are derived exclusively from approved deposit allocations
              and Asia/Dhaka month-end deadlines.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="w-28"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter month"
              value={selectedMonth}
              onChange={(e) =>
                setSelectedMonth(
                  e.target.value === "ALL" ? "ALL" : Number(e.target.value)
                )
              }
              className="w-40"
            >
              <option value="ALL">All Months</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(selectedYear, m).split(" ")[0]}
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No contributions found for this period"
                description="Select another year or month filter to inspect contribution records."
              />
            </div>
          ) : (
            <TableContainer>
              <thead>
                <tr>
                  <Th>Member</Th>
                  <Th>Period</Th>
                  <Th>Deadline</Th>
                  <Th className="text-right">Expected</Th>
                  <Th className="text-right">Approved Paid</Th>
                  <Th className="text-right">Remaining</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <Td>
                      <div className="font-medium text-slate-900">
                        {c.fullName}
                      </div>
                      <div className="text-xs text-slate-500">{c.email}</div>
                    </Td>
                    <Td>{formatMonthLabel(c.periodYear, c.periodMonth)}</Td>
                    <Td className="whitespace-nowrap">
                      {formatDhakaDate(c.dueDate)}
                    </Td>
                    <Td className="text-right tabular-nums">
                      {formatBdt(c.expectedPoisha)}
                    </Td>
                    <Td className="text-right font-medium tabular-nums text-emerald-800">
                      {formatBdt(c.approvedAllocatedPoisha)}
                    </Td>
                    <Td className="text-right tabular-nums text-slate-600">
                      {formatBdt(c.remainingPoisha)}
                    </Td>
                    <Td>
                      <Badge tone={STATUS_BADGE[c.derivedStatus]}>
                        {c.derivedStatus}
                      </Badge>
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
