"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Moon, Sun } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";

export function PublicNavbar({
  isLanding = false,
  activePath,
  className = "",
}: {
  isLanding?: boolean;
  activePath?: "/user-guide" | "/login";
  className?: string;
}) {
  const { lang, setLang, theme, toggleTheme } = usePreferences();
  const isBn = lang === "bn";
  const isDark = theme === "dark";

  const featuresHref = isLanding ? "#features" : "/#features";
  const rolesHref = isLanding ? "#roles" : "/#roles";
  const constitutionHref = isLanding ? "#constitution" : "/#constitution";

  return (
    <header
      className={`sticky top-0 z-50 border-b border-white/15 bg-gradient-to-r from-[#2E2A85] via-[#2C2F99] to-[#1E3A8A] text-white shadow-[0_10px_28px_-16px_rgba(46,42,133,0.55)] dark:border-[#1F2937] dark:from-[#1A1747] dark:via-[#1E1B4B] dark:to-[#0F131C] ${className}`}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3">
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
          <div className="min-w-0">
            <span className="block truncate text-[15px] font-bold tracking-tight text-white sm:text-lg">
              {isBn ? "বারাকাত ওয়েলফেয়ার সোসাইটি" : "Barakat Welfare Society"}
            </span>
            <span className="block truncate text-[11px] font-medium text-indigo-100/85">
              {isBn
                ? "সাবালিয়া, টাঙ্গাইল সদর · প্রতিষ্ঠাকাল: ০১/০৮/২০২৬"
                : "Sabalia, Tangail Sadar · Est. 01/08/2026"}
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-[13.5px] font-semibold text-indigo-100/90 lg:flex">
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
                ? "border-white bg-white font-bold text-[#2E2A85] shadow-xs"
                : "border-white/20 bg-white/12 text-white hover:bg-white/20"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{isBn ? "ইউজার গাইড" : "User Guide"}</span>
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden rounded-full bg-white/12 p-1 sm:flex">
            {(
              [
                ["bn", "বাংলা"],
                ["en", "EN"],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`h-7 rounded-full px-2.5 text-xs font-semibold transition ${
                  lang === code
                    ? "bg-white text-[#2E2A85]"
                    : "text-indigo-100/85 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isBn ? "থিম পরিবর্তন" : "Toggle theme"}
            className="grid h-9 w-9 place-items-center rounded-full bg-white/12 text-white transition hover:bg-white/20"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href="/login"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-[#2E2A85] shadow-sm transition hover:bg-indigo-50 sm:h-10 sm:px-5 sm:text-[13.5px]"
          >
            <span>{isBn ? "লগইন" : "Sign In"}</span>
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
