import * as React from "react";
import { ShieldCheck } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">
            Barakat Welfare Society
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Member Savings & Financial Ledger
          </p>
        </div>
        {children}
        <p className="text-center text-xs text-slate-500">
          Invitation-only access. Contact a society administrator for membership
          invitations.
        </p>
      </div>
    </div>
  );
}
