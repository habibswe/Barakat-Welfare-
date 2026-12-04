import type { Metadata } from "next";
import { requireAdminContext } from "@/lib/auth/guards";
import { getAdminDepositsQueue } from "@/lib/queries/financial";
import { AdminDepositsQueue } from "@/components/features/deposits/admin-deposits-queue";

export const metadata: Metadata = {
  title: "Deposit Approvals",
};

export default async function AdminDepositsPage() {
  const ctx = await requireAdminContext();
  const deposits = await getAdminDepositsQueue(ctx.groupId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Deposit Approvals
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Inspect private payment slips and verify member bank deposits.
        </p>
      </div>

      <AdminDepositsQueue deposits={deposits} currentUserId={ctx.userId} />
    </div>
  );
}
