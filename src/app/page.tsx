import { redirect } from "next/navigation";
import { LandingView } from "@/components/features/landing/landing-view";
import { getAuthContext } from "@/lib/auth/guards";
import { isAdminRole } from "@/types/domain";

export default async function HomePage() {
  const ctx = await getAuthContext();

  if (ctx) {
    if (isAdminRole(ctx.role)) {
      redirect("/admin/dashboard");
    }
    redirect("/dashboard");
  }

  return <LandingView />;
}
