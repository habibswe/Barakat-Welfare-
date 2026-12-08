import * as React from "react";
import { requireAdminContext } from "@/lib/auth/guards";
import { AppShell } from "@/components/layout/app-shell";

export default async function AdminAreaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAdminContext();

  return (
    <AppShell
      groupName={ctx.groupName}
      userName={ctx.fullName}
      userEmail={ctx.email}
      role={ctx.role}
      committeeRole={ctx.committeeRole}
      portal="admin"
    >
      {children}
    </AppShell>
  );
}
