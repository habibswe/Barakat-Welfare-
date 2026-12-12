"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  requireAdminContext,
  requireMemberContext,
  requireSuperAdminContext,
} from "@/lib/auth/guards";
import { getMonthBoundsFromIsoDate } from "@/lib/finance/dates";
import { parseBdtToPoisha, poishaToDecimalString } from "@/lib/finance/money";
import { formatDepositMonthDuplicateMessage } from "@/lib/i18n/feedback";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  allocateCreditSchema,
  approveDepositSchema,
  rejectDepositSchema,
  submitDepositForMemberSchema,
} from "@/lib/validation/deposit";
import type { ActionResult } from "./members";

function revalidateFinancialPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/contributions");
  revalidatePath("/transactions");
  revalidatePath("/statement");
  revalidatePath("/submit-deposit");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/deposits");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/reconciliation");
  revalidatePath("/admin/audit-logs");
}

export async function submitDepositForMemberAction(input: {
  targetMemberId: string;
  amount: string;
  depositDate: string;
  paymentMethod?: "BANK" | "CASH" | "BKASH" | "NAGAD";
  bankReference?: string;
  note?: string;
}): Promise<ActionResult> {
  const ctx = await requireSuperAdminContext();
  const parsed = submitDepositForMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid deposit request",
    };
  }

  let depositPoisha = 0;
  try {
    depositPoisha = parseBdtToPoisha(parsed.data.amount);
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Invalid BDT amount",
    };
  }

  if (depositPoisha <= 0) {
    return {
      ok: false,
      message: "Deposit amount must be greater than ৳0",
    };
  }

  const customRef = parsed.data.bankReference?.trim() ?? "";
  const effectiveRef =
    customRef.length >= 2
      ? customRef
      : `DEP-${parsed.data.depositDate.replace(/-/g, "")}-${crypto
          .randomUUID()
          .slice(0, 6)
          .toUpperCase()}`;

  const supabase = await createSupabaseServerClient();

  // Enforce at most 1 active (PENDING or APPROVED) deposit per calendar month
  const { yearMonth, monthStart, monthEnd } = getMonthBoundsFromIsoDate(
    parsed.data.depositDate
  );
  const { data: existingMonthDeposits } = await supabase
    .from("deposits")
    .select("id, status")
    .eq("group_id", ctx.groupId)
    .eq("member_id", parsed.data.targetMemberId)
    .gte("deposit_date", monthStart)
    .lte("deposit_date", monthEnd)
    .in("status", ["APPROVED", "PENDING"])
    .limit(2);

  if (existingMonthDeposits && existingMonthDeposits.length > 0) {
    const hasApproved = existingMonthDeposits.some(
      (d) => d.status === "APPROVED"
    );
    return {
      ok: false,
      message: formatDepositMonthDuplicateMessage(
        yearMonth,
        hasApproved ? "APPROVED" : "PENDING",
        "en"
      ),
    };
  }

  let rpcRes = await supabase.rpc("submit_deposit_for_member", {
    p_group_id: ctx.groupId,
    p_target_member_id: parsed.data.targetMemberId,
    p_amount: poishaToDecimalString(depositPoisha),
    p_deposit_date: parsed.data.depositDate,
    p_bank_reference: effectiveRef,
    p_note: parsed.data.note?.trim() || null,
    p_payment_method: parsed.data.paymentMethod,
  });

  if (rpcRes.error?.code === "PGRST202") {
    rpcRes = await supabase.rpc("submit_deposit_for_member", {
      p_group_id: ctx.groupId,
      p_target_member_id: parsed.data.targetMemberId,
      p_amount: poishaToDecimalString(depositPoisha),
      p_deposit_date: parsed.data.depositDate,
      p_bank_reference: effectiveRef,
      p_note: parsed.data.note?.trim() || null,
    });
  }

  const { data: finalStatus, error } = rpcRes;

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateFinancialPaths();
  if (finalStatus === "APPROVED") {
    return {
      ok: true,
      message: "Member deposit recorded and auto-approved in ledger.",
    };
  }
  return {
    ok: true,
    message:
      "Your deposit was recorded as PENDING for another admin to approve.",
  };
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
