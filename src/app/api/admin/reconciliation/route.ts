import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApiContext } from "@/lib/auth/guards";
import { parseBdtToPoisha, poishaToDecimalString } from "@/lib/finance/money";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ALLOWED_PROOF_MIME_TYPES,
  MAX_PROOF_FILE_BYTES,
} from "@/lib/validation/deposit";
import { reconciliationSchema } from "@/lib/validation/reconciliation";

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
  const authResult = await requireAdminApiContext();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }
  const { ctx } = authResult;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data" },
      { status: 400 }
    );
  }

  const parsed = reconciliationSchema.safeParse({
    statementDate: formData.get("statementDate"),
    bankBalance: formData.get("bankBalance"),
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid reconciliation input" },
      { status: 400 }
    );
  }

  let balanceStr = "0.00";
  try {
    const poisha = parseBdtToPoisha(parsed.data.bankBalance);
    balanceStr = poishaToDecimalString(poisha);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid BDT balance" },
      { status: 400 }
    );
  }

  const file = formData.get("statement");
  const hasFile = file instanceof File && file.size > 0;
  let storagePath: string | null = null;
  let fileBuffer: Buffer | null = null;

  if (hasFile) {
    if (file.size > MAX_PROOF_FILE_BYTES) {
      return NextResponse.json(
        { error: "Statement file must be 5 MB or smaller" },
        { status: 400 }
      );
    }

    if (
      !ALLOWED_PROOF_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_PROOF_MIME_TYPES)[number]
      )
    ) {
      return NextResponse.json(
        { error: "Allowed formats: JPG, PNG, WebP, or PDF" },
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

  if (hasFile && fileBuffer) {
    const ext = MIME_TO_EXT[file.type] ?? "pdf";
    storagePath = `${ctx.groupId}/${parsed.data.statementDate}-${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("bank-statements")
      .upload(storagePath, fileBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Failed to upload bank statement: ${uploadError.message}` },
        { status: 500 }
      );
    }
  }

  let rpcRes = await supabase.rpc("record_bank_reconciliation", {
    p_group_id: ctx.groupId,
    p_statement_date: parsed.data.statementDate,
    p_bank_balance: balanceStr,
    p_notes: parsed.data.notes ?? null,
    p_statement_path: storagePath,
  });

  if (rpcRes.error?.code === "PGRST202") {
    rpcRes = await supabase.rpc("record_bank_reconciliation", {
      p_group_id: ctx.groupId,
      p_statement_date: parsed.data.statementDate,
      p_bank_balance: balanceStr,
      p_notes: parsed.data.notes ?? null,
    });
  }

  if (rpcRes.error) {
    if (storagePath) {
      try {
        const adminClient = createSupabaseAdminClient();
        await adminClient.storage.from("bank-statements").remove([storagePath]);
      } catch {
        // Non-fatal cleanup
      }
    }
    return NextResponse.json({ error: rpcRes.error.message }, { status: 400 });
  }

  revalidatePath("/admin/reconciliation");
  revalidatePath("/admin/audit-logs");

  return NextResponse.json({ id: rpcRes.data }, { status: 201 });
}
