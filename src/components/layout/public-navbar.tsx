"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import {
  LanguageToggle,
  ThemeToggleButton,
  usePreferences,
} from "@/components/providers/preferences-provider";

export function PublicNavbar({
  isLanding = false,
  activePath,
  className = "",
}: {
  isLanding?: boolean;
  activePath?: "/user-guide" | "/login";
  className?: string;
}) {
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const featuresHref = isLanding ? "#features" : "/#features";
  const rolesHref = isLanding ? "#roles" : "/#roles";
  const constitutionHref = isLanding ? "#constitution" : "/#constitution";

  return (
    <header
      className={`sticky top-0 z-50 border-b border-white/15 bg-gradient-to-r from-[#0A3288] via-[#232B8D] to-[#332A92] text-white shadow-md shadow-[#332A92]/20 dark:border-slate-800 dark:from-slate-950 dark:via-indigo-950 dark:to-slate-900 ${className}`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 shadow-sm ring-2 ring-white/30">
            <Image
              src="/logo.png"
              alt="Barakat Welfare Society Logo"
              width={44}
              height={44}
              className="h-full w-full rounded-full object-contain"
              priority
            />
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-white sm:text-lg">
              {isBn ? "বারাকাত ওয়েলফেয়ার সোসাইটি" : "Barakat Welfare Society"}
            </span>
            <span className="block text-[11px] font-semibold text-indigo-100/90">
              {isBn
                ? "সাবালিয়া, টাঙ্গাইল সদর · প্রতিষ্ঠাকাল: ০১/০৮/২০২৬"
                : "Sabalia, Tangail Sadar · Est. 01/08/2026"}
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-semibold text-indigo-100 md:flex">
          <Link href={featuresHref} className="transition hover:text-white">
            {isBn ? "বৈশিষ্ট্যসমূহ" : "Features"}
          </Link>
          <Link href={rolesHref} className="transition hover:text-white">
            {isBn ? "রোল ও দায়িত্ব" : "Roles"}
          </Link>
          <Link href={constitutionHref} className="transition hover:text-white">
            {isBn ? "সমিতির নীতিমালা" : "Constitution"}
          </Link>
          <Link
            href="/user-guide"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 transition ${
              activePath === "/user-guide"
                ? "border-white bg-white font-bold text-[#332A92] shadow-xs"
                : "border-white/25 bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{isBn ? "ইউজার গাইড" : "User Guide"}</span>
          </Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <LanguageToggle />
          <ThemeToggleButton />
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#332A92] shadow-sm transition hover:bg-indigo-50 sm:px-5 sm:py-2.5 sm:text-sm"
          >
            <span>{isBn ? "লগইন" : "Sign In"}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
