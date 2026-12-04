import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/guards";

export default async function HomePage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  if (ctx.status === "INACTIVE") {
    redirect("/login?error=account_inactive");
  }
  if (ctx.role === "ADMIN") {
    redirect("/admin/dashboard");
  }
  redirect("/dashboard");
}
