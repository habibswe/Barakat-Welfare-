import { NextResponse } from "next/server";
import { requireAdminApiContext } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  context: { params: Promise<{ reconciliationId: string }> }
) {
  const authResult = await requireAdminApiContext();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }
  const { ctx } = authResult;
  const { reconciliationId } = await context.params;
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode");

  const supabase = await createSupabaseServerClient();
  const { data: recon, error } = await supabase
    .from("bank_reconciliations")
    .select("id, group_id, statement_path")
    .eq("id", reconciliationId)
    .eq("group_id", ctx.groupId)
    .maybeSingle();

  if (error || !recon || !recon.statement_path) {
    return NextResponse.json(
      { error: "Bank statement attachment not found" },
      { status: 404 }
    );
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("bank-statements")
    .createSignedUrl(recon.statement_path, 60);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Unable to generate signed statement URL" },
      { status: 500 }
    );
  }

  if (mode === "json") {
    const isPdf = recon.statement_path.toLowerCase().endsWith(".pdf");
    return NextResponse.json({
      signedUrl: signed.signedUrl,
      mimeType: isPdf ? "application/pdf" : "image/*",
    });
  }

  return NextResponse.redirect(signed.signedUrl);
}
