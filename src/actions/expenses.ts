"use server";

import { revalidatePath } from "next/cache";
import { requireAdminContext } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { reverseExpenseSchema } from "@/lib/validation/expense";
import type { ActionResult } from "./members";

export async function reverseExpenseAction(input: {
  expenseId: string;
  reason: string;
}): Promise<ActionResult> {
  await requireAdminContext();
  const parsed = reverseExpenseSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid reversal details",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("reverse_expense", {
    p_expense_id: parsed.data.expenseId,
    p_reason: parsed.data.reason,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/expenses");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/reconciliation");
  revalidatePath("/admin/audit-logs");
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  return {
    ok: true,
    message: "Expense reversed with an offsetting credit entry in the ledger.",
  };
}
