import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSuperAdminApiContext } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const backupSchema = z.object({
  version: z.literal(1),
  groupId: z.string().uuid(),
  group: z.record(z.string(), z.unknown()).nullable().optional(),
  profiles: z.array(z.record(z.string(), z.unknown())).default([]),
  group_members: z.array(z.record(z.string(), z.unknown())).default([]),
  contributions: z.array(z.record(z.string(), z.unknown())).default([]),
  deposits: z.array(z.record(z.string(), z.unknown())).default([]),
  payment_proofs: z.array(z.record(z.string(), z.unknown())).default([]),
  contribution_allocations: z.array(z.record(z.string(), z.unknown())).default([]),
  expenses: z.array(z.record(z.string(), z.unknown())).default([]),
  ledger_entries: z.array(z.record(z.string(), z.unknown())).default([]),
  bank_reconciliations: z.array(z.record(z.string(), z.unknown())).default([]),
  notifications: z.array(z.record(z.string(), z.unknown())).default([]),
  audit_logs: z.array(z.record(z.string(), z.unknown())).default([]),
  storageFiles: z
    .array(
      z.object({
        bucket: z.enum(["payment-proofs", "expense-receipts", "bank-statements"]),
        path: z.string().min(1),
        contentType: z.string().min(1),
        base64: z.string(),
      })
    )
    .optional()
    .default([]),
});

export async function POST(request: Request) {
  const { ctx, errorResponse } = await requireSuperAdminApiContext();
  if (errorResponse) {
    return errorResponse;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON backup file." },
      { status: 400 }
    );
  }

  const parsed = backupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Backup file structure is invalid or unsupported.",
      },
      { status: 400 }
    );
  }

  const backup = parsed.data;
  const supabase = await createSupabaseServerClient();

  const { data: counts, error: rpcError } = await supabase.rpc(
    "restore_group_backup",
    {
      p_group_id: ctx.groupId,
      p_payload: {
        group: backup.group ?? null,
        profiles: backup.profiles,
        group_members: backup.group_members,
        contributions: backup.contributions,
        deposits: backup.deposits,
        payment_proofs: backup.payment_proofs,
        contribution_allocations: backup.contribution_allocations,
        expenses: backup.expenses,
        ledger_entries: backup.ledger_entries,
        bank_reconciliations: backup.bank_reconciliations,
        notifications: backup.notifications,
        audit_logs: backup.audit_logs,
      },
    }
  );

  if (rpcError) {
    return NextResponse.json({ error: rpcError.message }, { status: 400 });
  }

  // Restore storage objects if included in the backup
  let restoredFiles = 0;
  if (backup.storageFiles.length > 0) {
    const adminClient = createSupabaseAdminClient();
    for (const file of backup.storageFiles) {
      try {
        const buffer = Buffer.from(file.base64, "base64");
        const { error: uploadErr } = await adminClient.storage
          .from(file.bucket)
          .upload(file.path, buffer, {
            contentType: file.contentType,
            upsert: true,
          });
        if (!uploadErr) {
          restoredFiles += 1;
        }
      } catch {
        // Continue restoring remaining files
      }
    }
  }

  revalidatePath("/", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/contributions");
  revalidatePath("/transactions");
  revalidatePath("/statement");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/deposits");
  revalidatePath("/admin/expenses");
  revalidatePath("/admin/members");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/reconciliation");
  revalidatePath("/admin/audit-logs");
  revalidatePath("/admin/settings");

  return NextResponse.json({
    ok: true,
    counts,
    restoredFiles,
  });
}
