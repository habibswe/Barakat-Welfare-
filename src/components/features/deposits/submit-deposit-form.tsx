"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Landmark,
  Paperclip,
  Receipt,
  Smartphone,
  Wallet,
} from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge, statusToBadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { AmountInput, FieldWrapper, Textarea } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination";
import { formatDhakaDate } from "@/lib/finance/dates";
import { formatBdt, parseBdtToPoisha } from "@/lib/finance/money";
import {
  formatDepositMonthDuplicateMessage,
  translateFeedback,
} from "@/lib/i18n/feedback";
import { translateDepositStatus } from "@/lib/i18n/labels";
import { slicePage } from "@/lib/pagination";
import type { DepositSummaryItem } from "@/lib/queries/financial";
import {
  formatPaymentMethodLabel,
  type DepositPaymentMethod,
} from "@/types/domain";

const QUICK_PRESET_BDT = [2500, 5000, 10000] as const;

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
  const [paymentMethod, setPaymentMethod] =
    React.useState<DepositPaymentMethod>("BANK");
  const [note, setNote] = React.useState("");

  const [fieldErrors, setFieldErrors] = React.useState<{
    amount?: string;
    date?: string;
  }>({});
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [historyPage, setHistoryPage] = React.useState(1);
  const historyPageSize = 10;

  const pagedHistory = React.useMemo(
    () => slicePage(ownDeposits, historyPage, historyPageSize),
    [ownDeposits, historyPage]
  );

  const selectedYearMonth = depositDate.slice(0, 7);
  const existingMonthDeposit = React.useMemo(
    () =>
      ownDeposits.find(
        (d) =>
          d.depositDate.slice(0, 7) === selectedYearMonth &&
          d.status !== "REJECTED"
      ) ?? null,
    [ownDeposits, selectedYearMonth]
  );

  const existingMonthWarning = existingMonthDeposit
    ? formatDepositMonthDuplicateMessage(
        selectedYearMonth,
        existingMonthDeposit.status === "APPROVED" ? "APPROVED" : "PENDING",
        lang
      )
    : null;

  let parsedCurrentPoisha = -1;
  try {
    parsedCurrentPoisha = parseBdtToPoisha(amount.trim());
  } catch {
    parsedCurrentPoisha = -1;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const nextErrors: { amount?: string; date?: string } = {};
    let poisha = 0;
    try {
      poisha = parseBdtToPoisha(amount.trim());
      if (poisha <= 0) {
        nextErrors.amount = isBn
          ? "সঠিক পরিমাণ লিখুন"
          : "Enter a valid amount";
      }
    } catch {
      nextErrors.amount = isBn ? "সঠিক পরিমাণ লিখুন" : "Enter a valid amount";
    }

    if (!depositDate) {
      nextErrors.date = isBn ? "তারিখ নির্বাচন করুন" : "Pick a date";
    } else if (depositDate > defaultDate) {
      nextErrors.date = isBn
        ? "ভবিষ্যতের তারিখ দেওয়া যাবে না"
        : "Date cannot be in the future";
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("amount", amount.trim());
      formData.set("depositDate", depositDate);
      formData.set("paymentMethod", paymentMethod);
      if (note.trim()) {
        formData.set("note", note.trim());
      }
      formData.set("requestedAllocations", JSON.stringify([]));

      const response = await fetch("/api/deposits", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as { error?: string; id?: string };
      if (!response.ok) {
        setError(
          translateFeedback(payload.error ?? "Failed to submit deposit.", lang)
        );
        return;
      }

      setSuccess(
        isBn
          ? "জমা অনুমোদনের জন্য পাঠানো হয়েছে। অ্যাডমিন যাচাই করার পর ব্যালেন্সে যোগ হবে।"
          : "Deposit sent for approval. It will join the verified balance once approved."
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

  const paymentMethods: Array<{
    value: DepositPaymentMethod;
    bn: string;
    en: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { value: "BANK", bn: "ব্যাংক ট্রান্সফার", en: "Bank transfer", Icon: Landmark },
    { value: "CASH", bn: "নগদ / হাতে-হাতে", en: "Cash", Icon: Banknote },
    { value: "BKASH", bn: "বিকাশ", en: "bKash", Icon: Smartphone },
    { value: "NAGAD", bn: "নগদ (মোবাইল)", en: "Nagad", Icon: Wallet },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
      {/* Left / Main Form Card */}
      <Card className="overflow-hidden lg:col-span-7">
        <CardHeader>
          <CardTitle>
            {isBn ? "নতুন ডিপোজিট জমা দিন" : "New deposit"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "আপনার জমার তথ্য দিন। অ্যাডমিন অনুমোদন করার পরেই তা যাচাইকৃত ব্যালেন্সে যোগ হবে।"
              : "It joins the verified balance once an administrator approves it."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error ? <Alert tone="error">{error}</Alert> : null}
            {success ? <Alert tone="success">{success}</Alert> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                id="deposit-amount"
                label={isBn ? "জমার পরিমাণ (টাকা)" : "Amount (BDT)"}
                hint={
                  isBn
                    ? "আংশিক অথবা অতিরিক্ত জমা দেওয়া যাবে।"
                    : "Partial or extra deposits are allowed."
                }
                error={fieldErrors.amount}
                required
              >
                <AmountInput
                  id="deposit-amount"
                  placeholder="5000.00"
                  value={amount}
                  error={fieldErrors.amount}
                  onValueChange={(val) => {
                    setAmount(val);
                    setFieldErrors((prev) => ({ ...prev, amount: undefined }));
                  }}
                  required
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {QUICK_PRESET_BDT.map((preset) => {
                    const presetPoisha = preset * 100;
                    const isSelected = parsedCurrentPoisha === presetPoisha;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setAmount(preset.toFixed(2));
                          setFieldErrors((prev) => ({
                            ...prev,
                            amount: undefined,
                          }));
                        }}
                        className={`h-7 rounded-full px-3 text-xs font-semibold tabular-nums transition ${
                          isSelected
                            ? "bg-[#2E2A85] text-white shadow-2xs dark:bg-[#4F46E5]"
                            : "bg-[#EEEDFB] text-[#2E2A85] ring-1 ring-[#2E2A85]/10 hover:bg-[#E3E1F8] dark:bg-[#4F46E5]/15 dark:text-[#A5B4FC] dark:ring-[#4F46E5]/30"
                        }`}
                      >
                        {formatBdt(presetPoisha, { locale: lang })}
                      </button>
                    );
                  })}
                </div>
              </FieldWrapper>

              <FieldWrapper
                id="deposit-date"
                label={isBn ? "জমার তারিখ" : "Deposit date"}
                error={fieldErrors.date}
                required
              >
                <DatePicker
                  id="deposit-date"
                  value={depositDate}
                  max={defaultDate}
                  onChange={(nextDate) => {
                    setDepositDate(nextDate);
                    setFieldErrors((prev) => ({ ...prev, date: undefined }));
                  }}
                />
              </FieldWrapper>
            </div>

            {/* 2x2 Payment Method Grid */}
            <div className="space-y-1.5">
              <span className="block text-[13px] font-medium text-slate-600 dark:text-slate-300">
                {isBn ? "পেমেন্ট মাধ্যম" : "Payment method"}
                <span className="ml-0.5 text-rose-500">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {paymentMethods.map(({ value, bn, en, Icon }) => {
                  const active = paymentMethod === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(value);
                        setFieldErrors((prev) => ({ ...prev, trx: undefined }));
                      }}
                      className={`flex h-12 items-center justify-center gap-2 rounded-xl border px-3 text-[13px] font-bold transition active:scale-[0.98] ${
                        active
                          ? "border-[#2E2A85] bg-[#F1F0FB] text-[#2E2A85] dark:border-[#4F46E5] dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE] dark:shadow-[0_0_18px_-6px_rgba(79,70,229,0.9)]"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#1F2937] dark:bg-[#0F131C] dark:text-slate-300 dark:hover:bg-[#1B2130]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{isBn ? bn : en}</span>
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
                    : "Mobile banking fee policy"
                }
              >
                {isBn
                  ? "বিকাশ বা নগদে টাকা পাঠালে অবশ্যই ক্যাশ-আউট / ট্রান্সফার খরচসহ পাঠাতে হবে, যাতে সমিতির নিট জমা পূর্ণ থাকে।"
                  : "When sending via bKash or Nagad, include the cash-out / transfer fee so the society's net deposit remains full."}
              </Alert>
            ) : null}

            <FieldWrapper
              id="deposit-note"
              label={isBn ? "নোট (ঐচ্ছিক)" : "Note (optional)"}
            >
              <Textarea
                id="deposit-note"
                rows={3}
                placeholder={
                  isBn
                    ? "ব্যাংক শাখার নাম, প্রেরকের নম্বর বা অতিরিক্ত তথ্য"
                    : "Bank branch, sender number or extra details"
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="resize-none"
              />
            </FieldWrapper>

            <Button
              type="submit"
              pill
              size="lg"
              className="w-full"
              isLoading={submitting}
              disabled={Boolean(existingMonthDeposit)}
            >
              {isBn ? "অনুমোদনের জন্য জমা দিন" : "Submit for approval"}
            </Button>

            {existingMonthWarning ? (
              <Alert tone="warning">{existingMonthWarning}</Alert>
            ) : null}
          </form>
        </CardContent>
      </Card>

      {/* Right / Personal Deposit History Card */}
      <Card className="overflow-hidden lg:col-span-5">
        <CardHeader>
          <CardTitle>
            {isBn ? "আপনার জমার ইতিহাস" : "Your deposit history"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "আপনার জমাগুলোর অনুমোদনের অবস্থা দেখুন।"
              : "Track the approval status of your deposits."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5 p-4">
          {ownDeposits.length === 0 ? (
            <EmptyState
              icon={<Receipt className="h-4 w-4" />}
              title={isBn ? "এখনো কোনো জমা নেই" : "No deposits yet"}
              description={
                isBn
                  ? "আপনার মাসিক চাঁদা রেকর্ড করতে ফর্মটি ব্যবহার করুন।"
                  : "Use the form to record your monthly dues."
              }
            />
          ) : (
            <>
              <div className="space-y-2.5">
                {pagedHistory.items.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl border border-slate-100 p-3 dark:border-[#1F2937]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[16px] font-bold text-slate-900 tabular-nums dark:text-white">
                          {formatBdt(d.amountPoisha, { locale: lang })}
                        </p>
                        <p className="text-[12px] text-slate-500 tabular-nums dark:text-slate-400">
                          {formatDhakaDate(d.depositDate, lang)} ·{" "}
                          {formatPaymentMethodLabel(d.paymentMethod, lang)}
                        </p>
                      </div>
                      <Badge tone={statusToBadgeTone(d.status)}>
                        {translateDepositStatus(d.status, lang)}
                      </Badge>
                    </div>

                    <div className="mt-2 space-y-0.5 text-[12px] text-slate-600 dark:text-slate-300">
                      <p className="truncate">
                        {isBn ? "রেফারেন্স / TrxID" : "Ref / TrxID"}:{" "}
                        <span className="font-mono font-semibold">
                          {d.bankReference}
                        </span>
                      </p>
                      {d.hasProof ? (
                        <p className="inline-flex items-center gap-1 text-[#2E2A85] dark:text-[#A5B4FC]">
                          <Paperclip className="h-3 w-3" />
                          <span>
                            {isBn ? "রসিদ সংযুক্ত আছে" : "Receipt attached"}
                          </span>
                        </p>
                      ) : null}
                      {d.note ? (
                        <p className="truncate text-slate-500 dark:text-slate-400">
                          {d.note}
                        </p>
                      ) : null}
                      {d.status === "REJECTED" && d.rejectionReason ? (
                        <p className="mt-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                          {isBn ? "বাতিলের কারণ: " : "Reason: "}
                          {d.rejectionReason}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
              {pagedHistory.totalCount > historyPageSize ? (
                <div className="-mx-4 -mb-4 pt-2">
                  <PaginationControls
                    page={pagedHistory.page}
                    pageSize={historyPageSize}
                    totalCount={pagedHistory.totalCount}
                    onPageChange={setHistoryPage}
                  />
                </div>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
