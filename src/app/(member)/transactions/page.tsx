import type { Metadata } from "next";
import { requireMemberContext } from "@/lib/auth/guards";
import { formatDhakaDate } from "@/lib/finance/dates";
import { formatBdt } from "@/lib/finance/money";
import { getExpensesForGroup } from "@/lib/queries/admin";
import { getLedgerTransactions } from "@/lib/queries/financial";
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
  title: "Transactions",
};

export default async function TransactionsPage() {
  const ctx = await requireMemberContext();
  const [entries, expenses] = await Promise.all([
    getLedgerTransactions(ctx.groupId, 200),
    getExpensesForGroup(ctx.groupId),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Verified Transactions & Expenses
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Immutable ledger of approved deposits, posted expenses, and reversals.
          Pending or rejected deposits never appear here.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ledger Entries</CardTitle>
          <CardDescription>
            {entries.length} verified{" "}
            {entries.length === 1 ? "entry" : "entries"} recorded.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {entries.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No verified transactions yet"
                description="Approved member deposits and posted society expenses will appear in this ledger."
              />
            </div>
          ) : (
            <TableContainer>
              <thead>
                <tr>
                  <Th>Effective Date</Th>
                  <Th>Type</Th>
                  <Th>Description</Th>
                  <Th className="text-right">Amount</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {entries.map((entry) => {
                  const isCredit = entry.direction === "CREDIT";
                  return (
                    <tr key={entry.id}>
                      <Td className="whitespace-nowrap">
                        {formatDhakaDate(entry.effectiveDate)}
                      </Td>
                      <Td>
                        <Badge
                          tone={
                            entry.entryType === "DEPOSIT_CREDIT"
                              ? "success"
                              : entry.entryType === "EXPENSE_REVERSAL"
                              ? "info"
                              : "danger"
                          }
                        >
                          {entry.entryType.replace("_", " ")}
                        </Badge>
                      </Td>
                      <Td className="max-w-md">{entry.description}</Td>
                      <Td
                        className={`text-right font-semibold tabular-nums ${
                          isCredit ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {formatBdt(
                          isCredit ? entry.amountPoisha : -entry.amountPoisha,
                          { showPlusSign: true }
                        )}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Society Expenses</CardTitle>
          <CardDescription>
            Full transparency on all posted and reversed expenses.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {expenses.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No expenses posted"
                description="Society expenses posted by administrators will appear here."
              />
            </div>
          ) : (
            <TableContainer>
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Category</Th>
                  <Th>Description</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Amount</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {expenses.map((exp) => (
                  <tr key={exp.id}>
                    <Td className="whitespace-nowrap">
                      {formatDhakaDate(exp.expenseDate)}
                    </Td>
                    <Td className="whitespace-nowrap font-medium">
                      {exp.category}
                    </Td>
                    <Td className="max-w-md">
                      <div>{exp.description}</div>
                      {exp.status === "REVERSED" && exp.reversalReason ? (
                        <div className="mt-1 text-xs text-slate-500">
                          Reversed: {exp.reversalReason}
                        </div>
                      ) : null}
                    </Td>
                    <Td>
                      <Badge
                        tone={exp.status === "POSTED" ? "neutral" : "warning"}
                      >
                        {exp.status}
                      </Badge>
                    </Td>
                    <Td className="text-right font-semibold tabular-nums text-rose-700">
                      {formatBdt(exp.amountPoisha)}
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
