"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Lock } from "lucide-react";
import { PublicNavbar } from "@/components/layout/public-navbar";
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
    <div className="relative flex min-h-screen flex-col bg-[#F8F9FE] dark:bg-slate-950">
      {/* Desktop Landing-Style Navbar */}
      <PublicNavbar activePath="/login" className="hidden md:block" />

      {/* Mobile iBank Royal Indigo Auth Top Band (unchanged on mobile) */}
      <div className="relative bg-[#332A92] px-4 pt-5 pb-16 text-white sm:px-6 md:hidden dark:bg-indigo-950">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <Link
            href="/"
            className="text-sm font-semibold text-white/90 hover:text-white"
          >
            {isBn ? "← হোম" : "← Home"}
          </Link>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggleButton />
          </div>
        </div>
        <div className="mx-auto mt-5 max-w-md text-center">
          <Link
            href="/"
            className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-white p-1 shadow-lg ring-4 ring-white/25 transition hover:scale-105"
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
          <h1 className="mt-3.5 text-xl font-bold tracking-tight text-white">
            {isBn ? "বারাকাত ওয়েলফেয়ার সোসাইটি" : "Barakat Welfare Society"}
          </h1>
          <p className="mt-1 text-xs font-medium text-indigo-100/90">
            {isBn ? "সদস্য সঞ্চয় ও আর্থিক খাতা" : "Member Savings & Financial Ledger"}
          </p>
        </div>
      </div>

      {/* Desktop Soft Indigo Glow Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-20 hidden h-64 bg-linear-to-b from-[#332A92]/12 via-[#F2F1F9]/60 to-transparent md:block dark:from-indigo-950/50 dark:via-slate-950/40"
      />

      {/* Curved Sheet Content (mobile) / Minimalist iBank Centered Card (desktop) */}
      <div className="relative z-10 -mt-8 flex-1 rounded-t-[30px] bg-[#F8F9FE] px-4 pt-6 pb-10 sm:px-6 md:mt-0 md:flex md:items-center md:justify-center md:rounded-none md:bg-transparent md:py-12 lg:px-8 dark:bg-slate-950 md:dark:bg-transparent">
        <div className="mx-auto w-full max-w-md space-y-5">
          {/* Desktop Minimalist iBank Emblem Header */}
          <div className="hidden flex-col items-center text-center md:flex">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F2F1F9] text-[#332A92] shadow-sm ring-4 ring-white dark:bg-indigo-950/70 dark:text-indigo-300 dark:ring-slate-900">
              <Lock className="h-7 w-7" />
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#332A92] dark:text-indigo-400">
              {isBn ? "নিরাপদ সদস্য প্রবেশ" : "Secure Member Access"}
            </p>
          </div>

          <div className="[&>div]:md:rounded-3xl [&>div]:md:border-slate-200/80 [&>div]:md:shadow-[0_20px_50px_-15px_rgba(54,41,183,0.14)]">
            {children}
          </div>

          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            {isBn
              ? "শুধুমাত্র আমন্ত্রিত ও অনুমোদিত সদস্যদের জন্য। অ্যাকাউন্টের জন্য সোসাইটি অ্যাডমিনের সাথে যোগাযোগ করুন।"
              : "Invitation-only access. Contact a society administrator for membership invitations."}
          </p>
        </div>
      </div>
    </div>
  );
}
