"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, Landmark, Paperclip, X } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { AmountInput, FieldWrapper, Textarea } from "@/components/ui/input";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate, formatDhakaDateTime } from "@/lib/finance/dates";
import { formatBdt, parseBdtToPoisha, subtractPoisha } from "@/lib/finance/money";
import { translateFeedback } from "@/lib/i18n/feedback";
import type { BankReconciliationItem } from "@/lib/queries/admin";

export function ReconciliationView({
  currentLedgerBalancePoisha,
  reconciliations,
  defaultDate,
}: {
  currentLedgerBalancePoisha: number;
  reconciliations: BankReconciliationItem[];
  defaultDate: string;
}) {
  const router = useRouter();
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const [statementDate, setStatementDate] = React.useState(defaultDate);
  const [bankBalance, setBankBalance] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [statementFile, setStatementFile] = React.useState<File | null>(null);
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement | null>(null);

  const previewDifference = React.useMemo(() => {
    if (!bankBalance.trim()) return null;
    try {
      const bankPoisha = parseBdtToPoisha(bankBalance.trim());
      return subtractPoisha(bankPoisha, currentLedgerBalancePoisha);
    } catch {
      return null;
    }
  }, [bankBalance, currentLedgerBalancePoisha]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("statementDate", statementDate);
      formData.set("bankBalance", bankBalance.trim());
      if (notes.trim()) {
        formData.set("notes", notes.trim());
      }
      if (statementFile) {
        formData.set("statement", statementFile);
      }

      const res = await fetch("/api/admin/reconciliation", {
        method: "POST",
        body: formData,
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        id?: string;
      } | null;

      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: translateFeedback(
            payload?.error ?? "Failed to record reconciliation.",
            lang
          ),
        });
        return;
      }

      setFeedback({
        tone: "success",
        text: translateFeedback("Bank reconciliation snapshot recorded.", lang),
      });
      setBankBalance("");
      setNotes("");
      setStatementFile(null);
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } catch {
      setFeedback({
        tone: "error",
        text: isBn
          ? "নেটওয়ার্ক সমস্যার কারণে সংরক্ষণ করা যায়নি।"
          : "Network error while saving reconciliation.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-[#2E2A85] dark:text-[#A5B4FC]" />
            {isBn
              ? "ব্যাংক স্টেটমেন্ট রিকনসিলিয়েশন রেকর্ড করুন"
              : "Record Bank Statement Reconciliation"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "ব্যাংক স্টেটমেন্টের আসল ব্যালেন্সের সাথে অ্যাপের লেজার ব্যালেন্স মিলিয়ে দেখুন। এতে কোনো লেজার এন্ট্রি পরিবর্তিত হয় না।"
              : "Compare the actual bank statement balance against the application ledger balance. Recording a reconciliation never alters ledger entries."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4 sm:grid-cols-2 dark:border-[#1F2937] dark:bg-[#0F131C]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isBn ? "লেজার ব্যালেন্স" : "Authoritative Ledger Balance"}
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums dark:text-white">
                  {formatBdt(currentLedgerBalancePoisha, { locale: lang })}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isBn
                    ? "পার্থক্য (ব্যাংক − লেজার)"
                    : "Estimated Difference (Bank − Ledger)"}
                </p>
                <p
                  className={`mt-1 text-xl font-bold tabular-nums ${
                    previewDifference === null
                      ? "text-slate-400"
                      : previewDifference === 0
                        ? "text-emerald-500"
                        : "text-amber-500"
                  }`}
                >
                  {previewDifference === null
                    ? isBn
                      ? "ব্যাংক ব্যালেন্স লিখুন"
                      : "Enter bank balance"
                    : formatBdt(previewDifference, {
                        showPlusSign: true,
                        locale: lang,
                      })}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                id="recon-date"
                label={isBn ? "ব্যাংক স্টেটমেন্টের তারিখ" : "Bank Statement Date"}
                required
              >
                <DatePicker
                  id="recon-date"
                  value={statementDate}
                  onChange={setStatementDate}
                />
              </FieldWrapper>

              <FieldWrapper
                id="recon-bank-balance"
                label={
                  isBn
                    ? "ব্যাংক স্টেটমেন্ট ব্যালেন্স (টাকা)"
                    : "Bank Statement Balance (BDT)"
                }
                required
              >
                <AmountInput
                  id="recon-bank-balance"
                  placeholder="100000.00"
                  value={bankBalance}
                  onValueChange={setBankBalance}
                  required
                />
              </FieldWrapper>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                id="recon-notes"
                label={isBn ? "নোট / মন্তব্য" : "Reconciliation Notes"}
                hint={
                  isBn
                    ? "কোনো পার্থক্য থাকলে কারণ লিখুন (যেমন: ব্যাংক মুনাফা বা ব্যাংক চার্জ)।"
                    : "Document reasons for any variance (e.g., pending bank profit, bank fee)."
                }
              >
                <Textarea
                  id="recon-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </FieldWrapper>

              <FieldWrapper
                id="recon-statement-file"
                label={
                  isBn
                    ? "ব্যাংক স্টেটমেন্ট ফাইল (ঐচ্ছিক)"
                    : "Bank Statement Attachment (Optional)"
                }
                hint={
                  isBn
                    ? "PDF বা ছবি (সর্বোচ্চ ৫ মেগাবাইট)।"
                    : "PDF or image up to 5 MB."
                }
              >
                <div className="space-y-2">
                  <input
                    ref={fileRef}
                    id="recon-statement-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => setStatementFile(e.target.files?.[0] ?? null)}
                    className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-full file:border-0 file:bg-[#EEEDFB] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[#2E2A85] hover:file:bg-[#E3E1F8] dark:text-slate-300 dark:file:bg-[#4F46E5]/15 dark:file:text-[#C7D2FE]"
                  />
                  {statementFile ? (
                    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#EEEDFB] px-3 py-1 text-xs font-semibold text-[#2E2A85] dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE]">
                      <Paperclip className="h-3 w-3 shrink-0" />
                      <span className="truncate">{statementFile.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setStatementFile(null);
                          if (fileRef.current) fileRef.current.value = "";
                        }}
                        aria-label="Remove statement"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ) : null}
                </div>
              </FieldWrapper>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                pill
                className="w-full sm:w-auto"
                isLoading={submitting}
              >
                {isBn ? "রিকনসিলিয়েশন সংরক্ষণ করুন" : "Record Reconciliation"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {isBn ? "রিকনসিলিয়েশন ইতিহাস" : "Reconciliation History"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "ব্যাংক স্টেটমেন্ট ও সোসাইটি লেজারের তুলনামূলক অপরিবর্তনীয় রেকর্ড।"
              : "Immutable snapshots comparing bank statements with the society ledger."}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {reconciliations.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title={
                  isBn
                    ? "এখনো কোনো রিকনসিলিয়েশন নেই"
                    : "No reconciliations recorded yet"
                }
                description={
                  isBn
                    ? "ব্যাংক ব্যালেন্সের সাথে লেজার মেলাতে উপরের ফর্মটি ব্যবহার করুন।"
                    : "Use the form above to verify your bank statement against the ledger."
                }
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100 sm:hidden dark:divide-[#1F2937]">
                {reconciliations.map((r) => (
                  <div key={r.id} className="space-y-2.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                        {formatDhakaDate(r.statementDate, lang)}
                      </span>
                      <Badge tone={r.differencePoisha === 0 ? "success" : "warning"}>
                        {formatBdt(r.differencePoisha, {
                          showPlusSign: true,
                          locale: lang,
                        })}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-2.5 text-xs dark:bg-[#1B2130]">
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">
                          {isBn ? "ব্যাংক ব্যালেন্স" : "Bank"}
                        </p>
                        <p className="mt-0.5 font-bold text-slate-900 tabular-nums dark:text-white">
                          {formatBdt(r.bankBalancePoisha, { locale: lang })}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">
                          {isBn ? "লেজার ব্যালেন্স" : "Ledger"}
                        </p>
                        <p className="mt-0.5 font-bold text-slate-900 tabular-nums dark:text-white">
                          {formatBdt(r.ledgerBalancePoisha, { locale: lang })}
                        </p>
                      </div>
                    </div>
                    {r.notes ? (
                      <p className="text-xs text-slate-600 dark:text-slate-300">{r.notes}</p>
                    ) : null}
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        {r.reconciledByName} · {formatDhakaDateTime(r.createdAt, lang)}
                      </p>
                      {r.statementPath ? (
                        <a
                          href={`/api/admin/reconciliation/${r.id}/statement`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[#EEEDFB] px-2.5 py-1 text-[11px] font-semibold text-[#2E2A85] dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE]"
                        >
                          <Eye className="h-3 w-3" />
                          <span>{isBn ? "স্টেটমেন্ট" : "Statement"}</span>
                        </a>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>{isBn ? "তারিখ" : "Statement Date"}</Th>
                      <Th className="text-right">
                        {isBn ? "ব্যাংক ব্যালেন্স" : "Bank Balance"}
                      </Th>
                      <Th className="text-right">
                        {isBn ? "লেজার ব্যালেন্স" : "Ledger Balance"}
                      </Th>
                      <Th className="text-right">
                        {isBn ? "পার্থক্য" : "Difference"}
                      </Th>
                      <Th>{isBn ? "নোট ও ফাইল" : "Notes & File"}</Th>
                      <Th>{isBn ? "সম্পাদনকারী" : "Reconciled By"}</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-[#1F2937] dark:bg-[#151A25]">
                    {reconciliations.map((r) => (
                      <tr key={r.id}>
                        <Td className="whitespace-nowrap tabular-nums">
                          {formatDhakaDate(r.statementDate, lang)}
                        </Td>
                        <Td className="text-right font-bold tabular-nums">
                          {formatBdt(r.bankBalancePoisha, { locale: lang })}
                        </Td>
                        <Td className="text-right text-slate-600 tabular-nums dark:text-slate-400">
                          {formatBdt(r.ledgerBalancePoisha, { locale: lang })}
                        </Td>
                        <Td className="text-right tabular-nums">
                          <Badge
                            tone={r.differencePoisha === 0 ? "success" : "warning"}
                          >
                            {formatBdt(r.differencePoisha, {
                              showPlusSign: true,
                              locale: lang,
                            })}
                          </Badge>
                        </Td>
                        <Td className="max-w-xs text-xs text-slate-600 dark:text-slate-300">
                          <p>{r.notes || "—"}</p>
                          {r.statementPath ? (
                            <a
                              href={`/api/admin/reconciliation/${r.id}/statement`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex items-center gap-1 font-semibold text-[#2E2A85] hover:underline dark:text-[#A5B4FC]"
                            >
                              <Eye className="h-3 w-3" />
                              <span>{isBn ? "স্টেটমেন্ট দেখুন" : "View statement"}</span>
                            </a>
                          ) : null}
                        </Td>
                        <Td className="text-xs text-slate-500 dark:text-slate-400">
                          <div>{r.reconciledByName}</div>
                          <div>{formatDhakaDateTime(r.createdAt, lang)}</div>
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
