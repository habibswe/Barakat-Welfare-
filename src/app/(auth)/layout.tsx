import * as React from "react";
import Image from "next/image";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-slate-200">
            <Image
              src="/logo.png"
              alt="Barakat Welfare Society Logo"
              width={80}
              height={80}
              className="h-full w-full object-contain"
              priority
            />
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
