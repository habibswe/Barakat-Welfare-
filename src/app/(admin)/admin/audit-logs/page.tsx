import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { formatDhakaDateTime } from "@/lib/finance/dates";
import { normalizePage } from "@/lib/pagination";
import { getAuditLogsPage } from "@/lib/queries/admin";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PaginationControls } from "@/components/ui/pagination";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { TableFilterBar } from "@/components/ui/table-filter-bar";

export const metadata: Metadata = {
  title: "Audit Logs",
};

const AUDIT_ACTION_OPTIONS = [
  { value: "DEPOSIT_SUBMITTED", label: "Deposit Submitted" },
  { value: "DEPOSIT_APPROVED", label: "Deposit Approved" },
  { value: "DEPOSIT_REJECTED", label: "Deposit Rejected" },
  { value: "PROOF_VIEWED", label: "Proof Viewed" },
  { value: "EXPENSE_POSTED", label: "Expense Posted" },
  { value: "EXPENSE_REVERSED", label: "Expense Reversed" },
  { value: "BANK_RECONCILED", label: "Bank Reconciled" },
  { value: "MEMBER_CREATED_DIRECT", label: "Member Created (Direct)" },
  { value: "MEMBER_INVITED", label: "Member Invited" },
  { value: "MEMBER_STATUS_UPDATED", label: "Member Status Updated" },
  { value: "MEMBER_ROLE_UPDATED", label: "Member Role Updated" },
  { value: "MEMBER_PASSWORD_RESET", label: "Password Reset" },
  { value: "GROUP_SETTINGS_UPDATED", label: "Settings Updated" },
];

export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminContext();
  const params = await searchParams;

  const search = typeof params.q === "string" ? params.q : "";
  const action = typeof params.action === "string" ? params.action : "ALL";
  const page = normalizePage(params.page);

  const logsResult = await getAuditLogsPage(ctx.groupId, {
    page,
    pageSize: 25,
    search,
    action,
  });

  function buildPageHref(nextPage: number): string {
    const qs = new URLSearchParams();
    if (search) qs.set("q", search);
    if (action && action !== "ALL") qs.set("action", action);
    qs.set("page", String(nextPage));
    return `/admin/audit-logs?${qs.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Audit Logs
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Immutable chronological record of administrative, approval, expense,
          and reconciliation events.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recorded Events</CardTitle>
          <CardDescription>
            {logsResult.totalCount} total immutable audit{" "}
            {logsResult.totalCount === 1 ? "entry" : "entries"}.
          </CardDescription>
        </CardHeader>
        <Suspense fallback={null}>
          <TableFilterBar
            searchPlaceholder="Search action or entity type..."
            searchParam="q"
            selectParam="action"
            selectLabel="All Actions"
            selectOptions={AUDIT_ACTION_OPTIONS}
            resetPageParams={["page"]}
          />
        </Suspense>
        <CardContent className="p-0">
          {logsResult.items.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No matching audit events"
                description="Administrative and financial actions are automatically logged here."
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 sm:hidden">
                {logsResult.items.map((log) => (
                  <div key={log.id} className="space-y-1.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <Badge tone="neutral">{log.action}</Badge>
                      <span className="font-mono text-[11px] text-slate-500">
                        {log.entityType}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {log.actorName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDhakaDateTime(log.createdAt)}
                    </p>
                    <p className="break-all font-mono text-[11px] text-slate-600">
                      {JSON.stringify(log.metadata)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>Timestamp (Asia/Dhaka)</Th>
                      <Th>Actor</Th>
                      <Th>Action</Th>
                      <Th>Entity</Th>
                      <Th>Details</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {logsResult.items.map((log) => (
                      <tr key={log.id}>
                        <Td className="whitespace-nowrap text-xs text-slate-600">
                          {formatDhakaDateTime(log.createdAt)}
                        </Td>
                        <Td>
                          <div className="font-medium text-slate-900">
                            {log.actorName}
                          </div>
                          {log.actorEmail ? (
                            <div className="text-xs text-slate-500">
                              {log.actorEmail}
                            </div>
                          ) : null}
                        </Td>
                        <Td>
                          <Badge tone="neutral">{log.action}</Badge>
                        </Td>
                        <Td className="font-mono text-xs text-slate-600">
                          {log.entityType}
                        </Td>
                        <Td className="max-w-md break-all font-mono text-xs text-slate-600">
                          {JSON.stringify(log.metadata)}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </TableContainer>
              </div>

              <PaginationControls
                page={logsResult.page}
                pageSize={logsResult.pageSize}
                totalCount={logsResult.totalCount}
                buildHref={buildPageHref}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
