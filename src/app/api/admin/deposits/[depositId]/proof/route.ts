import { NextResponse } from "next/server";
import { requireAdminApiContext } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ depositId: string }> }
) {
  const authResult = await requireAdminApiContext();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }
  const { ctx } = authResult;
  const { depositId } = await params;

  if (!UUID_REGEX.test(depositId)) {
    return NextResponse.json({ error: "Invalid deposit ID" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();

  const { data: proof, error: proofError } = await supabase
    .from("payment_proofs")
    .select("id, deposit_id, group_id, storage_path, original_filename, mime_type")
    .eq("deposit_id", depositId)
    .eq("group_id", ctx.groupId)
    .maybeSingle();

  if (proofError || !proof) {
    return NextResponse.json({ error: "Payment proof not found" }, { status: 404 });
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("payment-proofs")
    .createSignedUrl(proof.storage_path, 60);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Unable to generate signed proof URL" },
      { status: 500 }
    );
  }

  await supabase.rpc("log_admin_audit_event", {
    p_group_id: ctx.groupId,
    p_action: "PROOF_VIEWED",
    p_entity_type: "payment_proofs",
    p_entity_id: proof.id,
    p_metadata: { deposit_id: depositId },
  });

  return NextResponse.json(
    {
      signedUrl: signed.signedUrl,
      mimeType: proof.mime_type,
      originalFilename: proof.original_filename,
      expiresInSeconds: 60,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
