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
    <div className="relative flex min-h-screen flex-col bg-[#F8F9FC] dark:bg-[#0B0E14]">
      {/* Desktop Landing-Style Navbar */}
      <PublicNavbar activePath="/login" className="hidden md:block" />

      {/* Mobile Indigo Curved Auth Top Header */}
      <div className="relative bg-[#2E2A85] px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-16 text-white sm:px-6 md:hidden dark:bg-gradient-to-b dark:from-[#1A1747] dark:to-[#131137]">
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
          <p className="mt-1 text-xs font-medium text-indigo-100/85">
            {isBn ? "সদস্য সঞ্চয় ও আর্থিক খাতা" : "Member Savings & Financial Ledger"}
          </p>
        </div>
      </div>

      {/* Desktop Soft Indigo Glow Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-20 hidden h-64 bg-gradient-to-b from-[#2E2A85]/10 via-[#F1F0FB]/50 to-transparent md:block dark:from-[#3730A3]/25 dark:via-[#0B0E14]/40"
      />

      {/* Curved Sheet Content (mobile) / Centered Card (desktop) */}
      <div className="relative z-10 -mt-8 flex-1 rounded-t-[28px] bg-[#F8F9FC] px-4 pt-6 pb-10 sm:px-6 md:mt-0 md:flex md:items-center md:justify-center md:rounded-none md:bg-transparent md:py-12 lg:px-8 dark:bg-[#0B0E14] md:dark:bg-transparent">
        <div className="mx-auto w-full max-w-md space-y-5">
          {/* Desktop Emblem Header */}
          <div className="hidden flex-col items-center text-center md:flex">
            <div className="grid h-15 w-15 place-items-center rounded-full bg-[#EEEDFB] text-[#2E2A85] shadow-sm ring-4 ring-white dark:bg-[#4F46E5]/20 dark:text-[#A5B4FC] dark:ring-[#151A25]">
              <Lock className="h-6 w-6" />
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-[#2E2A85] dark:text-[#A5B4FC]">
              {isBn ? "নিরাপদ সদস্য প্রবেশ" : "Secure Member Access"}
            </p>
          </div>

          <div className="[&>div]:md:rounded-3xl">{children}</div>

          <p className="text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {isBn
              ? "শুধুমাত্র আমন্ত্রিত ও অনুমোদিত সদস্যদের জন্য। অ্যাকাউন্টের জন্য সোসাইটি অ্যাডমিনের সাথে যোগাযোগ করুন।"
              : "Invitation-only access. Contact a society administrator for membership invitations."}
          </p>
        </div>
      </div>
    </div>
  );
}
