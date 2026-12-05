"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, Search, X } from "lucide-react";
import {
  approveDepositAction,
  rejectDepositAction,
} from "@/actions/deposits";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldWrapper, Input, Textarea } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate, formatMonthShort } from "@/lib/finance/dates";
import { formatBdt } from "@/lib/finance/money";
import { slicePage } from "@/lib/pagination";
import type { DepositSummaryItem } from "@/lib/queries/financial";

interface ProofPreviewState {
  depositId: string;
  signedUrl: string;
  mimeType: string;
  originalFilename: string;
}

export function AdminDepositsQueue({
  deposits,
  currentUserId,
}: {
  deposits: DepositSummaryItem[];
  currentUserId: string;
}) {
  const router = useRouter();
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
          text: data.error ?? "Unable to load payment proof.",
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
        text: "Failed to request signed proof URL.",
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
        text: res.message,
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
        text: res.message,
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

  return (
    <div className="space-y-4">
      {actionAlert ? (
        <Alert tone={actionAlert.tone}>{actionAlert.text}</Alert>
      ) : null}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Deposit Verification Queue</CardTitle>
            <CardDescription>
              Review uploaded deposit slips before approving. Self-approval is
              strictly prohibited; the second administrator must review your
              deposits.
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
                placeholder="Search member or ref..."
                className="h-9 pl-8 sm:w-52"
                aria-label="Search deposits"
              />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={filter === "PENDING" ? "primary" : "secondary"}
                onClick={() => {
                  setFilter("PENDING");
                  setPage(1);
                }}
              >
                Pending ({pendingCount})
              </Button>
              <Button
                size="sm"
                variant={filter === "ALL" ? "primary" : "secondary"}
                onClick={() => {
                  setFilter("ALL");
                  setPage(1);
                }}
              >
                All ({deposits.length})
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {displayed.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title={
                  filter === "PENDING"
                    ? "No pending deposits"
                    : "No deposits recorded yet"
                }
                description="Submitted member deposits awaiting verification will appear here."
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 sm:hidden">
                {displayed.map((d) => {
                  const isOwnSubmission = d.submittedBy === currentUserId;
                  return (
                    <div key={d.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {d.memberName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatDhakaDate(d.depositDate)} ·{" "}
                            <span className="font-mono">{d.bankReference}</span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-slate-900 tabular-nums">
                            {formatBdt(d.amountPoisha)}
                          </p>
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
                      </div>

                      <p className="text-xs text-slate-600">
                        {d.requestedAllocations.length === 0
                          ? "Unallocated credit"
                          : d.requestedAllocations
                              .map(
                                (a) =>
                                  `${formatMonthShort(a.year, a.month)}: ৳${a.amount}`
                              )
                              .join(", ")}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {d.hasProof ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            isLoading={proofLoadingId === d.id}
                            onClick={() => handleViewProof(d.id)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Slip
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">No slip</span>
                        )}

                        {d.status === "PENDING" ? (
                          isOwnSubmission ? (
                            <span className="text-xs text-amber-700">
                              Other admin must review
                            </span>
                          ) : (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => setApproveTarget(d)}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => {
                                  setRejectionReason("");
                                  setRejectTarget(d);
                                }}
                              >
                                Reject
                              </Button>
                            </div>
                          )
                        ) : (
                          <span className="text-xs text-slate-500">
                            {d.reviewedByName ?? "Reviewed"}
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
                      <Th>Member</Th>
                      <Th>Date &amp; Ref</Th>
                      <Th className="text-right">Amount</Th>
                      <Th>Intended Months</Th>
                      <Th>Proof</Th>
                      <Th>Status</Th>
                      <Th className="text-right">Actions</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {displayed.map((d) => {
                      const isOwnSubmission = d.submittedBy === currentUserId;
                      return (
                        <tr key={d.id}>
                          <Td>
                            <div className="font-medium text-slate-900">
                              {d.memberName}
                            </div>
                            <div className="text-xs text-slate-500">
                              {d.memberEmail.endsWith("@member.barakat.local")
                                ? "Username login"
                                : d.memberEmail}
                            </div>
                          </Td>
                          <Td>
                            <div className="whitespace-nowrap">
                              {formatDhakaDate(d.depositDate)}
                            </div>
                            <div className="font-mono text-xs text-slate-500">
                              {d.bankReference}
                            </div>
                          </Td>
                          <Td className="text-right font-semibold tabular-nums">
                            {formatBdt(d.amountPoisha)}
                          </Td>
                          <Td className="text-xs text-slate-600">
                            {d.requestedAllocations.length === 0
                              ? "Unallocated credit"
                              : d.requestedAllocations
                                  .map(
                                    (a) =>
                                      `${formatMonthShort(a.year, a.month)}: ৳${a.amount}`
                                  )
                                  .join(", ")}
                          </Td>
                          <Td>
                            {d.hasProof ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                isLoading={proofLoadingId === d.id}
                                onClick={() => handleViewProof(d.id)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View Slip
                              </Button>
                            ) : (
                              <span className="text-xs text-slate-400">None</span>
                            )}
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
                          <Td className="text-right">
                            {d.status === "PENDING" ? (
                              isOwnSubmission ? (
                                <span className="text-xs text-amber-700">
                                  Other admin must review
                                </span>
                              ) : (
                                <div className="flex justify-end gap-2">
                                  <Button
                                    size="sm"
                                    variant="primary"
                                    onClick={() => setApproveTarget(d)}
                                  >
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="danger"
                                    onClick={() => {
                                      setRejectionReason("");
                                      setRejectTarget(d);
                                    }}
                                  >
                                    Reject
                                  </Button>
                                </div>
                              )
                            ) : (
                              <span className="text-xs text-slate-500">
                                {d.reviewedByName ?? "Reviewed"}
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
        title="Approve Member Deposit"
        description={
          approveTarget
            ? `Approve ${formatBdt(
                approveTarget.amountPoisha
              )} from ${approveTarget.memberName} (Ref: ${
                approveTarget.bankReference
              })? This atomically creates one verified ledger credit and applies intended allocations.`
            : ""
        }
        confirmLabel="Approve & Credit Ledger"
        isSubmitting={processing}
        onConfirm={confirmApprove}
        onCancel={() => setApproveTarget(null)}
      />

      {/* Reject Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title="Reject Deposit Submission"
        description={
          rejectTarget
            ? `Reject ${formatBdt(
                rejectTarget.amountPoisha
              )} from ${rejectTarget.memberName}? Rejected deposits never alter the verified ledger balance.`
            : ""
        }
        confirmLabel="Reject Deposit"
        variant="danger"
        isSubmitting={processing}
        onConfirm={confirmReject}
        onCancel={() => setRejectTarget(null)}
      >
        <FieldWrapper
          id="rejection-reason"
          label="Rejection reason"
          required
        >
          <Textarea
            id="rejection-reason"
            rows={3}
            placeholder="Explain why the slip or bank reference could not be verified"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            required
          />
        </FieldWrapper>
      </ConfirmDialog>

      {/* Admin-Only Short-Lived Signed Proof Viewer Modal */}
      {proofPreview ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Deposit Proof Viewer"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {proofPreview.originalFilename}
                </h3>
                <p className="text-xs text-slate-500">
                  Private signed URL expires in 60 seconds. Access logged.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProofPreview(null)}
                aria-label="Close proof viewer"
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4">
              {proofPreview.mimeType === "application/pdf" ? (
                <iframe
                  src={proofPreview.signedUrl}
                  title={proofPreview.originalFilename}
                  className="h-[65vh] w-full rounded-lg border border-slate-200 bg-white"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={proofPreview.signedUrl}
                  alt={proofPreview.originalFilename}
                  className="mx-auto max-h-[65vh] rounded-lg border border-slate-200 object-contain"
                />
              )}
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3">
              <a
                href={proofPreview.signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-emerald-700 hover:underline"
              >
                Open in new tab
              </a>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setProofPreview(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
