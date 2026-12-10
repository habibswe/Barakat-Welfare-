"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { DatabaseBackup, Download, FileJson, Upload } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { formatDhakaDateTime } from "@/lib/finance/dates";
import { formatLocalizedNumber } from "@/lib/finance/money";

interface ParsedBackupPreview {
  fileName: string;
  rawPayload: unknown;
  exportedAt: string | null;
  membersCount: number;
  depositsCount: number;
  expensesCount: number;
  ledgerCount: number;
  storageCount: number;
}

export function BackupRestoreCard() {
  const router = useRouter();
  const { lang } = usePreferences();
  const isBn = lang === "bn";
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [downloading, setDownloading] = React.useState(false);
  const [restoring, setRestoring] = React.useState(false);
  const [preview, setPreview] = React.useState<ParsedBackupPreview | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [confirmPhrase, setConfirmPhrase] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  async function handleDownloadBackup() {
    setFeedback(null);
    setDownloading(true);
    try {
      const response = await fetch("/api/admin/backup", {
        method: "GET",
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        setFeedback({
          tone: "error",
          text:
            body?.error ??
            (isBn ? "ব্যাকআপ ডাউনলোড করা যায়নি।" : "Failed to download backup."),
        });
        return;
      }

      const disposition = response.headers.get("Content-Disposition") ?? "";
      const filenameMatch = /filename="([^"]+)"/.exec(disposition);
      const filename = filenameMatch?.[1] ?? "barakat-welfare-backup.json";

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      setFeedback({
        tone: "success",
        text: isBn
          ? `পূর্ণ ব্যাকআপ (${filename}) সফলভাবে ডাউনলোড হয়েছে।`
          : `Full backup (${filename}) downloaded to your device.`,
      });
    } catch {
      setFeedback({
        tone: "error",
        text: isBn
          ? "ব্যাকআপ ডাউনলোড করার সময় সমস্যা হয়েছে।"
          : "Network error while downloading backup.",
      });
    } finally {
      setDownloading(false);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setFeedback(null);
    const file = e.target.files?.[0];
    if (!file) {
      setPreview(null);
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (parsed.version !== 1 || typeof parsed.groupId !== "string") {
        setPreview(null);
        setFeedback({
          tone: "error",
          text: isBn
            ? "সঠিক Barakat Welfare Society ব্যাকআপ (.json) ফাইল নির্বাচন করুন।"
            : "Please select a valid Barakat Welfare Society (.json) backup file.",
        });
        return;
      }

      const getLen = (key: string) =>
        Array.isArray(parsed[key]) ? (parsed[key] as unknown[]).length : 0;

      setPreview({
        fileName: file.name,
        rawPayload: parsed,
        exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : null,
        membersCount: getLen("group_members"),
        depositsCount: getLen("deposits"),
        expensesCount: getLen("expenses"),
        ledgerCount: getLen("ledger_entries"),
        storageCount: getLen("storageFiles"),
      });
    } catch {
      setPreview(null);
      setFeedback({
        tone: "error",
        text: isBn
          ? "ফাইলটি পড়া যায়নি। সঠিক JSON ব্যাকআপ ফাইল দিন।"
          : "Unable to parse JSON backup file.",
      });
    }
  }

  async function handleConfirmRestore() {
    if (!preview || confirmPhrase.trim().toUpperCase() !== "RESTORE") {
      return;
    }

    setFeedback(null);
    setRestoring(true);
    try {
      const response = await fetch("/api/admin/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preview.rawPayload),
      });

      const body = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;

      if (!response.ok || !body?.ok) {
        setFeedback({
          tone: "error",
          text:
            body?.error ??
            (isBn ? "ডাটা রিস্টোর করা যায়নি।" : "Failed to restore backup."),
        });
        return;
      }

      setConfirmOpen(false);
      setConfirmPhrase("");
      setPreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setFeedback({
        tone: "success",
        text: isBn
          ? "ব্যাকআপ থেকে সব ডাটা সফলভাবে রিস্টোর করা হয়েছে!"
          : "All society data has been restored successfully from backup!",
      });
      router.refresh();
    } catch {
      setFeedback({
        tone: "error",
        text: isBn
          ? "ডাটা রিস্টোর করার সময় নেটওয়ার্ক সমস্যা হয়েছে।"
          : "Network error while restoring backup.",
      });
    } finally {
      setRestoring(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F1F0FB] text-[#2E2A85] dark:bg-indigo-950/60 dark:text-[#4F46E5]">
            <DatabaseBackup className="h-4 w-4" />
          </span>
          <div>
            <CardTitle>
              {isBn
                ? "পূর্ণ ডাটা ব্যাকআপ ও রিস্টোর (সুপার অ্যাডমিন)"
                : "Full Data Backup & Restore (Super Admin)"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "সমিতির সব সদস্য, জমা, চাঁদা, খরচ, লেজার, অডিট লগ এবং রসিদ লোকাল পিসিতে ডাউনলোড করুন অথবা ব্যাকআপ থেকে রিস্টোর করুন।"
                : "Download all society members, deposits, contributions, expenses, ledger entries, audit logs, and files to your PC, or restore from a backup."}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}

        {/* Export / Download Section */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[#2E2A85]/15 bg-[#F1F0FB]/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#4F46E5]/30 dark:bg-indigo-950/25">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isBn ? "১. পূর্ণ ব্যাকআপ ডাউনলোড" : "1. Download Full Backup"}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {isBn
                ? "সব টেবিল (নোটিফিকেশন ও রিকনসিলিয়েশনসহ) এবং আপলোডকৃত রসিদ/ব্যাংক স্টেটমেন্টসহ একটি .json ফাইল সেভ হবে।"
                : "Exports all society tables (including notifications & reconciliations) and stored receipts/statements into a single .json archive."}
            </p>
          </div>
          <Button
            type="button"
            pill
            isLoading={downloading}
            onClick={handleDownloadBackup}
            className="w-full shrink-0 sm:w-auto"
          >
            <Download className="h-4 w-4" />
            <span>
              {isBn ? "ব্যাকআপ ডাউনলোড (.json)" : "Download Backup (.json)"}
            </span>
          </Button>
        </div>

        {/* Restore Section */}
        <div className="space-y-4 rounded-2xl border border-slate-200/80 p-4 dark:border-[#1F2937]">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isBn ? "২. ব্যাকআপ থেকে রিস্টোর করুন" : "2. Restore from Backup File"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? "সতর্কতা: রিস্টোর করলে বর্তমান সোসাইটির ডাটা নির্বাচিত ব্যাকআপ ফাইলের ডাটা দিয়ে প্রতিস্থাপিত হবে।"
                : "Warning: Restoring replaces current society records with the contents of the uploaded backup file."}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileSelect}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-full file:border-0 file:bg-[#F1F0FB] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[#2E2A85] hover:file:bg-[#E7E5F6] dark:text-slate-300 dark:file:bg-indigo-950/60 dark:file:text-indigo-300"
            />
          </div>

          {preview ? (
            <div className="space-y-3 rounded-2xl bg-[#F8F9FC] p-4 dark:bg-[#0F131C]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <FileJson className="h-4 w-4 text-[#2E2A85] dark:text-[#4F46E5]" />
                  <span>{preview.fileName}</span>
                </div>
                {preview.exportedAt ? (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isBn ? "তৈরি:" : "Exported:"}{" "}
                    {formatDhakaDateTime(preview.exportedAt, lang)}
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
                {[
                  { label: isBn ? "সদস্য" : "Members", value: preview.membersCount },
                  { label: isBn ? "জমা" : "Deposits", value: preview.depositsCount },
                  { label: isBn ? "খরচ" : "Expenses", value: preview.expensesCount },
                  { label: isBn ? "লেজার" : "Ledger", value: preview.ledgerCount },
                  { label: isBn ? "ফাইল" : "Files", value: preview.storageCount },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl bg-white p-2.5 text-center shadow-2xs dark:bg-[#151A25]"
                  >
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {stat.label}
                    </p>
                    <p className="mt-0.5 font-bold text-[#2E2A85] tabular-nums dark:text-indigo-300">
                      {formatLocalizedNumber(stat.value, lang)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="danger"
                  pill
                  onClick={() => {
                    setConfirmPhrase("");
                    setConfirmOpen(true);
                  }}
                >
                  <Upload className="h-4 w-4" />
                  <span>{isBn ? "ডাটা রিস্টোর করুন" : "Restore Backup"}</span>
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </CardContent>

      <ConfirmDialog
        open={confirmOpen}
        title={isBn ? "ব্যাকআপ রিস্টোর নিশ্চিত করুন" : "Confirm Full Data Restore"}
        description={
          isBn
            ? "এটি বর্তমান সব সোসাইটি রেকর্ড মুছে নির্বাচিত ব্যাকআপ ফাইল থেকে ডাটা বসাবে। নিশ্চিত করতে নিচে RESTORE লিখুন।"
            : "This will replace all current society records with the selected backup file. Type RESTORE below to proceed."
        }
        confirmLabel={isBn ? "হ্যাঁ, রিস্টোর করুন" : "Yes, Restore Data"}
        variant="danger"
        isSubmitting={restoring}
        confirmDisabled={confirmPhrase.trim().toUpperCase() !== "RESTORE"}
        onCancel={() => {
          if (!restoring) setConfirmOpen(false);
        }}
        onConfirm={handleConfirmRestore}
      >
        <div className="mt-3">
          <Input
            value={confirmPhrase}
            onChange={(e) => setConfirmPhrase(e.target.value)}
            placeholder="RESTORE"
            aria-label="Type RESTORE to confirm"
          />
        </div>
      </ConfirmDialog>
    </Card>
  );
}
