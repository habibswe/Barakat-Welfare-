"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  FileText,
  Landmark,
  ScrollText,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ConstitutionArticlesGrid } from "@/components/features/constitution/constitution-articles";
import {
  LanguageToggle,
  ThemeToggleButton,
  usePreferences,
} from "@/components/providers/preferences-provider";

export function LandingView() {
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const features = isBn
    ? [
        {
          icon: CalendarCheck,
          title: "মাসিক চাঁদা ও বকেয়া ট্র্যাকিং",
          desc: "সদস্যপ্রতি মাসিক ৳৫,০০০ চাঁদা (প্রতি মাসের ২০ তারিখের মধ্যে), স্বয়ংক্রিয় বকেয়া হিসাব ও রিমাইন্ডার।",
        },
        {
          icon: CheckCircle2,
          title: "ডিপোজিট সাবমিশন ও অ্যাপ্রুভাল",
          desc: "ব্যাংক, নগদ, বিকাশ বা নগদ (খরচসহ) মাধ্যমে জমা ও অ্যাডমিন ভেরিফিকেশন — স্ব-অনুমোদন নিষিদ্ধ।",
        },
        {
          icon: FileText,
          title: "অফিশিয়াল মাসিক স্টেটমেন্ট (PDF)",
          desc: "পূর্বের জমা, চলতি মাস, মোট জমা, কথায় পরিমাণ ও সভাপতি/সম্পাদক/কোষাধ্যক্ষের স্বাক্ষরসহ A4 প্রিন্ট।",
        },
        {
          icon: ScrollText,
          title: "সমিতির নীতিমালা ও গঠনতন্ত্র",
          desc: "১–১১ নং ধারা, কার্যকরী কমিটির পদবী এবং সদস্যদের সম্মিলিত নিয়মকানুন সবার জন্য উন্মুক্ত।",
        },
        {
          icon: Landmark,
          title: "অপরিবর্তনীয় লেজার ও ব্যাংক মিলানো",
          desc: "খরচ এন্ট্রি, রিভার্সাল, অডিট লগ এবং ব্যাংক স্টেটমেন্টের সাথে রিকনসিলিয়েশন স্ন্যাপশট।",
        },
        {
          icon: Users,
          title: "৩-স্তরের রোল ও নিরাপত্তা",
          desc: "সুপার অ্যাডমিন, অ্যাডমিনিস্ট্রেশন ও সদস্য পোর্টাল — প্রতিটি অ্যাকশন রো-লেভেল সিকিউরিটি (RLS) দ্বারা সুরক্ষিত।",
        },
      ]
    : [
        {
          icon: CalendarCheck,
          title: "Monthly Dues & Overdue Tracking",
          desc: "Track ৳5,000 monthly contributions (due by the 20th), derived PAID/PARTIAL/PENDING/OVERDUE statuses.",
        },
        {
          icon: CheckCircle2,
          title: "Deposit Recording & Verification",
          desc: "Submit via Bank, Cash, bKash, or Nagad (with fee notice) and enforce strict dual-control admin approval.",
        },
        {
          icon: FileText,
          title: "Official Monthly Statement (PDF)",
          desc: "A4 print-ready monthly statement with Previous, This Month, Total, In-Words, and officer signature blocks.",
        },
        {
          icon: ScrollText,
          title: "Society Constitution & Bylaws",
          desc: "Bilingual Articles 1–11, live Executive Committee roster, and member-agreed policies in one place.",
        },
        {
          icon: Landmark,
          title: "Immutable Ledger & Reconciliation",
          desc: "Expense posting, reversals, audit logs, and immutable bank statement reconciliation snapshots.",
        },
        {
          icon: Users,
          title: "3-Tier RBAC & Security",
          desc: "Super Admin, Administration, and Member portals backed by PostgreSQL Row-Level Security.",
        },
      ];

  return (
    <div className="min-h-screen scroll-smooth bg-slate-50 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
      {/* Header / Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-emerald-200 bg-white p-0.5 shadow-sm dark:border-emerald-800">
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
              <span className="block text-base font-extrabold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                {isBn ? "বারাকাত ওয়েলফেয়ার সোসাইটি" : "Barakat Welfare Society"}
              </span>
              <span className="block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                {isBn
                  ? "সাবালিয়া, টাঙ্গাইল সদর · প্রতিষ্ঠাকাল: ০১/০৮/২০২৬"
                  : "Sabalia, Tangail Sadar · Est. 01/08/2026"}
              </span>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex dark:text-slate-300">
            <a
              href="#features"
              className="transition hover:text-emerald-700 dark:hover:text-emerald-400"
            >
              {isBn ? "বৈশিষ্ট্যসমূহ" : "Features"}
            </a>
            <a
              href="#roles"
              className="transition hover:text-emerald-700 dark:hover:text-emerald-400"
            >
              {isBn ? "রোল ও দায়িত্ব" : "Roles"}
            </a>
            <a
              href="#constitution"
              className="transition hover:text-emerald-700 dark:hover:text-emerald-400"
            >
              {isBn ? "সমিতির নীতিমালা" : "Constitution"}
            </a>
            <a
              href="/docs/user-guide.html"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{isBn ? "ইউজার গাইড" : "User Guide"}</span>
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggleButton />
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-md shadow-emerald-900/20 transition hover:bg-emerald-800 sm:px-5 sm:py-2.5 sm:text-sm dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              <span>{isBn ? "লগইন" : "Sign In"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-linear-to-b from-emerald-900/5 via-slate-50 to-slate-50 pt-14 pb-20 lg:pt-24 lg:pb-28 dark:from-emerald-950/30 dark:via-slate-950 dark:to-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-100/80 px-3.5 py-1.5 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-600 dark:bg-emerald-400" />
              {isBn
                ? "স্বচ্ছ ও নিখুঁত আর্থিক খাতা (Invitation-Only Ledger)"
                : "Transparent & Auditable Society Financial Ledger"}
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              {isBn ? (
                <>
                  সোসাইটির আর্থিক ব্যবস্থাপনা এখন আরও{" "}
                  <span className="text-emerald-700 dark:text-emerald-400">
                    স্বচ্ছ ও নির্ভরযোগ্য
                  </span>
                </>
              ) : (
                <>
                  Society Finances Made{" "}
                  <span className="text-emerald-700 dark:text-emerald-400">
                    Transparent &amp; Auditable
                  </span>
                </>
              )}
            </h1>

            <p className="mt-6 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {isBn
                ? "বারাকাত ওয়েলফেয়ার সোসাইটির মাসিক চাঁদা সংগ্রহ, ডিপোজিট যাচাইকরণ, খরচ ব্যবস্থাপনা, নীতিমালা এবং অফিশিয়াল মাসিক স্টেটমেন্ট তৈরির একটি নিরাপদ ডিজিটাল প্ল্যাটফর্ম।"
                : "A secure digital ledger for managing Barakat Welfare Society monthly contributions, deposit approvals, shared expenses, bylaws, and official monthly statements."}
            </p>

            <div className="mt-9 flex flex-wrap justify-center gap-3.5">
              <Link
                href="/login"
                className="inline-flex items-center gap-2.5 rounded-xl bg-emerald-700 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/25 transition hover:bg-emerald-800 sm:text-base dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                <span>{isBn ? "পোর্টালে প্রবেশ করুন" : "Enter Portal"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="/docs/user-guide.html"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-7 py-3.5 text-sm font-bold text-slate-700 shadow-xs transition hover:bg-slate-100 sm:text-base dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <BookOpen className="h-4 w-4" />
                <span>
                  {isBn
                    ? "ইন্টারেক্টিভ ইউজার গাইড"
                    : "Interactive User Guide"}
                </span>
              </a>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 text-center shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isBn ? "কারেন্সি ও টাইমজোন" : "Currency & Zone"}
              </span>
              <span className="mt-1 block text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                {isBn ? "BDT (৳) · ঢাকা" : "BDT (৳) · Dhaka"}
              </span>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 text-center shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isBn ? "মাসিক চাঁদা" : "Monthly Fee"}
              </span>
              <span className="mt-1 block text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                {isBn ? "৳৫,০০০" : "৳5,000"}
              </span>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 text-center shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isBn ? "জমার শেষ তারিখ" : "Due Date"}
              </span>
              <span className="mt-1 block text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                {isBn ? "প্রতি মাসের ২০ তারিখ" : "20th of Month"}
              </span>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 text-center shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isBn ? "নিরাপত্তা" : "Security"}
              </span>
              <span className="mt-1 block text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                {isBn ? "৩-স্তরের RBAC" : "3-Tier RBAC"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="border-t border-slate-200 bg-white py-16 lg:py-20 dark:border-slate-800 dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {isBn
                ? "কেন বারাকাত ওয়েলফেয়ার ডিজিটাল খাতা?"
                : "Built for Complete Financial Accountability"}
            </h2>
            <p className="mt-2.5 text-sm text-slate-500 sm:text-base dark:text-slate-400">
              {isBn
                ? "প্রতিটি টাকা, অনুমোদন, খরচ এবং অডিট লগ স্বচ্ছভাবে সংরক্ষিত থাকে।"
                : "Every deposit, approval, expense, and audit event is permanently traceable."}
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Roles Section */}
      <section
        id="roles"
        className="border-t border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  {isBn ? "সুপার অ্যাডমিন" : "Super Admin"}
                </span>
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                {isBn
                  ? "সদস্য তৈরি/আমন্ত্রণ, কমিটির পদবী ও রোল নির্ধারণ, পাসওয়ার্ড রিসেট এবং সোসাইটির মূল সেটিংস নিয়ন্ত্রণ।"
                  : "Creates/invites members, assigns committee positions & roles, resets passwords, and configures society rules."}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-sky-700 dark:text-sky-400">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  {isBn ? "অ্যাডমিনিস্ট্রেশন" : "Administration"}
                </span>
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                {isBn
                  ? "ডিপোজিট যাচাই ও অনুমোদন, খরচ এন্ট্রি/রিভার্সাল, ব্যাংক রিকনসিলিয়েশন ও রিপোর্ট পরিচালনা।"
                  : "Verifies deposits, records & reverses expenses, logs bank reconciliations, and reviews financial reports."}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Users className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  {isBn ? "সদস্য" : "Member"}
                </span>
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                {isBn
                  ? "নিজের ও সোসাইটির ড্যাশবোর্ড, মাসিক চাঁদা ও বকেয়া, লেনদেন, মাসিক স্টেটমেন্ট PDF ও নীতিমালা দেখা।"
                  : "Views society & personal balances, contribution dues, ledger history, printable statements, and bylaws."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Public Constitution / Bylaws Section */}
      <section
        id="constitution"
        className="border-t border-slate-200 bg-white py-16 lg:py-20 dark:border-slate-800 dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              <ScrollText className="h-3.5 w-3.5" />
              {isBn ? "সমিতির গঠনতন্ত্র ও নীতিমালা" : "Society Constitution & Bylaws"}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {isBn
                ? "বারাকাত ওয়েলফেয়ার সোসাইটির নীতিমালা (১–১১ নং ধারা)"
                : "Barakat Welfare Society Bylaws (Articles 1–11)"}
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {isBn
                ? "সদস্য হওয়ার নিয়ম, মাসিক চাঁদা, বিকাশ/নগদ চার্জ নীতি, কার্যকরী কমিটি ও অডিট নিয়মাবলি।"
                : "Membership rules, monthly dues, bKash/Nagad fee policy, executive committee structure, and audit guidelines."}
            </p>
          </div>

          <ConstitutionArticlesGrid
            lang={lang}
            monthlyAmountFormatted={isBn ? "৳৫,০০০" : "৳5,000"}
            monthlyDueDay={20}
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-10 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="Barakat Welfare Society"
              width={28}
              height={28}
              className="rounded-full object-contain"
            />
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {isBn ? "বারাকাত ওয়েলফেয়ার সোসাইটি" : "Barakat Welfare Society"}
            </span>
          </div>
          <p className="text-xs">
            © 2026 Barakat Welfare Society ·{" "}
            {isBn ? "সাবালিয়া, টাঙ্গাইল সদর" : "Sabalia, Tangail Sadar"}
          </p>
          <div className="flex items-center gap-5 text-xs font-semibold">
            <a
              href="/docs/user-guide.html"
              target="_blank"
              rel="noreferrer"
              className="hover:text-emerald-700 dark:hover:text-emerald-400"
            >
              {isBn ? "ইউজার গাইড" : "User Guide"}
            </a>
            <Link
              href="/login"
              className="hover:text-emerald-700 dark:hover:text-emerald-400"
            >
              {isBn ? "লগইন" : "Sign In"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
