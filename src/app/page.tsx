import { redirect } from "next/navigation";
import { requireMemberContext } from "@/lib/auth/guards";
import { isAdminRole } from "@/types/domain";

export default async function HomePage() {
  const ctx = await requireMemberContext();
  if (isAdminRole(ctx.role)) {
    redirect("/admin/dashboard");
  }
  redirect("/dashboard");
}
