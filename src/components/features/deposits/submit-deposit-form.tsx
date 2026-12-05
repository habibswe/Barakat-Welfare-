"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldWrapper, Input, Select, Textarea } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate, formatMonthLabel, formatMonthShort } from "@/lib/finance/dates";
import {
  formatBdt,
  parseBdtToPoisha,
  poishaToDecimalString,
  sumPoisha,
} from "@/lib/finance/money";
import { slicePage } from "@/lib/pagination";
import type { DepositSummaryItem } from "@/lib/queries/financial";
import type { ContributionDerivedStatus } from "@/types/domain";

interface AllocationRow {
  key: string;
  year: number;
  month: number;
  amount: string;
}

export interface UnpaidMonthOption {
  year: number;
  month: number;
  remainingPoisha: number;
  derivedStatus: ContributionDerivedStatus;
}

export function SubmitDepositView({
  defaultDate,
  defaultYear,
  defaultMonth,
  monthlyExpectedBdt,
  ownDeposits,
  unpaidMonths = [],
}: {
  defaultDate: string;
  defaultYear: number;
  defaultMonth: number;
  monthlyExpectedBdt: string;
  ownDeposits: DepositSummaryItem[];
  unpaidMonths?: UnpaidMonthOption[];
}) {
  const router = useRouter();
  const [amount, setAmount] = React.useState(monthlyExpectedBdt);
  const [depositDate, setDepositDate] = React.useState(defaultDate);
  const [bankReference, setBankReference] = React.useState("");
  const [note, setNote] = React.useState("");
  const [allocations, setAllocations] = React.useState<AllocationRow[]>([
    {
      key: "row-1",
      year: defaultYear,
      month: defaultMonth,
      amount: monthlyExpectedBdt,
    },
  ]);

  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [historyPage, setHistoryPage] = React.useState(1);
  const historyPageSize = 10;

  const pagedHistory = React.useMemo(
    () => slicePage(ownDeposits, historyPage, historyPageSize),
    [ownDeposits, historyPage]
  );

  const allocationSummary = React.useMemo(() => {
    try {
      const totalDeposit = parseBdtToPoisha(amount || "0");
      const allocs = allocations.map((r) => parseBdtToPoisha(r.amount || "0"));
      const allocated = sumPoisha(allocs);
      return {
        valid: true,
        totalDeposit,
        allocated,
        unallocated: totalDeposit - allocated,
      };
    } catch {
      return { valid: false, totalDeposit: 0, allocated: 0, unallocated: 0 };
    }
  }, [amount, allocations]);

  function addAllocationRow() {
    const last = allocations[allocations.length - 1];
    let nextYear = defaultYear;
    let nextMonth = defaultMonth;
    if (last) {
      if (last.month === 12) {
        nextYear = last.year + 1;
        nextMonth = 1;
      } else {
        nextYear = last.year;
        nextMonth = last.month + 1;
      }
    }
    setAllocations((prev) => [
      ...prev,
      {
        key: `row-${Date.now()}-${prev.length}`,
        year: nextYear,
        month: nextMonth,
        amount: monthlyExpectedBdt,
      },
    ]);
  }

  function removeAllocationRow(key: string) {
    setAllocations((prev) => prev.filter((item) => item.key !== key));
  }

  function fillUnpaidMonths() {
    if (unpaidMonths.length === 0) return;
    const totalUnpaid = sumPoisha(unpaidMonths.map((m) => m.remainingPoisha));
    setAmount(poishaToDecimalString(totalUnpaid));
    setAllocations(
      unpaidMonths.map((m, idx) => ({
        key: `unpaid-${m.year}-${m.month}-${idx}`,
        year: m.year,
        month: m.month,
        amount: poishaToDecimalString(m.remainingPoisha),
      }))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!allocationSummary.valid) {
      setError("Check the deposit and allocation BDT amounts.");
      return;
    }

    if (allocationSummary.unallocated < 0) {
      setError("Total allocated amount cannot exceed the deposit amount.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("amount", amount.trim());
      formData.set("depositDate", depositDate);
      formData.set("bankReference", bankReference.trim());
      if (note.trim()) formData.set("note", note.trim());
      formData.set(
        "requestedAllocations",
        JSON.stringify(
          allocations.map((a) => ({
            year: a.year,
            month: a.month,
            amount: a.amount.trim(),
          }))
        )
      );

      const response = await fetch("/api/deposits", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as { error?: string; id?: string };
      if (!response.ok) {
        setError(payload.error ?? "Failed to submit deposit.");
        return;
      }

      setSuccess(
        "Deposit submitted and marked as PENDING. An administrator will verify and approve it."
      );
      setBankReference("");
      setNote("");
      router.refresh();
    } catch {
      setError("Network error while submitting deposit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const years = [defaultYear - 1, defaultYear, defaultYear + 1];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>New Deposit Submission</CardTitle>
          <CardDescription>
            Submit your bank deposit details. Funds only count toward the
            verified balance after administrator approval.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error ? <Alert tone="error">{error}</Alert> : null}
            {success ? <Alert tone="success">{success}</Alert> : null}

            <div className="grid gap-4 sm:grid-cols-3">
              <FieldWrapper
                id="deposit-amount"
                label="Deposit Amount (BDT)"
                hint="Partial or extra deposits are permitted."
                required
              >
                <Input
                  id="deposit-amount"
                  inputMode="decimal"
                  placeholder="5000.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </FieldWrapper>

              <FieldWrapper id="deposit-date" label="Deposit Date" required>
                <Input
                  id="deposit-date"
                  type="date"
                  value={depositDate}
                  onChange={(e) => setDepositDate(e.target.value)}
                  required
                />
              </FieldWrapper>

              <FieldWrapper
                id="deposit-bank-ref"
                label="Bank Transaction / Reference ID"
                required
              >
                <Input
                  id="deposit-bank-ref"
                  placeholder="e.g. TXN-20261205-001"
                  value={bankReference}
                  onChange={(e) => setBankReference(e.target.value)}
                  required
                />
              </FieldWrapper>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Intended Contribution Months (Optional)
                  </p>
                  <p className="text-xs text-slate-500">
                    Any unallocated amount remains as your unallocated credit once
                    approved.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {unpaidMonths.length > 0 ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={fillUnpaidMonths}
                    >
                      Fill unpaid ({unpaidMonths.length})
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={addAllocationRow}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add month
                  </Button>
                </div>
              </div>

              {unpaidMonths.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {unpaidMonths.map((m) => (
                    <span
                      key={`${m.year}-${m.month}`}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        m.derivedStatus === "OVERDUE"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {formatMonthShort(m.year, m.month)}:{" "}
                      {formatBdt(m.remainingPoisha)}
                    </span>
                  ))}
                </div>
              ) : null}

              {allocations.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No months selected. Entire approved amount will remain as
                  unallocated credit.
                </p>
              ) : (
                <div className="space-y-2">
                  {allocations.map((row) => (
                    <div
                      key={row.key}
                      className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] items-end"
                    >
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Month
                        </label>
                        <Select
                          value={row.month}
                          onChange={(e) => {
                            const nextMonth = Number(e.target.value);
                            setAllocations((prev) =>
                              prev.map((item) =>
                                item.key === row.key
                                  ? { ...item, month: nextMonth }
                                  : item
                              )
                            );
                          }}
                        >
                          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                            <option key={m} value={m}>
                              {formatMonthLabel(row.year, m).split(" ")[0]}
                            </option>
                          ))}
                        </Select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Year
                        </label>
                        <Select
                          value={row.year}
                          onChange={(e) => {
                            const nextYear = Number(e.target.value);
                            setAllocations((prev) =>
                              prev.map((item) =>
                                item.key === row.key
                                  ? { ...item, year: nextYear }
                                  : item
                              )
                            );
                          }}
                        >
                          {years.map((y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          ))}
                        </Select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Allocated (BDT)
                        </label>
                        <Input
                          inputMode="decimal"
                          value={row.amount}
                          onChange={(e) => {
                            const nextAmt = e.target.value;
                            setAllocations((prev) =>
                              prev.map((item) =>
                                item.key === row.key
                                  ? { ...item, amount: nextAmt }
                                  : item
                              )
                            );
                          }}
                        />
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="md"
                        aria-label="Remove month allocation"
                        onClick={() => removeAllocationRow(row.key)}
                      >
                        <Trash2 className="h-4 w-4 text-slate-500" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {allocationSummary.valid ? (
                <div className="flex flex-wrap gap-4 border-t border-slate-200 pt-2.5 text-xs text-slate-600 tabular-nums">
                  <span>
                    Allocated:{" "}
                    <strong>{formatBdt(allocationSummary.allocated)}</strong>
                  </span>
                  <span>
                    Unallocated credit:{" "}
                    <strong
                      className={
                        allocationSummary.unallocated < 0
                          ? "text-rose-700"
                          : "text-emerald-700"
                      }
                    >
                      {formatBdt(allocationSummary.unallocated)}
                    </strong>
                  </span>
                </div>
              ) : null}
            </div>

            <FieldWrapper id="deposit-note" label="Note (Optional)">
              <Textarea
                id="deposit-note"
                rows={2}
                placeholder="Branch name, transfer method, or additional details"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </FieldWrapper>

            <div className="flex justify-end">
              <Button type="submit" isLoading={submitting}>
                Submit Deposit for Approval
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Deposit Submissions</CardTitle>
          <CardDescription>
            Track approval status for your deposits.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {ownDeposits.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No deposits submitted yet"
                description="Use the form above to record your monthly deposit."
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 sm:hidden">
                {pagedHistory.items.map((d) => (
                  <div key={d.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 tabular-nums">
                          {formatBdt(d.amountPoisha)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDhakaDate(d.depositDate)} ·{" "}
                          <span className="font-mono">{d.bankReference}</span>
                        </p>
                      </div>
                      <Badge
                        tone={
                          d.status === "APPROVED"
                            ? "success"
                            : d.status === "REJECTED"
                            ? "danger"
                            : "warning"
                        }
                      >
                        {d.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600">
                      {d.status === "REJECTED"
                        ? `Reason: ${d.rejectionReason || "Rejected by administrator"}`
                        : d.status === "APPROVED"
                        ? `Approved by ${d.reviewedByName ?? "Admin"} · Allocated ${formatBdt(d.allocatedPoisha)}`
                        : "Awaiting admin review (not yet in society balance)"}
                    </p>
                  </div>
                ))}
              </div>
              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>Date</Th>
                      <Th>Reference</Th>
                      <Th className="text-right">Amount</Th>
                      <Th className="text-right">Allocated</Th>
                      <Th>Status</Th>
                      <Th>Review Details</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {pagedHistory.items.map((d) => (
                      <tr key={d.id}>
                        <Td className="whitespace-nowrap">
                          {formatDhakaDate(d.depositDate)}
                        </Td>
                        <Td className="font-mono text-xs text-slate-700">
                          {d.bankReference}
                        </Td>
                        <Td className="text-right font-medium tabular-nums">
                          {formatBdt(d.amountPoisha)}
                        </Td>
                        <Td className="text-right text-slate-600 tabular-nums">
                          {d.status === "APPROVED"
                            ? `${formatBdt(d.allocatedPoisha)} (${formatBdt(
                                d.unallocatedPoisha
                              )} credit)`
                            : "—"}
                        </Td>
                        <Td>
                          <Badge
                            tone={
                              d.status === "APPROVED"
                                ? "success"
                                : d.status === "REJECTED"
                                ? "danger"
                                : "warning"
                            }
                          >
                            {d.status}
                          </Badge>
                        </Td>
                        <Td className="text-xs text-slate-500">
                          {d.status === "REJECTED"
                            ? d.rejectionReason || "Rejected by administrator"
                            : d.status === "APPROVED"
                            ? `Approved by ${d.reviewedByName ?? "Admin"}`
                            : "Awaiting admin review"}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </TableContainer>
              </div>
              <PaginationControls
                page={pagedHistory.page}
                pageSize={historyPageSize}
                totalCount={pagedHistory.totalCount}
                onPageChange={setHistoryPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
