"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { AmountInput, FieldWrapper, Textarea } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate } from "@/lib/finance/dates";
import { formatBdt } from "@/lib/finance/money";
import { translateFeedback } from "@/lib/i18n/feedback";
import { translateDepositStatus } from "@/lib/i18n/labels";
import { slicePage } from "@/lib/pagination";
import type { DepositSummaryItem } from "@/lib/queries/financial";

export function SubmitDepositView({
  defaultDate,
  monthlyExpectedBdt,
  ownDeposits,
}: {
  defaultDate: string;
  monthlyExpectedBdt: string;
  ownDeposits: DepositSummaryItem[];
}) {
  const router = useRouter();
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const [amount, setAmount] = React.useState(monthlyExpectedBdt);
  const [depositDate, setDepositDate] = React.useState(defaultDate);
  const [paymentMethod, setPaymentMethod] = React.useState<
    "BANK" | "CASH" | "BKASH" | "NAGAD"
  >("BANK");
  const [note, setNote] = React.useState("");

  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [historyPage, setHistoryPage] = React.useState(1);
  const historyPageSize = 10;

  const pagedHistory = React.useMemo(
    () => slicePage(ownDeposits, historyPage, historyPageSize),
    [ownDeposits, historyPage]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("amount", amount.trim());
      formData.set("depositDate", depositDate);
      const methodLabel =
        paymentMethod === "BANK"
          ? "Bank Transfer"
          : paymentMethod === "CASH"
          ? "Cash"
          : paymentMethod === "BKASH"
          ? "bKash"
          : "Nagad";
      const combinedNote = note.trim()
        ? `[${methodLabel}] ${note.trim()}`
        : `[${methodLabel}]`;
      formData.set("note", combinedNote);
      formData.set("requestedAllocations", JSON.stringify([]));

      const response = await fetch("/api/deposits", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as { error?: string; id?: string };
      if (!response.ok) {
        setError(translateFeedback(payload.error ?? "Failed to submit deposit.", lang));
        return;
      }

      setSuccess(
        translateFeedback(
          "Deposit submitted and marked as PENDING. An administrator will verify and approve it.",
          lang
        )
      );
      setNote("");
      router.refresh();
    } catch {
      setError(
        translateFeedback(
          "Network error while submitting deposit. Please try again.",
          lang
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {isBn ? "নতুন ডিপোজিট জমা দিন" : "New Deposit Submission"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "আপনার জমার তথ্য দিন। অ্যাডমিন অনুমোদন করার পরেই তা যাচাইকৃত ব্যালেন্সে যোগ হবে।"
              : "Submit your deposit details. Funds only count toward the verified balance after administrator approval."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error ? <Alert tone="error">{error}</Alert> : null}
            {success ? <Alert tone="success">{success}</Alert> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                id="deposit-amount"
                label={isBn ? "জমার পরিমাণ (টাকা)" : "Deposit Amount (BDT)"}
                hint={
                  isBn
                    ? "আংশিক অথবা অতিরিক্ত জমা দেওয়া যাবে।"
                    : "Partial or extra deposits are permitted."
                }
                required
              >
                <AmountInput
                  id="deposit-amount"
                  placeholder="5000.00"
                  value={amount}
                  onValueChange={setAmount}
                  required
                />
              </FieldWrapper>

              <FieldWrapper
                id="deposit-date"
                label={isBn ? "জমার তারিখ" : "Deposit Date"}
                required
              >
                <DatePicker
                  id="deposit-date"
                  value={depositDate}
                  onChange={setDepositDate}
                />
              </FieldWrapper>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {isBn ? "পেমেন্ট মাধ্যম" : "Payment Method"}{" "}
                <span className="text-rose-500">*</span>
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    { value: "BANK", label: isBn ? "ব্যাংক ট্রান্সফার" : "Bank Transfer" },
                    { value: "CASH", label: isBn ? "নগদ / হাতে-হাতে" : "Cash" },
                    { value: "BKASH", label: isBn ? "বিকাশ" : "bKash" },
                    { value: "NAGAD", label: isBn ? "নগদ (মোবাইল)" : "Nagad" },
                  ] as const
                ).map((method) => {
                  const active = paymentMethod === method.value;
                  return (
                    <button
                      key={method.value}
                      type="button"
                      onClick={() => setPaymentMethod(method.value)}
                      className={`min-h-11 rounded-2xl border px-3 py-2 text-xs font-semibold transition-all active:scale-[0.98] ${
                        active
                          ? "border-[#332A92] bg-[#F2F1F9] text-[#332A92] shadow-xs dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-200"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                      }`}
                    >
                      {method.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {paymentMethod === "BKASH" || paymentMethod === "NAGAD" ? (
              <Alert
                tone="warning"
                title={
                  isBn
                    ? "মোবাইল ব্যাংকিং চার্জ নীতিমালা"
                    : "Mobile Banking Charge Policy"
                }
              >
                {isBn
                  ? "বিকাশ বা নগদে টাকা পাঠালে অবশ্যই ক্যাশ-আউট / ট্রান্সফার খরচসহ পাঠাতে হবে, যাতে সমিতির নিট জমা পূর্ণ থাকে।"
                  : "When sending via bKash or Nagad, you must include the cash-out / transfer fee so the net society deposit remains full."}
              </Alert>
            ) : null}

            <FieldWrapper
              id="deposit-note"
              label={isBn ? "নোট (ঐচ্ছিক)" : "Note (Optional)"}
            >
              <Textarea
                id="deposit-note"
                rows={2}
                placeholder={
                  isBn
                    ? "ব্যাংক শাখার নাম, প্রেরকের নম্বর বা অতিরিক্ত তথ্য"
                    : "Branch name, sender number, or additional details"
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </FieldWrapper>

            <div className="flex justify-end">
              <Button
                type="submit"
                pill
                size="lg"
                className="w-full sm:w-auto"
                isLoading={submitting}
              >
                {isBn
                  ? "অনুমোদনের জন্য জমা দিন"
                  : "Submit Deposit for Approval"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {isBn ? "আপনার জমার ইতিহাস" : "Your Deposit Submissions"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "আপনার জমাগুলোর অনুমোদনের অবস্থা দেখুন।"
              : "Track approval status for your deposits."}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {ownDeposits.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title={isBn ? "এখনো কোনো জমা নেই" : "No deposits submitted yet"}
                description={
                  isBn
                    ? "আপনার মাসিক চাঁদা রেকর্ড করতে উপরের ফর্মটি ব্যবহার করুন।"
                    : "Use the form above to record your monthly deposit."
                }
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 sm:hidden dark:divide-slate-800">
                {pagedHistory.items.map((d) => (
                  <div key={d.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                          {formatBdt(d.amountPoisha, { locale: lang })}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDhakaDate(d.depositDate, lang)} ·{" "}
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
                        {translateDepositStatus(d.status, lang)}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {d.status === "REJECTED"
                        ? isBn
                          ? `কারণ: ${d.rejectionReason || "অ্যাডমিন কর্তৃক বাতিল"}`
                          : `Reason: ${d.rejectionReason || "Rejected by administrator"}`
                        : d.status === "APPROVED"
                        ? isBn
                          ? `অনুমোদনকারী: ${d.reviewedByName ?? "অ্যাডমিন"} · বরাদ্দ ${formatBdt(d.allocatedPoisha, { locale: lang })}`
                          : `Approved by ${d.reviewedByName ?? "Admin"} · Allocated ${formatBdt(d.allocatedPoisha)}`
                        : isBn
                        ? "অ্যাডমিন পর্যালোচনার অপেক্ষায় (এখনো ব্যালেন্সে যোগ হয়নি)"
                        : "Awaiting admin review (not yet in society balance)"}
                    </p>
                  </div>
                ))}
              </div>
              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>{isBn ? "তারিখ" : "Date"}</Th>
                      <Th>{isBn ? "রেফারেন্স" : "Reference"}</Th>
                      <Th className="text-right">{isBn ? "পরিমাণ" : "Amount"}</Th>
                      <Th className="text-right">{isBn ? "বরাদ্দ" : "Allocated"}</Th>
                      <Th>{isBn ? "অবস্থা" : "Status"}</Th>
                      <Th>{isBn ? "পর্যালোচনা তথ্য" : "Review Details"}</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {pagedHistory.items.map((d) => (
                      <tr key={d.id}>
                        <Td className="whitespace-nowrap">
                          {formatDhakaDate(d.depositDate, lang)}
                        </Td>
                        <Td className="font-mono text-xs text-slate-700 dark:text-slate-300">
                          {d.bankReference}
                        </Td>
                        <Td className="text-right font-medium tabular-nums">
                          {formatBdt(d.amountPoisha, { locale: lang })}
                        </Td>
                        <Td className="text-right text-slate-600 tabular-nums dark:text-slate-400">
                          {d.status === "APPROVED"
                            ? isBn
                              ? `${formatBdt(d.allocatedPoisha, { locale: lang })} (${formatBdt(d.unallocatedPoisha, { locale: lang })} ক্রেডিট)`
                              : `${formatBdt(d.allocatedPoisha)} (${formatBdt(d.unallocatedPoisha)} credit)`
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
                            {translateDepositStatus(d.status, lang)}
                          </Badge>
                        </Td>
                        <Td className="text-xs text-slate-500 dark:text-slate-400">
                          {d.status === "REJECTED"
                            ? d.rejectionReason ||
                              (isBn ? "অ্যাডমিন কর্তৃক বাতিল" : "Rejected by administrator")
                            : d.status === "APPROVED"
                            ? isBn
                              ? `অনুমোদন: ${d.reviewedByName ?? "অ্যাডমিন"}`
                              : `Approved by ${d.reviewedByName ?? "Admin"}`
                            : isBn
                            ? "অ্যাডমিন পর্যালোচনার অপেক্ষায়"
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
