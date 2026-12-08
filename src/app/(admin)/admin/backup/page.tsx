import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdminContext } from "@/lib/auth/guards";
import { getServerLocale } from "@/lib/i18n/server";
import { BackupRestoreCard } from "@/components/features/settings/backup-restore-card";

export const metadata: Metadata = {
  title: "Backup & Restore",
};

export default async function AdminBackupPage() {
  const [ctx, lang] = await Promise.all([
    requireAdminContext(),
    getServerLocale(),
  ]);

  if (ctx.role !== "SUPER_ADMIN") {
    redirect("/admin/dashboard");
  }

  const isBn = lang === "bn";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isBn ? "ব্যাকআপ ও রিস্টোর" : "Backup & Restore"}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isBn
            ? "সোসাইটির সব ডাটা লোকাল পিসিতে ডাউনলোড করুন এবং প্রয়োজন হলে ব্যাকআপ থেকে রিস্টোর করুন।"
            : "Download a full society backup to your local PC and restore data when needed."}
        </p>
      </div>

      <BackupRestoreCard />
    </div>
  );
}
