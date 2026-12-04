"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Landmark } from "lucide-react";
import { recordReconciliationAction } from "@/actions/reconciliation";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldWrapper, Input, Textarea } from "@/components/ui/input";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate, formatDhakaDateTime } from "@/lib/finance/dates";
import { formatBdt, parseBdtToPoisha, subtractPoisha } from "@/lib/finance/money";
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
  const [statementDate, setStatementDate] = React.useState(defaultDate);
  const [bankBalance, setBankBalance] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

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
      const res = await recordReconciliationAction({
        statementDate,
        bankBalance,
        notes,
      });
      setFeedback({
        tone: res.ok ? "success" : "error",
        text: res.message,
      });
      if (res.ok) {
        setBankBalance("");
        setNotes("");
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-emerald-700" />
            Record Bank Statement Reconciliation
          </CardTitle>
          <CardDescription>
            Compare the actual bank statement balance against the application
            ledger balance. Recording a reconciliation never alters ledger
            entries.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Authoritative Ledger Balance
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                  {formatBdt(currentLedgerBalancePoisha)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Estimated Difference (Bank − Ledger)
                </p>
                <p
                  className={`mt-1 text-xl font-semibold tabular-nums ${
                    previewDifference === null
                      ? "text-slate-400"
                      : previewDifference === 0
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  {previewDifference === null
                    ? "Enter bank balance"
                    : formatBdt(previewDifference, { showPlusSign: true })}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                id="recon-date"
                label="Bank Statement Date"
                required
              >
                <Input
                  id="recon-date"
                  type="date"
                  value={statementDate}
                  onChange={(e) => setStatementDate(e.target.value)}
                  required
                />
              </FieldWrapper>

              <FieldWrapper
                id="recon-bank-balance"
                label="Bank Statement Balance (BDT)"
                required
              >
                <Input
                  id="recon-bank-balance"
                  inputMode="decimal"
                  placeholder="100000.00"
                  value={bankBalance}
                  onChange={(e) => setBankBalance(e.target.value)}
                  required
                />
              </FieldWrapper>
            </div>

            <FieldWrapper
              id="recon-notes"
              label="Reconciliation Notes"
              hint="Document reasons for any variance (e.g., pending bank profit, uncredited cheque, bank fee)."
            >
              <Textarea
                id="recon-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </FieldWrapper>

            <div className="flex justify-end">
              <Button type="submit" isLoading={submitting}>
                Record Reconciliation
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Reconciliation History</CardTitle>
          <CardDescription>
            Immutable snapshots comparing bank statements with the society
            ledger.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {reconciliations.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No reconciliations recorded yet"
                description="Use the form above to verify your bank statement against the ledger."
              />
            </div>
          ) : (
            <TableContainer>
              <thead>
                <tr>
                  <Th>Statement Date</Th>
                  <Th className="text-right">Bank Balance</Th>
                  <Th className="text-right">Ledger Balance</Th>
                  <Th className="text-right">Difference</Th>
                  <Th>Notes</Th>
                  <Th>Reconciled By</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {reconciliations.map((r) => (
                  <tr key={r.id}>
                    <Td className="whitespace-nowrap">
                      {formatDhakaDate(r.statementDate)}
                    </Td>
                    <Td className="text-right font-medium tabular-nums">
                      {formatBdt(r.bankBalancePoisha)}
                    </Td>
                    <Td className="text-right tabular-nums text-slate-600">
                      {formatBdt(r.ledgerBalancePoisha)}
                    </Td>
                    <Td className="text-right tabular-nums">
                      <Badge
                        tone={r.differencePoisha === 0 ? "success" : "warning"}
                      >
                        {formatBdt(r.differencePoisha, { showPlusSign: true })}
                      </Badge>
                    </Td>
                    <Td className="max-w-xs text-xs text-slate-600">
                      {r.notes || "—"}
                    </Td>
                    <Td className="text-xs text-slate-500">
                      <div>{r.reconciledByName}</div>
                      <div>{formatDhakaDateTime(r.createdAt)}</div>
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
