import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { formatDhakaDateTime } from "@/lib/finance/dates";
import { getAuditLogsForGroup } from "@/lib/queries/admin";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TableContainer, Td, Th } from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Audit Logs",
};

export default async function AdminAuditLogsPage() {
  const ctx = await requireAdminContext();
  const logs = await getAuditLogsForGroup(ctx.groupId, 200);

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
            Showing latest {logs.length} immutable audit entries.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {logs.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No audit events yet"
                description="Administrative and financial actions are automatically logged here."
              />
            </div>
          ) : (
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
                {logs.map((log) => (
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
                    <Td className="max-w-md font-mono text-xs text-slate-600 break-all">
                      {JSON.stringify(log.metadata)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
