import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireAdminApiContext } from "@/lib/auth/guards";
import { parseBdtToPoisha, poishaToDecimalString } from "@/lib/finance/money";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ALLOWED_PROOF_MIME_TYPES,
  MAX_PROOF_FILE_BYTES,
} from "@/lib/validation/deposit";
import { createExpenseSchema } from "@/lib/validation/expense";

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export async function POST(request: Request) {
  const authResult = await requireAdminApiContext();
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

  const parsed = createExpenseSchema.safeParse({
    amount: formData.get("amount"),
    category: formData.get("category"),
    description: formData.get("description"),
    expenseDate: formData.get("expenseDate"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid expense input" },
      { status: 400 }
    );
  }

  let amountPoisha = 0;
  try {
    amountPoisha = parseBdtToPoisha(parsed.data.amount);
    if (amountPoisha <= 0) {
      return NextResponse.json(
        { error: "Expense amount must be greater than ৳0" },
        { status: 400 }
      );
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid BDT amount" },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  let receiptPath: string | null = null;
  const maybeReceipt = formData.get("receipt");

  if (maybeReceipt instanceof File && maybeReceipt.size > 0) {
    if (maybeReceipt.size > MAX_PROOF_FILE_BYTES) {
      return NextResponse.json(
        { error: "Receipt file must be 5 MB or smaller" },
        { status: 400 }
      );
    }
    if (
      !ALLOWED_PROOF_MIME_TYPES.includes(
        maybeReceipt.type as (typeof ALLOWED_PROOF_MIME_TYPES)[number]
      )
    ) {
      return NextResponse.json(
        { error: "Allowed receipt formats: JPG, PNG, WebP, or PDF" },
        { status: 400 }
      );
    }

    const ext = MIME_TO_EXT[maybeReceipt.type] ?? "bin";
    receiptPath = `${ctx.groupId}/${crypto.randomUUID()}.${ext}`;
    const buffer = Buffer.from(await maybeReceipt.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from("expense-receipts")
      .upload(receiptPath, buffer, {
        contentType: maybeReceipt.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Failed to upload receipt: ${uploadError.message}` },
        { status: 500 }
      );
    }
  }

  const { data: expenseId, error: rpcError } = await supabase.rpc("post_expense", {
    p_group_id: ctx.groupId,
    p_amount: poishaToDecimalString(amountPoisha),
    p_category: parsed.data.category,
    p_description: parsed.data.description,
    p_expense_date: parsed.data.expenseDate,
    p_receipt_path: receiptPath,
  });

  if (rpcError) {
    if (receiptPath) {
      try {
        const adminClient = createSupabaseAdminClient();
        await adminClient.storage.from("expense-receipts").remove([receiptPath]);
      } catch {
        // Ignore cleanup failure
      }
    }
    return NextResponse.json({ error: rpcError.message }, { status: 400 });
  }

  return NextResponse.json({ id: expenseId }, { status: 201 });
}
