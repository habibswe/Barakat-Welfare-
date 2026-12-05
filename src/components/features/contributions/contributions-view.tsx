"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { allocateCreditAction } from "@/actions/deposits";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate, formatMonthLabel } from "@/lib/finance/dates";
import { formatBdt, poishaToDecimalString, sumPoisha } from "@/lib/finance/money";
import { slicePage } from "@/lib/pagination";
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
  currentMemberId,
  defaultYear,
  defaultMonth,
}: {
  contributions: ContributionSummaryItem[];
  unallocatedDeposits: DepositSummaryItem[];
  currentMemberId: string;
  defaultYear: number;
  defaultMonth: number;
}) {
  const router = useRouter();
  const [scope, setScope] = React.useState<"MINE" | "ALL">("ALL");
  const [search, setSearch] = React.useState("");
  const [selectedYear, setSelectedYear] = React.useState<number>(defaultYear);
  const [selectedMonth, setSelectedMonth] = React.useState<number | "ALL">(
    defaultMonth
  );
  const [page, setPage] = React.useState(1);
  const pageSize = 20;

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

  const ownSummary = React.useMemo(() => {
    const mine = contributions.filter((c) => c.memberId === currentMemberId);
    return {
      totalPaidPoisha: sumPoisha(mine.map((c) => c.approvedAllocatedPoisha)),
      totalDuePoisha: sumPoisha(mine.map((c) => c.remainingPoisha)),
      overdueCount: mine.filter((c) => c.derivedStatus === "OVERDUE").length,
    };
  }, [contributions, currentMemberId]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return contributions.filter((c) => {
      if (scope === "MINE" && c.memberId !== currentMemberId) return false;
      if (c.periodYear !== selectedYear) return false;
      if (selectedMonth !== "ALL" && c.periodMonth !== selectedMonth) return false;
      if (q && !c.fullName.toLowerCase().includes(q) && !c.email.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [contributions, scope, currentMemberId, selectedYear, selectedMonth, search]);

  const paged = React.useMemo(
    () => slicePage(filtered, page, pageSize),
    [filtered, page]
  );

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
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              My Total Approved Paid
            </p>
            <p className="mt-1.5 text-xl font-semibold text-emerald-800 tabular-nums">
              {formatBdt(ownSummary.totalPaidPoisha)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              My Remaining Due
            </p>
            <p className="mt-1.5 text-xl font-semibold text-slate-900 tabular-nums">
              {formatBdt(ownSummary.totalDuePoisha)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              My Overdue Months
            </p>
            <p
              className={`mt-1.5 text-xl font-semibold tabular-nums ${
                ownSummary.overdueCount > 0 ? "text-rose-700" : "text-slate-900"
              }`}
            >
              {ownSummary.overdueCount}
            </p>
          </CardContent>
        </Card>
      </div>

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

              <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
        <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle>Member Contribution Status</CardTitle>
            <CardDescription>
              Statuses are derived exclusively from approved deposit allocations
              and Asia/Dhaka month-end deadlines.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap shrink-0">
            <div className="relative w-full sm:w-44">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search member..."
                className="h-9 pl-8"
                aria-label="Search member contributions"
              />
            </div>
            <div className="inline-flex h-9 shrink-0 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => {
                  setScope("ALL");
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  scope === "ALL"
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All Members
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope("MINE");
                  setSelectedMonth("ALL");
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  scope === "MINE"
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                My Contributions
              </button>
            </div>
            <Select
              aria-label="Filter year"
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(Number(e.target.value));
                setPage(1);
              }}
              className="h-9 w-[88px]"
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
              onChange={(e) => {
                setSelectedMonth(
                  e.target.value === "ALL" ? "ALL" : Number(e.target.value)
                );
                setPage(1);
              }}
              className="h-9 w-[132px]"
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
            <>
              <div className="divide-y divide-slate-200 sm:hidden">
                {paged.items.map((c) => (
                  <div key={c.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          {c.fullName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatMonthLabel(c.periodYear, c.periodMonth)} · Due{" "}
                          {formatDhakaDate(c.dueDate)}
                        </p>
                      </div>
                      <Badge tone={STATUS_BADGE[c.derivedStatus]}>
                        {c.derivedStatus}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="block text-slate-400">Expected</span>
                        <span className="font-medium tabular-nums">
                          {formatBdt(c.expectedPoisha)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Paid</span>
                        <span className="font-medium text-emerald-800 tabular-nums">
                          {formatBdt(c.approvedAllocatedPoisha)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Remaining</span>
                        <span className="font-medium tabular-nums">
                          {formatBdt(c.remainingPoisha)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden sm:block">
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
                    {paged.items.map((c) => (
                      <tr key={c.id}>
                        <Td>
                          <div className="font-medium text-slate-900">
                            {c.fullName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {c.email.endsWith("@member.barakat.local")
                              ? "Username login"
                              : c.email}
                          </div>
                        </Td>
                        <Td>{formatMonthLabel(c.periodYear, c.periodMonth)}</Td>
                        <Td className="whitespace-nowrap">
                          {formatDhakaDate(c.dueDate)}
                        </Td>
                        <Td className="text-right tabular-nums">
                          {formatBdt(c.expectedPoisha)}
                        </Td>
                        <Td className="text-right font-medium text-emerald-800 tabular-nums">
                          {formatBdt(c.approvedAllocatedPoisha)}
                        </Td>
                        <Td className="text-right text-slate-600 tabular-nums">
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
              </div>
              <PaginationControls
                page={paged.page}
                pageSize={pageSize}
                totalCount={paged.totalCount}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
