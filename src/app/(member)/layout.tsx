import * as React from "react";
import { requireMemberContext } from "@/lib/auth/guards";
import { getUserNotifications } from "@/lib/queries/notifications";
import { AppShell } from "@/components/layout/app-shell";

export default async function MemberAreaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireMemberContext();
  const { items: notifications } = await getUserNotifications(
    ctx.userId,
    ctx.groupId
  );

  return (
    <AppShell
      groupName={ctx.groupName}
      userName={ctx.fullName}
      userEmail={ctx.email}
      role={ctx.role}
      committeeRole={ctx.committeeRole}
      portal="member"
      notifications={notifications}
    >
      {children}
    </AppShell>
  );
}
