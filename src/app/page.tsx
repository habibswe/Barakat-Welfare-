import { redirect } from "next/navigation";
import { requireMemberContext } from "@/lib/auth/guards";

export default async function HomePage() {
  const ctx = await requireMemberContext();
  if (ctx.role === "ADMIN") {
    redirect("/admin/dashboard");
  }
  redirect("/dashboard");
}
