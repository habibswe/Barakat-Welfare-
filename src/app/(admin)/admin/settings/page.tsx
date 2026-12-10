import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdminContext } from "@/lib/auth/guards";
import { getServerLocale } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { GroupSettingsForm } from "@/components/features/members/group-settings-form";
import { KeepaliveHealthCard } from "@/components/features/settings/keepalive-health-card";

export const metadata: Metadata = {
  title: "Society Settings",
};

export default async function AdminSettingsPage() {
  const [ctx, lang] = await Promise.all([
    requireAdminContext(),
    getServerLocale(),
  ]);
  if (ctx.role !== "SUPER_ADMIN") {
    redirect("/admin/dashboard");
  }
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
        <h1 className="text-[22px] font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {isBn ? "সেটিংস" : "Settings"}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isBn
            ? "সোসাইটির আর্থিক নিয়মাবলি, প্যারামিটার এবং ডাটাবেস কিপ-অ্যালাইভ স্ট্যাটাস পরিচালনা করুন।"
            : "Configure society-wide financial parameters and monitor database keepalive status."}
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

      <KeepaliveHealthCard />
    </div>
  );
}
