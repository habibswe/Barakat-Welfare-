import { parseBdtToPoisha } from "@/lib/finance/money";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ExpenseStatus } from "@/types/domain";

export interface ExpenseItem {
  id: string;
  amountPoisha: number;
  category: string;
  description: string;
  expenseDate: string;
  receiptPath: string | null;
  status: ExpenseStatus;
  createdByName: string;
  reversedByName: string | null;
  reversedAt: string | null;
  reversalReason: string | null;
  createdAt: string;
}

export async function getExpensesForGroup(groupId: string): Promise<ExpenseItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("expenses")
    .select(
      `
      *,
      creator:profiles!expenses_created_by_fkey ( full_name, email ),
      reverser:profiles!expenses_reversed_by_fkey ( full_name, email )
    `
    )
    .eq("group_id", groupId)
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false });

  return (data ?? []).map((row) => {
    const creator = Array.isArray(row.creator) ? row.creator[0] : row.creator;
    const reverser = Array.isArray(row.reverser) ? row.reverser[0] : row.reverser;
    return {
      id: row.id,
      amountPoisha: parseBdtToPoisha(row.amount),
      category: row.category,
      description: row.description,
      expenseDate: row.expense_date,
      receiptPath: row.receipt_path,
      status: row.status as ExpenseStatus,
      createdByName: creator?.full_name || creator?.email || "Admin",
      reversedByName: reverser?.full_name || reverser?.email || null,
      reversedAt: row.reversed_at,
      reversalReason: row.reversal_reason,
      createdAt: row.created_at,
    };
  });
}

export interface BankReconciliationItem {
  id: string;
  statementDate: string;
  bankBalancePoisha: number;
  ledgerBalancePoisha: number;
  differencePoisha: number;
  notes: string | null;
  reconciledByName: string;
  createdAt: string;
}

export async function getReconciliationsForGroup(
  groupId: string
): Promise<BankReconciliationItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("bank_reconciliations")
    .select(
      `
      *,
      reconciler:profiles!bank_reconciliations_reconciled_by_fkey ( full_name, email )
    `
    )
    .eq("group_id", groupId)
    .order("statement_date", { ascending: false })
    .order("created_at", { ascending: false });

  return (data ?? []).map((row) => {
    const reconciler = Array.isArray(row.reconciler)
      ? row.reconciler[0]
      : row.reconciler;
    return {
      id: row.id,
      statementDate: row.statement_date,
      bankBalancePoisha: parseBdtToPoisha(row.bank_balance),
      ledgerBalancePoisha: parseBdtToPoisha(row.ledger_balance),
      differencePoisha: parseBdtToPoisha(row.difference),
      notes: row.notes,
      reconciledByName: reconciler?.full_name || reconciler?.email || "Admin",
      createdAt: row.created_at,
    };
  });
}

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorName: string;
  actorEmail: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export async function getAuditLogsForGroup(
  groupId: string,
  limit = 150
): Promise<AuditLogItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("audit_logs")
    .select(
      `
      *,
      actor:profiles!audit_logs_actor_user_id_fkey ( full_name, email )
    `
    )
    .eq("group_id", groupId)
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []).map((row) => {
    const actor = Array.isArray(row.actor) ? row.actor[0] : row.actor;
    return {
      id: row.id,
      action: row.action,
      entityType: row.entity_type,
      entityId: row.entity_id,
      actorName: actor?.full_name || actor?.email || "System",
      actorEmail: actor?.email ?? null,
      metadata:
        row.metadata && typeof row.metadata === "object"
          ? (row.metadata as Record<string, unknown>)
          : {},
      createdAt: row.created_at,
    };
  });
}
