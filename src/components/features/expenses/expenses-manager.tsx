"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Receipt, RotateCcw } from "lucide-react";
import { reverseExpenseAction } from "@/actions/expenses";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldWrapper, Input, Select, Textarea } from "@/components/ui/input";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate } from "@/lib/finance/dates";
import { formatBdt } from "@/lib/finance/money";
import type { ExpenseItem } from "@/lib/queries/admin";
import { EXPENSE_CATEGORIES } from "@/lib/validation/expense";

export function ExpensesManager({
  expenses,
  defaultDate,
}: {
  expenses: ExpenseItem[];
  defaultDate: string;
}) {
  const router = useRouter();
  const [amount, setAmount] = React.useState("");
  const [category, setCategory] = React.useState<string>(EXPENSE_CATEGORIES[0]);
  const [expenseDate, setExpenseDate] = React.useState(defaultDate);
  const [description, setDescription] = React.useState("");
  const [receipt, setReceipt] = React.useState<File | null>(null);
  const [alert, setAlert] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement | null>(null);

  const [reverseTarget, setReverseTarget] = React.useState<ExpenseItem | null>(
    null
  );
  const [reversalReason, setReversalReason] = React.useState("");
  const [reversing, setReversing] = React.useState(false);

  async function handleCreateExpense(e: React.FormEvent) {
    e.preventDefault();
    setAlert(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("amount", amount.trim());
      formData.set("category", category);
      formData.set("expenseDate", expenseDate);
      formData.set("description", description.trim());
      if (receipt) {
        formData.set("receipt", receipt);
      }

      const res = await fetch("/api/expenses", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAlert({
          tone: "error",
          text: data.error ?? "Failed to record expense.",
        });
        return;
      }

      setAlert({
        tone: "success",
        text: "Expense posted and debited from the verified ledger.",
      });
      setAmount("");
      setDescription("");
      setReceipt(null);
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmReverse() {
    if (!reverseTarget) return;
    setAlert(null);
    setReversing(true);
    try {
      const res = await reverseExpenseAction({
        expenseId: reverseTarget.id,
        reason: reversalReason,
      });
      setAlert({
        tone: res.ok ? "success" : "error",
        text: res.message,
      });
      if (res.ok) {
        setReverseTarget(null);
        setReversalReason("");
        router.refresh();
      }
    } finally {
      setReversing(false);
    }
  }

  async function openReceipt(expenseId: string) {
    const res = await fetch(`/api/expenses/${expenseId}/receipt`, {
      cache: "no-store",
    });
    const data = (await res.json()) as { signedUrl?: string; error?: string };
    if (res.ok && data.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } else {
      setAlert({
        tone: "error",
        text: data.error ?? "Unable to load expense receipt.",
      });
    }
  }

  return (
    <div className="space-y-6">
      {alert ? <Alert tone={alert.tone}>{alert.text}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-emerald-700" />
            Record Society Expense
          </CardTitle>
          <CardDescription>
            Posted expenses immediately create a ledger debit visible to all
            members. Posted expenses cannot be deleted; mistakes must be
            corrected via reversal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateExpense} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <FieldWrapper id="exp-amount" label="Amount (BDT)" required>
                <Input
                  id="exp-amount"
                  inputMode="decimal"
                  placeholder="1500.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </FieldWrapper>

              <FieldWrapper id="exp-category" label="Category" required>
                <Select
                  id="exp-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>
              </FieldWrapper>

              <FieldWrapper id="exp-date" label="Expense Date" required>
                <Input
                  id="exp-date"
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  required
                />
              </FieldWrapper>
            </div>

            <FieldWrapper id="exp-desc" label="Description" required>
              <Textarea
                id="exp-desc"
                rows={2}
                placeholder="Purpose and payee details for this society expense"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </FieldWrapper>

            <FieldWrapper
              id="exp-receipt"
              label="Receipt / Voucher (Optional)"
              hint="JPG, PNG, WebP, or PDF up to 5 MB."
            >
              <input
                ref={fileRef}
                id="exp-receipt"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setReceipt(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200"
              />
            </FieldWrapper>

            <div className="flex justify-end">
              <Button type="submit" isLoading={submitting}>
                Post Expense
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Posted & Reversed Expenses</CardTitle>
          <CardDescription>
            Complete history of society expenditures.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {expenses.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No expenses recorded"
                description="Posted society expenses will appear here."
              />
            </div>
          ) : (
            <TableContainer>
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Category</Th>
                  <Th>Description</Th>
                  <Th className="text-right">Amount</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {expenses.map((exp) => (
                  <tr key={exp.id}>
                    <Td className="whitespace-nowrap">
                      {formatDhakaDate(exp.expenseDate)}
                    </Td>
                    <Td className="whitespace-nowrap font-medium">
                      {exp.category}
                    </Td>
                    <Td className="max-w-sm">
                      <div>{exp.description}</div>
                      {exp.status === "REVERSED" && exp.reversalReason ? (
                        <div className="mt-1 text-xs text-slate-500">
                          Reversed by {exp.reversedByName}: {exp.reversalReason}
                        </div>
                      ) : null}
                    </Td>
                    <Td className="text-right font-semibold tabular-nums text-rose-700">
                      {formatBdt(exp.amountPoisha)}
                    </Td>
                    <Td>
                      <Badge
                        tone={exp.status === "POSTED" ? "neutral" : "warning"}
                      >
                        {exp.status}
                      </Badge>
                    </Td>
                    <Td className="text-right">
                      <div className="flex justify-end gap-2">
                        {exp.receiptPath ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openReceipt(exp.id)}
                          >
                            Receipt
                          </Button>
                        ) : null}
                        {exp.status === "POSTED" ? (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => {
                              setReversalReason("");
                              setReverseTarget(exp);
                            }}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reverse
                          </Button>
                        ) : null}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(reverseTarget)}
        title="Reverse Posted Expense"
        description={
          reverseTarget
            ? `Reversing ${formatBdt(
                reverseTarget.amountPoisha
              )} (${reverseTarget.category}) creates an offsetting credit in the ledger and preserves full audit history.`
            : ""
        }
        confirmLabel="Confirm Reversal"
        variant="danger"
        isSubmitting={reversing}
        onConfirm={confirmReverse}
        onCancel={() => setReverseTarget(null)}
      >
        <FieldWrapper id="reversal-reason" label="Reversal reason" required>
          <Textarea
            id="reversal-reason"
            rows={3}
            placeholder="Explain why this expense entry is being reversed"
            value={reversalReason}
            onChange={(e) => setReversalReason(e.target.value)}
            required
          />
        </FieldWrapper>
      </ConfirmDialog>
    </div>
  );
}
