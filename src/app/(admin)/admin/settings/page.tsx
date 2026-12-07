import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { getServerLocale } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { GroupSettingsForm } from "@/components/features/members/group-settings-form";

export const metadata: Metadata = {
  title: "Society Settings",
};

export default async function AdminSettingsPage() {
  const [ctx, lang] = await Promise.all([
    requireAdminContext(),
    getServerLocale(),
  ]);
  const isBn = lang === "bn";
  const supabase = await createSupabaseServerClient();

  const { data: group, error } = await supabase
    .from("groups")
    .select("name, monthly_contribution_amount, monthly_due_day, currency, timezone")
    .eq("id", ctx.groupId)
    .single();

  if (error) {
    throw new Error(`Failed to load society settings: ${error.message}`);
  }

  const canEdit = ctx.role === "SUPER_ADMIN";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isBn ? "সেটিংস" : "Settings"}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {canEdit
            ? isBn
              ? "সোসাইটির আর্থিক নিয়মাবলি ও প্যারামিটার সেট করুন।"
              : "Configure society-wide financial parameters."
            : isBn
            ? "সোসাইটির আর্থিক নিয়মাবলি দেখুন (পরিবর্তনের ক্ষমতা শুধু সুপার অ্যাডমিনের)।"
            : "View society-wide financial parameters (Super Admin only for changes)."}
        </p>
      </div>

      <GroupSettingsForm
        initialName={group?.name ?? ctx.groupName}
        initialMonthlyAmount={String(group?.monthly_contribution_amount ?? "5000.00")}
        initialMonthlyDueDay={group?.monthly_due_day ?? 20}
        currency={group?.currency ?? "BDT"}
        timezone={group?.timezone ?? "Asia/Dhaka"}
        canEdit={canEdit}
      />
    </div>
  );
}
