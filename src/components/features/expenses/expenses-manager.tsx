"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Receipt, RotateCcw, Search } from "lucide-react";
import { reverseExpenseAction } from "@/actions/expenses";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { AmountInput, FieldWrapper, Input, Select, Textarea } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate } from "@/lib/finance/dates";
import { formatBdt, formatLocalizedNumber } from "@/lib/finance/money";
import { translateFeedback } from "@/lib/i18n/feedback";
import { translateExpenseCategory, translateExpenseStatus } from "@/lib/i18n/labels";
import { slicePage } from "@/lib/pagination";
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
  const { lang } = usePreferences();
  const isBn = lang === "bn";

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

  const [expSearch, setExpSearch] = React.useState("");
  const [expStatusFilter, setExpStatusFilter] = React.useState<"ALL" | "POSTED" | "REVERSED">("ALL");
  const [page, setPage] = React.useState(1);
  const pageSize = 15;

  const filteredExpenses = React.useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return expenses.filter((exp) => {
      if (expStatusFilter !== "ALL" && exp.status !== expStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        exp.category.toLowerCase().includes(q) ||
        exp.description.toLowerCase().includes(q)
      );
    });
  }, [expenses, expSearch, expStatusFilter]);

  const pagedExpenses = React.useMemo(
    () => slicePage(filteredExpenses, page, pageSize),
    [filteredExpenses, page]
  );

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
          text: translateFeedback(
            data.error ?? "Failed to record expense.",
            lang
          ),
        });
        return;
      }

      setAlert({
        tone: "success",
        text: translateFeedback(
          "Expense posted and debited from verified balance.",
          lang
        ),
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
        text: translateFeedback(res.message, lang),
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
        text: translateFeedback(
          data.error ?? "Unable to load expense receipt.",
          lang
        ),
      });
    }
  }

  return (
    <div className="space-y-6">
      {alert ? <Alert tone={alert.tone}>{alert.text}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            {isBn ? "সোসাইটির খরচ রেকর্ড করুন" : "Record Society Expense"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "পোস্ট করা খরচ সরাসরি লেজারে যুক্ত হয় এবং সবাই দেখতে পারে। ভুল হলে ডিলিট না করে রিভার্স করতে হবে।"
              : "Posted expenses immediately create a ledger debit visible to all members. Posted expenses cannot be deleted; mistakes must be corrected via reversal."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateExpense} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <FieldWrapper
                id="exp-amount"
                label={isBn ? "পরিমাণ (টাকা)" : "Amount (BDT)"}
                required
              >
                <AmountInput
                  id="exp-amount"
                  placeholder="1500.00"
                  value={amount}
                  onValueChange={setAmount}
                  required
                />
              </FieldWrapper>

              <FieldWrapper
                id="exp-category"
                label={isBn ? "খরচের খাত" : "Category"}
                required
              >
                <Select
                  id="exp-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {translateExpenseCategory(cat, lang)}
                    </option>
                  ))}
                </Select>
              </FieldWrapper>

              <FieldWrapper
                id="exp-date"
                label={isBn ? "খরচের তারিখ" : "Expense Date"}
                required
              >
                <DatePicker
                  id="exp-date"
                  value={expenseDate}
                  onChange={setExpenseDate}
                />
              </FieldWrapper>
            </div>

            <FieldWrapper
              id="exp-desc"
              label={isBn ? "বিবরণ" : "Description"}
              required
            >
              <Textarea
                id="exp-desc"
                rows={2}
                placeholder={
                  isBn
                    ? "খরচের উদ্দেশ্য এবং প্রাপকের তথ্য লিখুন"
                    : "Purpose and payee details for this society expense"
                }
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </FieldWrapper>

            <FieldWrapper
              id="exp-receipt"
              label={isBn ? "রসিদ / ভাউচার (ঐচ্ছিক)" : "Receipt / Voucher (Optional)"}
              hint={
                isBn
                  ? "JPG, PNG, WebP বা PDF (সর্বোচ্চ ৫ মেগাবাইট)।"
                  : "JPG, PNG, WebP, or PDF up to 5 MB."
              }
            >
              <input
                ref={fileRef}
                id="exp-receipt"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setReceipt(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200 dark:text-slate-300 dark:file:bg-slate-800 dark:file:text-slate-200"
              />
            </FieldWrapper>

            <div className="flex justify-end">
              <Button
                type="submit"
                pill
                className="w-full sm:w-auto"
                isLoading={submitting}
              >
                {isBn ? "খরচ পোস্ট করুন" : "Post Expense"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              {isBn ? "পোস্ট ও রিভার্সকৃত খরচ" : "Posted & Reversed Expenses"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? `মোট ${formatLocalizedNumber(expenses.length, lang)}টির মধ্যে ${formatLocalizedNumber(filteredExpenses.length, lang)}টি খরচ।`
                : `${filteredExpenses.length} of ${expenses.length} society expenses.`}
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={expSearch}
                onChange={(e) => {
                  setExpSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={
                  isBn ? "খাত বা বিবরণ খুঁজুন..." : "Search category or note..."
                }
                className="h-9 pl-8 sm:w-52"
                aria-label="Search expenses"
              />
            </div>
            <Select
              aria-label="Filter expense status"
              value={expStatusFilter}
              onChange={(e) => {
                setExpStatusFilter(
                  e.target.value as "ALL" | "POSTED" | "REVERSED"
                );
                setPage(1);
              }}
              className="h-9 sm:w-36"
            >
              <option value="ALL">{isBn ? "সকল অবস্থা" : "All Statuses"}</option>
              <option value="POSTED">{isBn ? "পোস্টেড" : "Posted"}</option>
              <option value="REVERSED">{isBn ? "রিভার্সড" : "Reversed"}</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {pagedExpenses.items.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title={isBn ? "কোনো খরচ পাওয়া যায়নি" : "No matching expenses"}
                description={
                  isBn
                    ? "পোস্ট করা সোসাইটি খরচ এখানে দেখাবে।"
                    : "Posted society expenses will appear here."
                }
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 sm:hidden dark:divide-slate-800">
                {pagedExpenses.items.map((exp) => (
                  <div key={exp.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {translateExpenseCategory(exp.category, lang)}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDhakaDate(exp.expenseDate, lang)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-rose-700 tabular-nums dark:text-rose-400">
                          {formatBdt(exp.amountPoisha, { locale: lang })}
                        </p>
                        <Badge
                          tone={exp.status === "POSTED" ? "neutral" : "warning"}
                        >
                          {translateExpenseStatus(exp.status, lang)}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {exp.description}
                    </p>
                    {exp.status === "REVERSED" && exp.reversalReason ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {isBn ? "রিভার্স করেছেন" : "Reversed by"} {exp.reversedByName}:{" "}
                        {exp.reversalReason}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {exp.receiptPath ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openReceipt(exp.id)}
                        >
                          {isBn ? "রসিদ" : "Receipt"}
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
                          {isBn ? "রিভার্স" : "Reverse"}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>{isBn ? "তারিখ" : "Date"}</Th>
                      <Th>{isBn ? "খাত" : "Category"}</Th>
                      <Th>{isBn ? "বিবরণ" : "Description"}</Th>
                      <Th className="text-right">{isBn ? "পরিমাণ" : "Amount"}</Th>
                      <Th>{isBn ? "অবস্থা" : "Status"}</Th>
                      <Th className="text-right">{isBn ? "অ্যাকশন" : "Actions"}</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {pagedExpenses.items.map((exp) => (
                      <tr key={exp.id}>
                        <Td className="whitespace-nowrap">
                          {formatDhakaDate(exp.expenseDate, lang)}
                        </Td>
                        <Td className="whitespace-nowrap font-medium">
                          {translateExpenseCategory(exp.category, lang)}
                        </Td>
                        <Td className="max-w-sm">
                          <div>{exp.description}</div>
                          {exp.status === "REVERSED" && exp.reversalReason ? (
                            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {isBn ? "রিভার্স করেছেন" : "Reversed by"}{" "}
                              {exp.reversedByName}: {exp.reversalReason}
                            </div>
                          ) : null}
                        </Td>
                        <Td className="text-right font-semibold text-rose-700 tabular-nums dark:text-rose-400">
                          {formatBdt(exp.amountPoisha, { locale: lang })}
                        </Td>
                        <Td>
                          <Badge
                            tone={exp.status === "POSTED" ? "neutral" : "warning"}
                          >
                            {translateExpenseStatus(exp.status, lang)}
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
                                {isBn ? "রসিদ" : "Receipt"}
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
                                {isBn ? "রিভার্স" : "Reverse"}
                              </Button>
                            ) : null}
                          </div>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </TableContainer>
              </div>
              <PaginationControls
                page={pagedExpenses.page}
                pageSize={pageSize}
                totalCount={pagedExpenses.totalCount}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(reverseTarget)}
        title={isBn ? "খরচ রিভার্স করুন" : "Reverse Posted Expense"}
        description={
          reverseTarget
            ? isBn
              ? `${formatBdt(reverseTarget.amountPoisha, { locale: lang })} (${translateExpenseCategory(reverseTarget.category, lang)}) রিভার্স করলে লেজারে সমন্বয় ক্রেডিট তৈরি হবে এবং অডিট লগে সংরক্ষিত থাকবে।`
              : `Reversing ${formatBdt(reverseTarget.amountPoisha)} (${reverseTarget.category}) creates an offsetting credit in the ledger and preserves full audit history.`
            : ""
        }
        confirmLabel={isBn ? "রিভার্স নিশ্চিত করুন" : "Confirm Reversal"}
        variant="danger"
        isSubmitting={reversing}
        onConfirm={confirmReverse}
        onCancel={() => setReverseTarget(null)}
      >
        <FieldWrapper
          id="reversal-reason"
          label={isBn ? "রিভার্সের কারণ" : "Reversal reason"}
          required
        >
          <Textarea
            id="reversal-reason"
            rows={3}
            placeholder={
              isBn
                ? "কেন এই খরচটি রিভার্স করা হচ্ছে তা লিখুন"
                : "Explain why this expense entry is being reversed"
            }
            value={reversalReason}
            onChange={(e) => setReversalReason(e.target.value)}
            required
          />
        </FieldWrapper>
      </ConfirmDialog>
    </div>
  );
}
