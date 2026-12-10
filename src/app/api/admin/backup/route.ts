import { NextResponse } from "next/server";
import { requireSuperAdminApiContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const { ctx, errorResponse } = await requireSuperAdminApiContext();
  if (errorResponse) {
    return errorResponse;
  }

  const adminClient = createSupabaseAdminClient();
  const groupId = ctx.groupId;

  const [
    groupRes,
    membersRes,
    contributionsRes,
    depositsRes,
    proofsRes,
    allocationsRes,
    expensesRes,
    ledgerRes,
    reconciliationsRes,
    auditRes,
    notificationsRes,
  ] = await Promise.all([
    adminClient.from("groups").select("*").eq("id", groupId).single(),
    adminClient.from("group_members").select("*").eq("group_id", groupId),
    adminClient.from("contributions").select("*").eq("group_id", groupId),
    adminClient.from("deposits").select("*").eq("group_id", groupId),
    adminClient.from("payment_proofs").select("*").eq("group_id", groupId),
    adminClient.from("contribution_allocations").select("*").eq("group_id", groupId),
    adminClient.from("expenses").select("*").eq("group_id", groupId),
    adminClient.from("ledger_entries").select("*").eq("group_id", groupId),
    adminClient.from("bank_reconciliations").select("*").eq("group_id", groupId),
    adminClient.from("audit_logs").select("*").eq("group_id", groupId),
    adminClient.from("notifications").select("*").eq("group_id", groupId),
  ]);

  const errors = [
    groupRes.error,
    membersRes.error,
    contributionsRes.error,
    depositsRes.error,
    proofsRes.error,
    allocationsRes.error,
    expensesRes.error,
    ledgerRes.error,
    reconciliationsRes.error,
    auditRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    return NextResponse.json(
      { error: errors[0]?.message ?? "Failed to export backup data." },
      { status: 500 }
    );
  }

  // Collect all unique user/profile IDs referenced in this society
  const userIds = new Set<string>();
  for (const m of membersRes.data ?? []) {
    if (m.user_id) userIds.add(m.user_id);
    if (m.invited_by) userIds.add(m.invited_by);
  }
  for (const d of depositsRes.data ?? []) {
    if (d.submitted_by) userIds.add(d.submitted_by);
    if (d.reviewed_by) userIds.add(d.reviewed_by);
  }
  for (const e of expensesRes.data ?? []) {
    if (e.created_by) userIds.add(e.created_by);
    if (e.reversed_by) userIds.add(e.reversed_by);
  }

  const profilesRes =
    userIds.size > 0
      ? await adminClient
          .from("profiles")
          .select("*")
          .in("id", Array.from(userIds))
      : { data: [], error: null };

  if (profilesRes.error) {
    return NextResponse.json(
      { error: profilesRes.error.message },
      { status: 500 }
    );
  }

  // Export storage files (payment-proofs, expense-receipts & bank-statements)
  const storageFiles: Array<{
    bucket: "payment-proofs" | "expense-receipts" | "bank-statements";
    path: string;
    contentType: string;
    base64: string;
  }> = [];

  for (const proof of proofsRes.data ?? []) {
    if (!proof.storage_path) continue;
    try {
      const { data: blob } = await adminClient.storage
        .from(proof.bucket_id || "payment-proofs")
        .download(proof.storage_path);
      if (blob) {
        const buffer = Buffer.from(await blob.arrayBuffer());
        storageFiles.push({
          bucket: "payment-proofs",
          path: proof.storage_path,
          contentType: proof.mime_type || blob.type || "application/octet-stream",
          base64: buffer.toString("base64"),
        });
      }
    } catch {
      // Skip missing storage object gracefully
    }
  }

  for (const exp of expensesRes.data ?? []) {
    if (!exp.receipt_path) continue;
    try {
      const { data: blob } = await adminClient.storage
        .from("expense-receipts")
        .download(exp.receipt_path);
      if (blob) {
        const buffer = Buffer.from(await blob.arrayBuffer());
        storageFiles.push({
          bucket: "expense-receipts",
          path: exp.receipt_path,
          contentType: blob.type || "application/octet-stream",
          base64: buffer.toString("base64"),
        });
      }
    } catch {
      // Skip missing storage object gracefully
    }
  }

  for (const recon of reconciliationsRes.data ?? []) {
    if (!recon.statement_path) continue;
    try {
      const { data: blob } = await adminClient.storage
        .from("bank-statements")
        .download(recon.statement_path);
      if (blob) {
        const buffer = Buffer.from(await blob.arrayBuffer());
        storageFiles.push({
          bucket: "bank-statements",
          path: recon.statement_path,
          contentType: blob.type || "application/octet-stream",
          base64: buffer.toString("base64"),
        });
      }
    } catch {
      // Skip missing storage object gracefully
    }
  }

  const today = getDhakaToday();
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    exportedBy: ctx.email,
    groupId,
    group: groupRes.data,
    profiles: profilesRes.data ?? [],
    group_members: membersRes.data ?? [],
    contributions: contributionsRes.data ?? [],
    deposits: depositsRes.data ?? [],
    payment_proofs: proofsRes.data ?? [],
    contribution_allocations: allocationsRes.data ?? [],
    expenses: expensesRes.data ?? [],
    ledger_entries: ledgerRes.data ?? [],
    bank_reconciliations: reconciliationsRes.data ?? [],
    notifications: notificationsRes.error ? [] : notificationsRes.data ?? [],
    audit_logs: auditRes.data ?? [],
    storageFiles,
  };

  // Audit log backup export
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.rpc("log_admin_audit_event", {
      p_group_id: groupId,
      p_action: "SYSTEM_BACKUP_EXPORTED",
      p_entity_type: "groups",
      p_entity_id: groupId,
      p_metadata: {
        members: payload.group_members.length,
        deposits: payload.deposits.length,
        expenses: payload.expenses.length,
        ledger_entries: payload.ledger_entries.length,
        storage_files: storageFiles.length,
      },
    });
  } catch {
    // Non-blocking audit log
  }

  const filename = `barakat-welfare-backup-${today.isoDate}.json`;

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
