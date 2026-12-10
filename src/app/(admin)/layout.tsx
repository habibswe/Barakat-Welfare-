import * as React from "react";
import { requireAdminContext } from "@/lib/auth/guards";
import { getUserNotifications } from "@/lib/queries/notifications";
import { AppShell } from "@/components/layout/app-shell";

export default async function AdminAreaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAdminContext();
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
      portal="admin"
      notifications={notifications}
    >
      {children}
    </AppShell>
  );
}
