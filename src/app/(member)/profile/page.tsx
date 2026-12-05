import type { Metadata } from "next";
import { requireMemberContext } from "@/lib/auth/guards";
import { ProfileForm } from "@/components/features/members/profile-form";

export const metadata: Metadata = {
  title: "Profile",
};

export default async function ProfilePage() {
  const ctx = await requireMemberContext();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Your Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your contact details and account password.
        </p>
      </div>

      <ProfileForm
        email={ctx.email}
        username={ctx.username}
        initialFullName={ctx.fullName}
        initialPhone={ctx.phone}
        role={ctx.role}
        status={ctx.status}
      />
    </div>
  );
}
