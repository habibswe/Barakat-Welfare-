import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireMemberApiContext } from "@/lib/auth/guards";
import { getMonthBoundsFromIsoDate } from "@/lib/finance/dates";
import { parseBdtToPoisha, poishaToDecimalString, sumPoisha } from "@/lib/finance/money";
import { formatDepositMonthDuplicateMessage } from "@/lib/i18n/feedback";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ALLOWED_PROOF_MIME_TYPES,
  MAX_PROOF_FILE_BYTES,
  submitDepositSchema,
} from "@/lib/validation/deposit";

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function hasValidMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 4) return false;
  switch (mimeType) {
    case "image/jpeg":
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case "image/png":
      return (
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47
      );
    case "image/webp":
      return (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    case "application/pdf":
      return (
        bytes[0] === 0x25 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x44 &&
        bytes[3] === 0x46
      );
    default:
      return false;
  }
}

export async function POST(request: Request) {
  const authResult = await requireMemberApiContext();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }
  const { ctx } = authResult;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data" }, { status: 400 });
  }

  const rawAllocations = formData.get("requestedAllocations");
  let parsedAllocationsInput: unknown = [];
  if (typeof rawAllocations === "string" && rawAllocations.trim().length > 0) {
    try {
      parsedAllocationsInput = JSON.parse(rawAllocations);
    } catch {
      return NextResponse.json(
        { error: "Invalid requested allocations payload" },
        { status: 400 }
      );
    }
  }

  const rawBankRef = formData.get("bankReference");
  const rawPaymentMethod = formData.get("paymentMethod");
  const parsed = submitDepositSchema.safeParse({
    amount: formData.get("amount"),
    depositDate: formData.get("depositDate"),
    paymentMethod:
      typeof rawPaymentMethod === "string" && rawPaymentMethod.trim()
        ? rawPaymentMethod.trim().toUpperCase()
        : "BANK",
    bankReference: typeof rawBankRef === "string" ? rawBankRef : "",
    note: formData.get("note") || undefined,
    requestedAllocations: parsedAllocationsInput,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid deposit details" },
      { status: 400 }
    );
  }

  let depositPoisha = 0;
  const normalizedAllocations: Array<{ year: number; month: number; amount: string }> = [];
  try {
    depositPoisha = parseBdtToPoisha(parsed.data.amount);
    if (depositPoisha <= 0) {
      return NextResponse.json(
        { error: "Deposit amount must be greater than ৳0" },
        { status: 400 }
      );
    }

    const allocPoishas: number[] = [];
    const seenPeriods = new Set<string>();
    for (const item of parsed.data.requestedAllocations) {
      const periodKey = `${item.year}-${item.month}`;
      if (seenPeriods.has(periodKey)) {
        return NextResponse.json(
          { error: `Duplicate allocation month selected (${periodKey})` },
          { status: 400 }
        );
      }
      seenPeriods.add(periodKey);
      const p = parseBdtToPoisha(item.amount);
      if (p <= 0) {
        return NextResponse.json(
          { error: "Allocation amounts must be greater than ৳0" },
          { status: 400 }
        );
      }
      allocPoishas.push(p);
      normalizedAllocations.push({
        year: item.year,
        month: item.month,
        amount: poishaToDecimalString(p),
      });
    }

    if (sumPoisha(allocPoishas) > depositPoisha) {
      return NextResponse.json(
        { error: "Total allocated amount cannot exceed deposit amount" },
        { status: 400 }
      );
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid BDT amount" },
      { status: 400 }
    );
  }

  const file = formData.get("proof");
  const hasFile = file instanceof File && file.size > 0;
  let storagePath: string | null = null;
  let fileBuffer: Buffer | null = null;

  if (hasFile) {
    if (file.size > MAX_PROOF_FILE_BYTES) {
      return NextResponse.json(
        { error: "Payment proof file must be 5 MB or smaller" },
        { status: 400 }
      );
    }

    if (
      !ALLOWED_PROOF_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_PROOF_MIME_TYPES)[number]
      )
    ) {
      return NextResponse.json(
        { error: "Allowed proof formats: JPG, PNG, WebP, or PDF" },
        { status: 400 }
      );
    }

    fileBuffer = Buffer.from(await file.arrayBuffer());
    if (!hasValidMagicBytes(fileBuffer, file.type)) {
      return NextResponse.json(
        { error: "Uploaded file contents do not match the declared file format" },
        { status: 400 }
      );
    }
  }

  const supabase = await createSupabaseServerClient();

  // Auto-generate a unique reference if omitted by the simplified deposit form
  const customRef = parsed.data.bankReference?.trim() ?? "";
  const effectiveBankRef =
    customRef.length >= 2
      ? customRef
      : `DEP-${parsed.data.depositDate.replace(/-/g, "")}-${crypto
          .randomUUID()
          .slice(0, 6)
          .toUpperCase()}`;

  // Pre-check duplicate reference for faster, cleaner feedback before storage upload
  const normalizedRef = effectiveBankRef.toUpperCase();
  const { data: existingRef } = await supabase
    .from("deposits")
    .select("id")
    .eq("group_id", ctx.groupId)
    .eq("normalized_bank_reference", normalizedRef)
    .neq("status", "REJECTED")
    .maybeSingle();

  if (existingRef) {
    return NextResponse.json(
      { error: "This bank transaction reference has already been submitted." },
      { status: 409 }
    );
  }

  // Enforce at most 1 active (PENDING or APPROVED) deposit per calendar month
  const { yearMonth, monthStart, monthEnd } = getMonthBoundsFromIsoDate(
    parsed.data.depositDate
  );
  const { data: existingMonthDeposits } = await supabase
    .from("deposits")
    .select("id, status")
    .eq("group_id", ctx.groupId)
    .eq("member_id", ctx.memberId)
    .gte("deposit_date", monthStart)
    .lte("deposit_date", monthEnd)
    .in("status", ["APPROVED", "PENDING"])
    .limit(2);

  if (existingMonthDeposits && existingMonthDeposits.length > 0) {
    const hasApproved = existingMonthDeposits.some(
      (d) => d.status === "APPROVED"
    );
    return NextResponse.json(
      {
        error: formatDepositMonthDuplicateMessage(
          yearMonth,
          hasApproved ? "APPROVED" : "PENDING",
          "en"
        ),
      },
      { status: 409 }
    );
  }

  if (hasFile && fileBuffer) {
    const ext = MIME_TO_EXT[file.type] ?? "bin";
    storagePath = `${ctx.groupId}/${ctx.userId}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("payment-proofs")
      .upload(storagePath, fileBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Failed to upload payment proof: ${uploadError.message}` },
        { status: 500 }
      );
    }
  }

  let rpcRes = await supabase.rpc("submit_deposit", {
    p_group_id: ctx.groupId,
    p_amount: poishaToDecimalString(depositPoisha),
    p_deposit_date: parsed.data.depositDate,
    p_bank_reference: effectiveBankRef,
    p_note: parsed.data.note ?? null,
    p_requested_allocations: normalizedAllocations,
    p_storage_path: storagePath,
    p_original_filename: hasFile ? file.name.slice(0, 180) : null,
    p_mime_type: hasFile ? file.type : null,
    p_file_size_bytes: hasFile ? file.size : null,
    p_payment_method: parsed.data.paymentMethod,
  });

  if (rpcRes.error?.code === "PGRST202") {
    rpcRes = await supabase.rpc("submit_deposit", {
      p_group_id: ctx.groupId,
      p_amount: poishaToDecimalString(depositPoisha),
      p_deposit_date: parsed.data.depositDate,
      p_bank_reference: effectiveBankRef,
      p_note: parsed.data.note ?? null,
      p_requested_allocations: normalizedAllocations,
      p_storage_path: storagePath,
      p_original_filename: hasFile ? file.name.slice(0, 180) : null,
      p_mime_type: hasFile ? file.type : null,
      p_file_size_bytes: hasFile ? file.size : null,
    });
  }

  const { data: depositId, error: rpcError } = rpcRes;

  if (rpcError) {
    // Clean up orphaned private storage object if transactional DB insert failed
    if (storagePath) {
      try {
        const adminClient = createSupabaseAdminClient();
        await adminClient.storage.from("payment-proofs").remove([storagePath]);
      } catch {
        // Non-fatal cleanup fallback; private object remains inaccessible to members
      }
    }
    const isDuplicate =
      rpcError.message.toLowerCase().includes("duplicate") ||
      rpcError.code === "23505";
    return NextResponse.json(
      {
        error: isDuplicate
          ? "This bank transaction reference has already been submitted."
          : rpcError.message,
      },
      { status: isDuplicate ? 409 : 400 }
    );
  }

  return NextResponse.json({ id: depositId }, { status: 201 });
}
