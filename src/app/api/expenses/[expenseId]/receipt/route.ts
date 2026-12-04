import { NextResponse } from "next/server";
import { requireMemberApiContext } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ expenseId: string }> }
) {
  const authResult = await requireMemberApiContext();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }
  const { ctx } = authResult;
  const { expenseId } = await params;

  if (!UUID_REGEX.test(expenseId)) {
    return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: expense } = await supabase
    .from("expenses")
    .select("id, receipt_path")
    .eq("id", expenseId)
    .eq("group_id", ctx.groupId)
    .maybeSingle();

  if (!expense || !expense.receipt_path) {
    return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("expense-receipts")
    .createSignedUrl(expense.receipt_path, 60);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Unable to generate signed receipt URL" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { signedUrl: signed.signedUrl },
    { headers: { "Cache-Control": "no-store" } }
  );
}
