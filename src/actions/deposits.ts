"use server";

import { revalidatePath } from "next/cache";
import { requireAdminContext, requireMemberContext } from "@/lib/auth/guards";
import { parseBdtToPoisha, poishaToDecimalString } from "@/lib/finance/money";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  allocateCreditSchema,
  approveDepositSchema,
  rejectDepositSchema,
} from "@/lib/validation/deposit";
import type { ActionResult } from "./members";

function revalidateFinancialPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/contributions");
  revalidatePath("/transactions");
  revalidatePath("/submit-deposit");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/deposits");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/reconciliation");
  revalidatePath("/admin/audit-logs");
}

export async function approveDepositAction(input: {
  depositId: string;
  allocations?: Array<{ year: number; month: number; amount: string }>;
}): Promise<ActionResult> {
  await requireAdminContext();
  const parsed = approveDepositSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid approval request",
    };
  }

  let normalizedAllocations: Array<{
    year: number;
    month: number;
    amount: string;
  }> | null = null;

  if (parsed.data.allocations) {
    try {
      normalizedAllocations = parsed.data.allocations.map((a) => ({
        year: a.year,
        month: a.month,
        amount: poishaToDecimalString(parseBdtToPoisha(a.amount)),
      }));
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : "Invalid allocation amount",
      };
    }
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("approve_deposit", {
    p_deposit_id: parsed.data.depositId,
    p_allocations: normalizedAllocations,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateFinancialPaths();
  return { ok: true, message: "Deposit approved and credited to ledger." };
}

export async function rejectDepositAction(input: {
  depositId: string;
  reason: string;
}): Promise<ActionResult> {
  await requireAdminContext();
  const parsed = rejectDepositSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid rejection request",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("reject_deposit", {
    p_deposit_id: parsed.data.depositId,
    p_reason: parsed.data.reason,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateFinancialPaths();
  return { ok: true, message: "Deposit submission rejected." };
}

export async function allocateCreditAction(input: {
  depositId: string;
  year: number;
  month: number;
  amount: string;
}): Promise<ActionResult> {
  await requireMemberContext();
  const parsed = allocateCreditSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid allocation input",
    };
  }

  let amountStr = "0.00";
  try {
    const poisha = parseBdtToPoisha(parsed.data.amount);
    if (poisha <= 0) {
      return { ok: false, message: "Allocation amount must be positive" };
    }
    amountStr = poishaToDecimalString(poisha);
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Invalid amount",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("allocate_approved_deposit", {
    p_deposit_id: parsed.data.depositId,
    p_year: parsed.data.year,
    p_month: parsed.data.month,
    p_amount: amountStr,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateFinancialPaths();
  return { ok: true, message: "Credit allocated to contribution month." };
}
