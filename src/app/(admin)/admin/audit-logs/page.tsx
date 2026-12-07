import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { formatDhakaDateTime } from "@/lib/finance/dates";
import { formatLocalizedNumber } from "@/lib/finance/money";
import {
  formatAuditDetails,
  translateAuditAction,
  translateAuditEntity,
} from "@/lib/i18n/labels";
import { getServerLocale } from "@/lib/i18n/server";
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

const AUDIT_ACTION_KEYS = [
  "DEPOSIT_SUBMITTED",
  "DEPOSIT_SUBMITTED_ON_BEHALF",
  "DEPOSIT_APPROVED",
  "DEPOSIT_REJECTED",
  "PROOF_VIEWED",
  "EXPENSE_POSTED",
  "EXPENSE_REVERSED",
  "BANK_RECONCILIATION_RECORDED",
  "MEMBER_CREATED_DIRECT",
  "MEMBER_INVITED",
  "MEMBER_DETAILS_UPDATED",
  "MEMBER_STATUS_UPDATED",
  "MEMBER_ROLE_UPDATED",
  "COMMITTEE_ROLE_UPDATED",
  "MEMBER_PASSWORD_RESET",
  "GROUP_SETTINGS_UPDATED",
];

export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, lang, params] = await Promise.all([
    requireAdminContext(),
    getServerLocale(),
    searchParams,
  ]);
  const isBn = lang === "bn";

  const AUDIT_ACTION_OPTIONS = AUDIT_ACTION_KEYS.map((key) => ({
    value: key,
    label: translateAuditAction(key, lang),
  }));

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
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isBn ? "অডিট লগ" : "Audit Logs"}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isBn
            ? "প্রশাসনিক, অনুমোদন, খরচ এবং রিকনসিলিয়েশন কার্যক্রমের অপরিবর্তনীয় কালানুক্রমিক রেকর্ড।"
            : "Immutable chronological record of administrative, approval, expense, and reconciliation events."}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{isBn ? "রেকর্ডকৃত কার্যক্রম" : "Recorded Events"}</CardTitle>
          <CardDescription>
            {isBn
              ? `মোট ${formatLocalizedNumber(logsResult.totalCount, lang)}টি অপরিবর্তনীয় অডিট এন্ট্রি।`
              : `${logsResult.totalCount} total immutable audit ${
                  logsResult.totalCount === 1 ? "entry" : "entries"
                }.`}
          </CardDescription>
        </CardHeader>
        <Suspense fallback={null}>
          <TableFilterBar
            searchPlaceholder={
              isBn
                ? "অ্যাকশন বা ধরন লিখে খুঁজুন..."
                : "Search action or entity type..."
            }
            searchParam="q"
            selectParam="action"
            selectLabel={isBn ? "সকল কার্যক্রম" : "All Actions"}
            selectOptions={AUDIT_ACTION_OPTIONS}
            resetPageParams={["page"]}
          />
        </Suspense>
        <CardContent className="p-0">
          {logsResult.items.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title={
                  isBn
                    ? "কোনো অডিট ইভেন্ট পাওয়া যায়নি"
                    : "No matching audit events"
                }
                description={
                  isBn
                    ? "প্রশাসনিক ও আর্থিক কার্যক্রম স্বয়ংক্রিয়ভাবে এখানে রেকর্ড হয়।"
                    : "Administrative and financial actions are automatically logged here."
                }
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 sm:hidden dark:divide-slate-800">
                {logsResult.items.map((log) => (
                  <div key={log.id} className="space-y-1.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <Badge tone="neutral">
                        {translateAuditAction(log.action, lang)}
                      </Badge>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {translateAuditEntity(log.entityType, lang)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {log.actorName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatDhakaDateTime(log.createdAt, lang)}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {formatAuditDetails(log.action, log.metadata, lang)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="hidden sm:block">
                <TableContainer>
                  <thead>
                    <tr>
                      <Th>{isBn ? "সময় (ঢাকা)" : "Timestamp (Asia/Dhaka)"}</Th>
                      <Th>{isBn ? "সম্পাদনকারী" : "Actor"}</Th>
                      <Th>{isBn ? "কার্যক্রম" : "Action"}</Th>
                      <Th>{isBn ? "ধরন" : "Entity"}</Th>
                      <Th>{isBn ? "বিস্তারিত" : "Details"}</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {logsResult.items.map((log) => (
                      <tr key={log.id}>
                        <Td className="whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                          {formatDhakaDateTime(log.createdAt, lang)}
                        </Td>
                        <Td>
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {log.actorName}
                          </div>
                          {log.actorEmail && !log.actorEmail.endsWith("@member.barakat.local") ? (
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {log.actorEmail}
                            </div>
                          ) : null}
                        </Td>
                        <Td>
                          <Badge tone="neutral">
                            {translateAuditAction(log.action, lang)}
                          </Badge>
                        </Td>
                        <Td className="whitespace-nowrap text-xs font-medium text-slate-700 dark:text-slate-300">
                          {translateAuditEntity(log.entityType, lang)}
                        </Td>
                        <Td className="max-w-md text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                          <p>{formatAuditDetails(log.action, log.metadata, lang)}</p>
                          <details className="mt-1">
                            <summary className="cursor-pointer text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                              {isBn ? "টেকনিক্যাল তথ্য" : "Raw JSON"}
                            </summary>
                            <pre className="mt-1 overflow-x-auto rounded bg-slate-50 p-1.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              {JSON.stringify(log.metadata)}
                            </pre>
                          </details>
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
                prevHref={
                  logsResult.page > 1
                    ? buildPageHref(logsResult.page - 1)
                    : undefined
                }
                nextHref={buildPageHref(logsResult.page + 1)}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
