"use server";

import { revalidatePath } from "next/cache";
import { requireAdminContext } from "@/lib/auth/guards";
import { parseBdtToPoisha, poishaToDecimalString } from "@/lib/finance/money";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { reconciliationSchema } from "@/lib/validation/reconciliation";
import type { ActionResult } from "./members";

export async function recordReconciliationAction(input: {
  statementDate: string;
  bankBalance: string;
  notes?: string;
}): Promise<ActionResult> {
  const ctx = await requireAdminContext();
  const parsed = reconciliationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid reconciliation input",
    };
  }

  let balanceStr = "0.00";
  try {
    const poisha = parseBdtToPoisha(parsed.data.bankBalance);
    balanceStr = poishaToDecimalString(poisha);
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Invalid BDT balance",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("record_bank_reconciliation", {
    p_group_id: ctx.groupId,
    p_statement_date: parsed.data.statementDate,
    p_bank_balance: balanceStr,
    p_notes: parsed.data.notes ?? null,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/reconciliation");
  revalidatePath("/admin/audit-logs");
  return { ok: true, message: "Bank reconciliation snapshot recorded." };
}
