import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { GroupSettingsForm } from "@/components/features/members/group-settings-form";

export const metadata: Metadata = {
  title: "Society Settings",
};

export default async function AdminSettingsPage() {
  const ctx = await requireAdminContext();
  const supabase = await createSupabaseServerClient();

  const { data: group } = await supabase
    .from("groups")
    .select("name, monthly_contribution_amount, currency, timezone")
    .eq("id", ctx.groupId)
    .single();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure society-wide financial parameters.
        </p>
      </div>

      <GroupSettingsForm
        initialName={group?.name ?? ctx.groupName}
        initialMonthlyAmount={String(group?.monthly_contribution_amount ?? "5000.00")}
        currency={group?.currency ?? "BDT"}
        timezone={group?.timezone ?? "Asia/Dhaka"}
      />
    </div>
  );
}
