"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  PlusCircle,
  Search,
  X,
  XCircle,
} from "lucide-react";
import {
  approveDepositAction,
  rejectDepositAction,
  submitDepositForMemberAction,
} from "@/actions/deposits";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge, statusToBadgeTone } from "@/components/ui/badge";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { AmountInput, FieldWrapper, Input, Select, Textarea } from "@/components/ui/input";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { PaginationControls } from "@/components/ui/pagination";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate, formatMonthShort } from "@/lib/finance/dates";
import { formatBdt, formatLocalizedNumber } from "@/lib/finance/money";
import {
  formatDepositMonthDuplicateMessage,
  translateFeedback,
} from "@/lib/i18n/feedback";
import { translateDepositStatus } from "@/lib/i18n/labels";
import { slicePage } from "@/lib/pagination";
import type { DepositSummaryItem } from "@/lib/queries/financial";
import { formatPaymentMethodLabel } from "@/types/domain";

interface ProofPreviewState {
  depositId: string;
  signedUrl: string;
  mimeType: string;
  originalFilename: string;
}

export interface ActiveMemberOption {
  id: string;
  userId: string;
  fullName: string;
  username: string | null;
}

export function AdminDepositsQueue({
  deposits,
  currentUserId,
  isSuperAdmin = false,
  activeMembers = [],
  defaultDate = "",
  monthlyExpectedBdt = "5000.00",
}: {
  deposits: DepositSummaryItem[];
  currentUserId: string;
  isSuperAdmin?: boolean;
  activeMembers?: ActiveMemberOption[];
  defaultDate?: string;
  monthlyExpectedBdt?: string;
}) {
  const router = useRouter();
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  // Super Admin proxy deposit form state
  const defaultTargetMember =
    activeMembers.find((m) => m.userId !== currentUserId)?.id ??
    activeMembers[0]?.id ??
    "";
  const [proxyMemberId, setProxyMemberId] = React.useState(defaultTargetMember);
  const [proxyAmount, setProxyAmount] = React.useState(monthlyExpectedBdt);
  const [proxyDate, setProxyDate] = React.useState(defaultDate);
  const [proxyMethod, setProxyMethod] = React.useState<
    "BANK" | "CASH" | "BKASH" | "NAGAD"
  >("CASH");
  const [proxyNote, setProxyNote] = React.useState("");
  const [proxyAlert, setProxyAlert] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [submittingProxy, setSubmittingProxy] = React.useState(false);

  const proxyYearMonth = proxyDate.slice(0, 7);
  const existingProxyMonthDeposit = React.useMemo(
    () =>
      deposits.find(
        (d) =>
          d.memberId === proxyMemberId &&
          d.depositDate.slice(0, 7) === proxyYearMonth &&
          d.status !== "REJECTED"
      ) ?? null,
    [deposits, proxyMemberId, proxyYearMonth]
  );

  const selectedProxyMember = activeMembers.find((m) => m.id === proxyMemberId);
  const existingProxyMonthWarning = existingProxyMonthDeposit
    ? formatDepositMonthDuplicateMessage(
        proxyYearMonth,
        existingProxyMonthDeposit.status === "APPROVED"
          ? "APPROVED"
          : "PENDING",
        lang,
        selectedProxyMember?.fullName
      )
    : null;

  const [filter, setFilter] = React.useState<"PENDING" | "ALL">("PENDING");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const pageSize = 15;
  const [actionAlert, setActionAlert] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const [approveTarget, setApproveTarget] =
    React.useState<DepositSummaryItem | null>(null);
  const [rejectTarget, setRejectTarget] =
    React.useState<DepositSummaryItem | null>(null);
  const [rejectionReason, setRejectionReason] = React.useState("");
  const [processing, setProcessing] = React.useState(false);

  const [proofLoadingId, setProofLoadingId] = React.useState<string | null>(null);
  const [proofPreview, setProofPreview] =
    React.useState<ProofPreviewState | null>(null);

  const filteredDeposits = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return deposits.filter((d) => {
      if (filter === "PENDING" && d.status !== "PENDING") return false;
      if (!q) return true;
      return (
        d.memberName.toLowerCase().includes(q) ||
        d.bankReference.toLowerCase().includes(q) ||
        d.memberEmail.toLowerCase().includes(q)
      );
    });
  }, [deposits, filter, search]);

  const paged = React.useMemo(
    () => slicePage(filteredDeposits, page, pageSize),
    [filteredDeposits, page]
  );
  const displayed = paged.items;

  const pendingCount = deposits.filter((d) => d.status === "PENDING").length;

  async function handleViewProof(depositId: string) {
    setActionAlert(null);
    setProofLoadingId(depositId);
    try {
      const res = await fetch(`/api/admin/deposits/${depositId}/proof`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        signedUrl?: string;
        mimeType?: string;
        originalFilename?: string;
        error?: string;
      };
      if (!res.ok || !data.signedUrl) {
        setActionAlert({
          tone: "error",
          text: translateFeedback(
            data.error ?? "Unable to load payment proof.",
            lang
          ),
        });
        return;
      }
      setProofPreview({
        depositId,
        signedUrl: data.signedUrl,
        mimeType: data.mimeType ?? "application/octet-stream",
        originalFilename: data.originalFilename ?? "payment-proof",
      });
    } catch {
      setActionAlert({
        tone: "error",
        text: isBn
          ? "পেমেন্ট স্লিপ লিংক লোড করতে ব্যর্থ হয়েছে।"
          : "Failed to request signed proof URL.",
      });
    } finally {
      setProofLoadingId(null);
    }
  }

  async function confirmApprove() {
    if (!approveTarget) return;
    setProcessing(true);
    setActionAlert(null);
    try {
      const res = await approveDepositAction({ depositId: approveTarget.id });
      setActionAlert({
        tone: res.ok ? "success" : "error",
        text: translateFeedback(res.message, lang),
      });
      if (res.ok) {
        setApproveTarget(null);
        router.refresh();
      }
    } finally {
      setProcessing(false);
    }
  }

  async function confirmReject() {
    if (!rejectTarget) return;
    setProcessing(true);
    setActionAlert(null);
    try {
      const res = await rejectDepositAction({
        depositId: rejectTarget.id,
        reason: rejectionReason,
      });
      setActionAlert({
        tone: res.ok ? "success" : "error",
        text: translateFeedback(res.message, lang),
      });
      if (res.ok) {
        setRejectTarget(null);
        setRejectionReason("");
        router.refresh();
      }
    } finally {
      setProcessing(false);
    }
  }

  async function handleProxyDeposit(e: React.FormEvent) {
    e.preventDefault();
    if (!proxyMemberId) return;
    setProxyAlert(null);
    setSubmittingProxy(true);
    try {
      const res = await submitDepositForMemberAction({
        targetMemberId: proxyMemberId,
        amount: proxyAmount.trim(),
        depositDate: proxyDate,
        paymentMethod: proxyMethod,
        note: proxyNote.trim() || undefined,
      });

      setProxyAlert({
        tone: res.ok ? "success" : "error",
        text: translateFeedback(res.message, lang),
      });
      if (res.ok) {
        setProxyNote("");
        router.refresh();
      }
    } finally {
      setSubmittingProxy(false);
    }
  }

  return (
    <div className="space-y-4">
      {isSuperAdmin && activeMembers.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PlusCircle className="h-4 w-4 text-[#2E2A85] dark:text-[#A5B4FC]" />
              {isBn
                ? "সদস্যের পক্ষে জমা এন্ট্রি (সুপার অ্যাডমিন)"
                : "Record Deposit for Member (Super Admin)"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "যেকোনো সক্রিয় সদস্যের (নিজেরসহ) পক্ষে জমা এন্ট্রি দিন। এন্ট্রি দেওয়ার সাথে সাথেই তা অনুমোদিত হয়ে লেজারে যুক্ত হবে।"
                : "Record a deposit on behalf of any active member (including yourself). Entries are auto-approved and credited to the ledger."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProxyDeposit} className="space-y-4">
              {proxyAlert ? (
                <Alert tone={proxyAlert.tone}>{proxyAlert.text}</Alert>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FieldWrapper
                  id="proxy-member"
                  label={isBn ? "সদস্য নির্বাচন করুন" : "Select Member"}
                  required
                >
                  <Select
                    id="proxy-member"
                    value={proxyMemberId}
                    onChange={(e) => setProxyMemberId(e.target.value)}
                    required
                  >
                    {activeMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName}
                        {m.username ? ` (@${m.username})` : ""}
                      </option>
                    ))}
                  </Select>
                </FieldWrapper>

                <FieldWrapper
                  id="proxy-amount"
                  label={isBn ? "জমার পরিমাণ (টাকা)" : "Deposit Amount (BDT)"}
                  required
                >
                  <AmountInput
                    id="proxy-amount"
                    placeholder="5000.00"
                    value={proxyAmount}
                    onValueChange={setProxyAmount}
                    required
                  />
                </FieldWrapper>

                <FieldWrapper
                  id="proxy-date"
                  label={isBn ? "জমার তারিখ" : "Deposit Date"}
                  required
                >
                  <DatePicker
                    id="proxy-date"
                    value={proxyDate}
                    onChange={setProxyDate}
                  />
                </FieldWrapper>

                <FieldWrapper
                  id="proxy-method"
                  label={isBn ? "পেমেন্ট মাধ্যম" : "Payment Method"}
                  required
                >
                  <Select
                    id="proxy-method"
                    value={proxyMethod}
                    onChange={(e) =>
                      setProxyMethod(
                        e.target.value as "BANK" | "CASH" | "BKASH" | "NAGAD"
                      )
                    }
                  >
                    <option value="CASH">
                      {isBn ? "নগদ / হাতে-হাতে" : "Cash / Hand-to-Hand"}
                    </option>
                    <option value="BANK">
                      {isBn ? "ব্যাংক ট্রান্সফার" : "Bank Transfer"}
                    </option>
                    <option value="BKASH">{isBn ? "বিকাশ" : "bKash"}</option>
                    <option value="NAGAD">
                      {isBn ? "নগদ (মোবাইল)" : "Nagad"}
                    </option>
                  </Select>
                </FieldWrapper>
              </div>

              {proxyMethod === "BKASH" || proxyMethod === "NAGAD" ? (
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
                    : "When sending via bKash or Nagad, the sender must include cash-out / transfer charges so the net deposit remains full."}
                </Alert>
              ) : null}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <FieldWrapper
                    id="proxy-note"
                    label={isBn ? "নোট (ঐচ্ছিক)" : "Note (Optional)"}
                  >
                    <Input
                      id="proxy-note"
                      placeholder={
                        isBn
                          ? "যেমন: হাতে নগদ সংগ্রহ / ব্রাঞ্চের নাম"
                          : "e.g. Collected in cash / branch details"
                      }
                      value={proxyNote}
                      onChange={(e) => setProxyNote(e.target.value)}
                    />
                  </FieldWrapper>
                </div>
                <Button
                  type="submit"
                  pill
                  className="w-full sm:w-auto"
                  isLoading={submittingProxy}
                  disabled={Boolean(existingProxyMonthDeposit)}
                >
                  {isBn ? "সদস্যের পক্ষে জমা দিন" : "Record Member Deposit"}
                </Button>
              </div>

              {existingProxyMonthWarning ? (
                <Alert tone="warning">{existingProxyMonthWarning}</Alert>
              ) : null}
            </form>
          </CardContent>
        </Card>
      ) : null}

      {actionAlert ? (
        <Alert tone={actionAlert.tone}>{actionAlert.text}</Alert>
      ) : null}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              {isBn ? "ডিপোজিট যাচাই কিউ" : "Deposit Verification Queue"}
            </CardTitle>
            <CardDescription>
              {isSuperAdmin
                ? isBn
                  ? "অনুমোদনের আগে জমার তথ্য যাচাই করুন।"
                  : "Verify deposit records before approving."
                : isBn
                ? "অনুমোদনের আগে জমার তথ্য যাচাই করুন। অ্যাডমিনের নিজের জমা অন্য অ্যাডমিন বা সুপার অ্যাডমিন অনুমোদন করবেন।"
                : "Verify deposit records before approving. Admin self-approval is not allowed; another admin or super admin must review."}
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={
                  isBn ? "সদস্য বা রেফ খুঁজুন..." : "Search member or ref..."
                }
                className="h-9 pl-8 sm:w-52"
                aria-label="Search deposits"
              />
            </div>
            <SegmentedControl
              value={filter}
              onChange={(nextVal) => {
                setFilter(nextVal);
                setPage(1);
              }}
              options={[
                {
                  value: "PENDING",
                  label: isBn
                    ? `অপেক্ষমাণ (${formatLocalizedNumber(pendingCount, lang)})`
                    : `Pending (${pendingCount})`,
                },
                {
                  value: "ALL",
                  label: isBn
                    ? `সকল (${formatLocalizedNumber(deposits.length, lang)})`
                    : `All (${deposits.length})`,
                },
              ]}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {displayed.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title={
                  filter === "PENDING"
                    ? isBn
                      ? "কোনো অপেক্ষমাণ ডিপোজিট নেই"
                      : "No pending deposits"
                    : isBn
                    ? "এখনো কোনো ডিপোজিট নেই"
                    : "No deposits recorded yet"
                }
                description={
                  isBn
                    ? "সদস্যদের জমা করা ডিপোজিট যাচাইয়ের জন্য এখানে আসবে।"
                    : "Submitted member deposits awaiting verification will appear here."
                }
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100 sm:hidden dark:divide-[#1F2937]">
                {displayed.map((d) => {
                  const cannotSelfReview = !isSuperAdmin && d.submittedBy === currentUserId;
                  return (
                    <div key={d.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <MemberAvatar
                            name={d.memberName}
                            seed={d.memberId}
                            sizeClass="h-9 w-9 text-xs"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900 dark:text-white">
                              {d.memberName}
                            </p>
                            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                              {formatDhakaDate(d.depositDate, lang)} ·{" "}
                              {formatPaymentMethodLabel(d.paymentMethod, lang)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-900 tabular-nums dark:text-white">
                            {formatBdt(d.amountPoisha, { locale: lang })}
                          </p>
                          <Badge tone={statusToBadgeTone(d.status)}>
                            {translateDepositStatus(d.status, lang)}
                          </Badge>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-mono font-semibold">{d.bankReference}</span>{" "}
                        ·{" "}
                        {d.requestedAllocations.length === 0
                          ? isBn
                            ? "অবরাদ্দকৃত ক্রেডিট"
                            : "Unallocated credit"
                          : d.requestedAllocations
                              .map(
                                (a) =>
                                  `${formatMonthShort(a.year, a.month, lang)}: ৳${formatLocalizedNumber(a.amount, lang)}`
                              )
                              .join(", ")}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {d.hasProof ? (
                          <Button
                            size="sm"
                            variant="soft"
                            isLoading={proofLoadingId === d.id}
                            onClick={() => handleViewProof(d.id)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {isBn ? "স্লিপ দেখুন" : "View Slip"}
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {isBn ? "স্লিপ নেই" : "No slip"}
                          </span>
                        )}

                        {d.status === "PENDING" ? (
                          cannotSelfReview ? (
                            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                              {isBn
                                ? "অন্য অ্যাডমিন যাচাই করবেন"
                                : "Other admin must review"}
                            </span>
                          ) : (
                            <div className="flex w-full gap-2 pt-1">
                              <Button
                                size="sm"
                                pill
                                variant="success"
                                className="flex-1"
                                onClick={() => setApproveTarget(d)}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {isBn ? "অনুমোদন" : "Approve"}
                              </Button>
                              <Button
                                size="sm"
                                pill
                                variant="danger"
                                className="flex-1"
                                onClick={() => {
                                  setRejectionReason("");
                                  setRejectTarget(d);
                                }}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                {isBn ? "বাতিল" : "Reject"}
                              </Button>
                            </div>
                          )
                        ) : (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {d.reviewedByName ?? (isBn ? "পর্যালোচিত" : "Reviewed")}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>{isBn ? "সদস্য" : "Member"}</Th>
                      <Th>{isBn ? "তারিখ ও মাধ্যম" : "Date & Method"}</Th>
                      <Th className="text-right">{isBn ? "পরিমাণ" : "Amount"}</Th>
                      <Th>{isBn ? "বরাদ্দ / ক্রেডিট" : "Intended Months"}</Th>
                      <Th>{isBn ? "স্লিপ" : "Proof"}</Th>
                      <Th>{isBn ? "অবস্থা" : "Status"}</Th>
                      <Th className="text-right">{isBn ? "অ্যাকশন" : "Actions"}</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-[#1F2937] dark:bg-[#151A25]">
                    {displayed.map((d) => {
                      const cannotSelfReview = !isSuperAdmin && d.submittedBy === currentUserId;
                      return (
                        <tr key={d.id}>
                          <Td>
                            <div className="flex items-center gap-2.5">
                              <MemberAvatar
                                name={d.memberName}
                                seed={d.memberId}
                                sizeClass="h-8 w-8 text-[11px]"
                              />
                              <div>
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {d.memberName}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                  {d.memberEmail.endsWith("@member.barakat.local")
                                    ? isBn
                                      ? "ইউজারনেম লগইন"
                                      : "Username login"
                                    : d.memberEmail}
                                </div>
                              </div>
                            </div>
                          </Td>
                          <Td>
                            <div className="whitespace-nowrap tabular-nums">
                              {formatDhakaDate(d.depositDate, lang)} ·{" "}
                              <span className="font-medium text-slate-700 dark:text-slate-200">
                                {formatPaymentMethodLabel(d.paymentMethod, lang)}
                              </span>
                            </div>
                            <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                              {d.bankReference}
                            </div>
                          </Td>
                          <Td className="text-right font-bold tabular-nums">
                            {formatBdt(d.amountPoisha, { locale: lang })}
                          </Td>
                          <Td className="text-xs text-slate-600 dark:text-slate-400">
                            {d.requestedAllocations.length === 0
                              ? isBn
                                ? "অবরাদ্দকৃত ক্রেডিট"
                                : "Unallocated credit"
                              : d.requestedAllocations
                                  .map(
                                    (a) =>
                                      `${formatMonthShort(a.year, a.month, lang)}: ৳${formatLocalizedNumber(a.amount, lang)}`
                                  )
                                  .join(", ")}
                          </Td>
                          <Td>
                            {d.hasProof ? (
                              <Button
                                size="sm"
                                variant="soft"
                                isLoading={proofLoadingId === d.id}
                                onClick={() => handleViewProof(d.id)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                {isBn ? "স্লিপ দেখুন" : "View Slip"}
                              </Button>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {isBn ? "নেই" : "None"}
                              </span>
                            )}
                          </Td>
                          <Td>
                            <Badge tone={statusToBadgeTone(d.status)}>
                              {translateDepositStatus(d.status, lang)}
                            </Badge>
                          </Td>
                          <Td className="text-right">
                            {d.status === "PENDING" ? (
                              cannotSelfReview ? (
                                <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                                  {isBn
                                    ? "অন্য অ্যাডমিন যাচাই করবেন"
                                    : "Other admin must review"}
                                </span>
                              ) : (
                                <div className="flex justify-end gap-2">
                                  <Button
                                    size="sm"
                                    variant="success"
                                    onClick={() => setApproveTarget(d)}
                                  >
                                    {isBn ? "অনুমোদন" : "Approve"}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="danger"
                                    onClick={() => {
                                      setRejectionReason("");
                                      setRejectTarget(d);
                                    }}
                                  >
                                    {isBn ? "বাতিল" : "Reject"}
                                  </Button>
                                </div>
                              )
                            ) : (
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                {d.reviewedByName ?? (isBn ? "পর্যালোচিত" : "Reviewed")}
                              </span>
                            )}
                          </Td>
                        </tr>
                      );
                    })}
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

      {/* Approve Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(approveTarget)}
        title={isBn ? "সদস্যের ডিপোজিট অনুমোদন করুন" : "Approve Member Deposit"}
        description={
          approveTarget
            ? isBn
              ? `${approveTarget.memberName}-এর ${formatBdt(approveTarget.amountPoisha, { locale: lang })} (রেফ: ${approveTarget.bankReference}) অনুমোদন করবেন? এতে লেজারে যাচাইকৃত জমা যুক্ত হবে।`
              : `Approve ${formatBdt(approveTarget.amountPoisha)} from ${approveTarget.memberName} (Ref: ${approveTarget.bankReference})? This atomically creates one verified ledger credit and applies intended allocations.`
            : ""
        }
        confirmLabel={
          isBn ? "অনুমোদন ও লেজারে যোগ করুন" : "Approve & Credit Ledger"
        }
        isSubmitting={processing}
        onConfirm={confirmApprove}
        onCancel={() => setApproveTarget(null)}
      />

      {/* Reject Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title={isBn ? "ডিপোজিট বাতিল করুন" : "Reject Deposit Submission"}
        description={
          rejectTarget
            ? isBn
              ? `${rejectTarget.memberName}-এর ${formatBdt(rejectTarget.amountPoisha, { locale: lang })} বাতিল করবেন? বাতিল ডিপোজিট ব্যালেন্সে প্রভাব ফেলে না।`
              : `Reject ${formatBdt(rejectTarget.amountPoisha)} from ${rejectTarget.memberName}? Rejected deposits never alter the verified ledger balance.`
            : ""
        }
        confirmLabel={isBn ? "ডিপোজিট বাতিল করুন" : "Reject Deposit"}
        variant="danger"
        isSubmitting={processing}
        onConfirm={confirmReject}
        onCancel={() => setRejectTarget(null)}
      >
        <FieldWrapper
          id="rejection-reason"
          label={isBn ? "বাতিলের কারণ" : "Rejection reason"}
          required
        >
          <Textarea
            id="rejection-reason"
            rows={3}
            placeholder={
              isBn
                ? "কেন এই ডিপোজিট বাতিল করা হচ্ছে তা লিখুন"
                : "Explain why this deposit could not be verified"
            }
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            required
          />
        </FieldWrapper>
      </ConfirmDialog>

      {/* Proof Viewer Modal */}
      {proofPreview ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Deposit Proof Viewer"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 dark:bg-slate-950/80"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {proofPreview.originalFilename}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isBn
                    ? "প্রাইভেট লিংক ৬০ সেকেন্ড পর মেয়াদোত্তীর্ণ হবে।"
                    : "Private signed URL expires in 60 seconds. Access logged."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProofPreview(null)}
                aria-label="Close proof viewer"
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4 dark:bg-slate-950">
              {proofPreview.mimeType === "application/pdf" ? (
                <iframe
                  src={proofPreview.signedUrl}
                  title={proofPreview.originalFilename}
                  className="h-[65vh] w-full rounded-lg border border-slate-200 bg-white dark:border-slate-800"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={proofPreview.signedUrl}
                  alt={proofPreview.originalFilename}
                  className="mx-auto max-h-[65vh] rounded-lg border border-slate-200 object-contain dark:border-slate-800"
                />
              )}
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 dark:border-slate-800">
              <a
                href={proofPreview.signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
              >
                {isBn ? "নতুন ট্যাবে খুলুন" : "Open in new tab"}
              </a>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setProofPreview(null)}
              >
                {isBn ? "বন্ধ করুন" : "Close"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
