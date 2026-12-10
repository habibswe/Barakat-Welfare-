import type { Metadata } from "next";
import { requireMemberContext } from "@/lib/auth/guards";
import { getServerLocale } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/features/members/profile-form";

export const metadata: Metadata = {
  title: "Profile",
};

export default async function ProfilePage() {
  const [ctx, lang] = await Promise.all([
    requireMemberContext(),
    getServerLocale(),
  ]);
  const isBn = lang === "bn";
  const supabase = await createSupabaseServerClient();
  const { data: profileRow } = await supabase
    .from("profiles")
    .select("address")
    .eq("id", ctx.userId)
    .maybeSingle();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-bold leading-tight text-slate-900 dark:text-white">
          {isBn ? "আপনার প্রোফাইল" : "Your profile"}
        </h1>
        <p className="mt-1 text-[13px] leading-snug text-slate-500 dark:text-slate-400">
          {isBn
            ? "আপনার যোগাযোগের তথ্য এবং অ্যাকাউন্টের পাসওয়ার্ড পরিচালনা করুন।"
            : "Manage your contact details and account password."}
        </p>
      </div>

      <ProfileForm
        email={ctx.email}
        username={ctx.username}
        initialFullName={ctx.fullName}
        initialPhone={ctx.phone}
        initialAddress={profileRow?.address ?? null}
        role={ctx.role}
        committeeRole={ctx.committeeRole}
        status={ctx.status}
      />
    </div>
  );
}
