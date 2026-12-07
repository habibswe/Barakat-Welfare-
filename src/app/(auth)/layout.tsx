"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  LanguageToggle,
  ThemeToggleButton,
  usePreferences,
} from "@/components/providers/preferences-provider";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8 dark:bg-slate-950">
      <div className="absolute top-4 right-4 flex items-center gap-2 sm:top-6 sm:right-6">
        <LanguageToggle />
        <ThemeToggleButton />
      </div>

      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <Link
            href="/"
            className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-slate-200 transition hover:ring-emerald-400 dark:ring-slate-700"
          >
            <Image
              src="/logo.png"
              alt="Barakat Welfare Society Logo"
              width={80}
              height={80}
              className="h-full w-full object-contain"
              priority
            />
          </Link>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {isBn ? "বারাকাত ওয়েলফেয়ার সোসাইটি" : "Barakat Welfare Society"}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isBn ? "সদস্য সঞ্চয় ও আর্থিক খাতা" : "Member Savings & Financial Ledger"}
          </p>
        </div>
        {children}
        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          {isBn
            ? "শুধুমাত্র আমন্ত্রিত ও অনুমোদিত সদস্যদের জন্য। অ্যাকাউন্টের জন্য সোসাইটি অ্যাডমিনের সাথে যোগাযোগ করুন।"
            : "Invitation-only access. Contact a society administrator for membership invitations."}
        </p>
      </div>
    </div>
  );
}
