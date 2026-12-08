import * as React from "react";
import { requireMemberContext } from "@/lib/auth/guards";
import { AppShell } from "@/components/layout/app-shell";

export default async function MemberAreaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireMemberContext();

  return (
    <AppShell
      groupName={ctx.groupName}
      userName={ctx.fullName}
      userEmail={ctx.email}
      role={ctx.role}
      committeeRole={ctx.committeeRole}
      portal="member"
    >
      {children}
    </AppShell>
  );
}
