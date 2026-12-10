import { redirect } from "next/navigation";
import { LandingView } from "@/components/features/landing/landing-view";
import { getAuthContext } from "@/lib/auth/guards";
import { parseBdtToPoisha } from "@/lib/finance/money";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isAdminRole } from "@/types/domain";

async function getPublicSocietySettings(): Promise<{
  monthlyFeePoisha: number;
  dueDay: number;
}> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("groups")
      .select("monthly_contribution_amount, monthly_due_day")
      .limit(1)
      .maybeSingle();

    if (!data) {
      return { monthlyFeePoisha: 500000, dueDay: 20 };
    }
    return {
      monthlyFeePoisha: parseBdtToPoisha(String(data.monthly_contribution_amount ?? "5000")),
      dueDay: data.monthly_due_day ?? 20,
    };
  } catch {
    return { monthlyFeePoisha: 500000, dueDay: 20 };
  }
}

export default async function HomePage() {
  const ctx = await getAuthContext();

  if (ctx) {
    if (isAdminRole(ctx.role)) {
      redirect("/admin/dashboard");
    }
    redirect("/dashboard");
  }

  const settings = await getPublicSocietySettings();

  return (
    <LandingView
      monthlyFeePoisha={settings.monthlyFeePoisha}
      dueDay={settings.dueDay}
    />
  );
}
