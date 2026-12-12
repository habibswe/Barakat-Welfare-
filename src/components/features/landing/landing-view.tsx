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
import { PublicNavbar } from "@/components/layout/public-navbar";
import { usePreferences } from "@/components/providers/preferences-provider";
import { formatBdt, formatLocalizedNumber } from "@/lib/finance/money";

export function LandingView({
  monthlyFeePoisha = 500000,
  dueDay = 20,
}: {
  monthlyFeePoisha?: number;
  dueDay?: number;
}) {
  const { lang, setLang } = usePreferences();
  const isBn = lang === "bn";

  const monthlyFormatted = formatBdt(monthlyFeePoisha, { locale: lang });
  const dueDayFormatted = formatLocalizedNumber(dueDay, lang);

  const features = isBn
    ? [
        {
          icon: CalendarCheck,
          title: "মাসিক চাঁদা ও বকেয়া ট্র্যাকিং",
          desc: `সদস্যপ্রতি মাসিক ${monthlyFormatted} চাঁদা (প্রতি মাসের ${dueDayFormatted} তারিখের মধ্যে), এবং মাস-শেষের (Asia/Dhaka) নিয়মে স্বয়ংক্রিয় বকেয়া হিসাব।`,
        },
        {
          icon: CheckCircle2,
          title: "ডিপোজিট সাবমিশন ও অ্যাপ্রুভাল",
          desc: "ব্যাংক, নগদ, বিকাশ বা নগদ (খরচসহ) মাধ্যমে TrxID ও রসিদসহ জমা এবং অ্যাডমিন ভেরিফিকেশন — স্ব-অনুমোদন নিষিদ্ধ।",
        },
        {
          icon: FileText,
          title: "অফিশিয়াল মাসিক স্টেটমেন্ট (PDF)",
          desc: "পূর্বের জমা, চলতি মাস, মোট জমা, কথায় পরিমাণ ও সভাপতি/সম্পাদক/কোষাধ্যক্ষের স্বাক্ষরসহ A4 প্রিন্ট।",
        },
        {
          icon: ScrollText,
          title: "সমিতির নীতিমালা ও গঠনতন্ত্র",
          desc: "১–১০ নং ধারা, কার্যকরী কমিটির পদবী এবং সদস্যদের সম্মিলিত নিয়মকানুন সবার জন্য উন্মুক্ত।",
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
          desc: `Track ${monthlyFormatted} monthly contributions (due by the ${dueDayFormatted}th), with month-end (Asia/Dhaka) PAID/PARTIAL/PENDING/OVERDUE derivation.`,
        },
        {
          icon: CheckCircle2,
          title: "Deposit Recording & Verification",
          desc: "Submit via Bank, Cash, bKash, or Nagad with TrxID & receipt upload, protected by strict dual-control admin approval.",
        },
        {
          icon: FileText,
          title: "Official Monthly Statement (PDF)",
          desc: "A4 print-ready monthly statement with Previous, This Month, Total, In-Words, and officer signature blocks.",
        },
        {
          icon: ScrollText,
          title: "Society Constitution & Bylaws",
          desc: "Bilingual Articles 1–10, Executive Committee structure, and member-agreed policies in one place.",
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
    <div className="min-h-screen scroll-smooth bg-[#F8F9FC] text-slate-900 antialiased dark:bg-[#0B0E14] dark:text-slate-100">
      <PublicNavbar isLanding />

      {/* Mobile compact language bar */}
      <div className="flex items-center justify-center gap-2 border-b border-slate-200/70 bg-white/80 px-4 py-2 sm:hidden dark:border-[#1F2937] dark:bg-[#151A25]/80">
        <div className="flex rounded-full bg-slate-100 p-0.5 dark:bg-[#0F131C]">
          {(
            [
              ["bn", "বাংলা"],
              ["en", "English"],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={`h-7 rounded-full px-3 text-xs font-semibold transition ${
                lang === code
                  ? "bg-[#2E2A85] text-white dark:bg-[#4F46E5]"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#2E2A85]/8 via-[#F8F9FC] to-[#F8F9FC] pt-12 pb-16 lg:pt-22 lg:pb-24 dark:from-[#3730A3]/20 dark:via-[#0B0E14] dark:to-[#0B0E14]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#EEEDFB] px-3.5 py-1.5 text-xs font-bold text-[#2E2A85] ring-1 ring-[#2E2A85]/10 dark:bg-[#4F46E5]/15 dark:text-[#A5B4FC] dark:ring-[#4F46E5]/30">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#2E2A85] dark:bg-[#A5B4FC]" />
              {isBn
                ? "স্বচ্ছ ও নিখুঁত আর্থিক খাতা (Invitation-Only Ledger)"
                : "Transparent & Auditable Society Financial Ledger"}
            </span>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-[54px] lg:leading-[1.15] dark:text-white">
              {isBn ? (
                <>
                  সোসাইটির আর্থিক ব্যবস্থাপনা এখন আরও{" "}
                  <span className="text-[#2E2A85] dark:text-[#A5B4FC]">
                    স্বচ্ছ ও নির্ভরযোগ্য
                  </span>
                </>
              ) : (
                <>
                  Society Finances Made{" "}
                  <span className="text-[#2E2A85] dark:text-[#A5B4FC]">
                    Transparent &amp; Auditable
                  </span>
                </>
              )}
            </h1>

            <p className="mt-5 text-[15.5px] leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {isBn
                ? "বারাকাত ওয়েলফেয়ার সোসাইটির মাসিক চাঁদা সংগ্রহ, ডিপোজিট যাচাইকরণ, খরচ ব্যবস্থাপনা, নীতিমালা এবং অফিশিয়াল মাসিক স্টেটমেন্ট তৈরির একটি নিরাপদ ডিজিটাল প্ল্যাটফর্ম।"
                : "A secure digital ledger for managing Barakat Welfare Society monthly contributions, deposit approvals, shared expenses, bylaws, and official monthly statements."}
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3.5">
              <Link
                href="/login"
                className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#2E2A85] px-7 text-[15px] font-bold text-white shadow-[0_14px_30px_-12px_rgba(46,42,133,0.65)] transition hover:bg-[#25217A] active:scale-[0.98] dark:bg-[#4F46E5] dark:hover:bg-[#5B53F0] dark:shadow-[0_0_28px_-6px_rgba(79,70,229,0.75)]"
              >
                <span>{isBn ? "পোর্টালে প্রবেশ করুন" : "Enter Portal"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/user-guide"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-slate-200 bg-white px-7 text-[15px] font-bold text-slate-700 shadow-2xs transition hover:bg-[#F1F0FB] hover:text-[#2E2A85] dark:border-[#1F2937] dark:bg-[#151A25] dark:text-slate-200 dark:hover:bg-[#1B2130]"
              >
                <BookOpen className="h-4 w-4" />
                <span>
                  {isBn ? "ইন্টারেক্টিভ ইউজার গাইড" : "Interactive User Guide"}
                </span>
              </Link>
            </div>
          </div>

          {/* 4 Info Cards */}
          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-3.5 md:grid-cols-4">
            {[
              {
                label: isBn ? "কারেন্সি ও টাইমজোন" : "Currency & Zone",
                val: isBn ? "BDT (৳) · ঢাকা" : "BDT (৳) · Dhaka",
              },
              {
                label: isBn ? "মাসিক চাঁদা" : "Monthly Fee",
                val: monthlyFormatted,
              },
              {
                label: isBn ? "জমার শেষ তারিখ" : "Due Date",
                val: isBn
                  ? `প্রতি মাসের ${dueDayFormatted} তারিখ`
                  : `${dueDayFormatted}th of every month`,
              },
              {
                label: isBn ? "নিরাপত্তা" : "Security",
                val: isBn ? "৩-স্তরের RBAC" : "3-Tier RBAC",
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-200/70 bg-white p-5 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] dark:border-[#1F2937] dark:bg-[#151A25] dark:shadow-[0_10px_28px_-16px_rgba(0,0,0,0.7)]"
              >
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <span className="mt-1.5 block text-[17px] font-bold text-[#2E2A85] tabular-nums sm:text-lg dark:text-[#A5B4FC]">
                  {card.val}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6 Feature Cards */}
      <section
        id="features"
        className="border-t border-slate-200/70 bg-white py-16 lg:py-20 dark:border-[#1F2937] dark:bg-[#0F131C]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {isBn
                ? "কেন বারাকাত ওয়েলফেয়ার ডিজিটাল খাতা?"
                : "Built for Complete Financial Accountability"}
            </h2>
            <p className="mt-2 text-sm text-slate-500 sm:text-[15px] dark:text-slate-400">
              {isBn
                ? "প্রতিটি টাকা, অনুমোদন, খরচ এবং অডিট লগ স্বচ্ছভাবে সংরক্ষিত থাকে।"
                : "Every deposit, approval, expense, and audit event is permanently traceable."}
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] transition hover:border-[#2E2A85]/30 dark:border-[#1F2937] dark:bg-[#151A25] dark:hover:border-[#4F46E5]/50"
                >
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#F1F0FB] text-[#2E2A85] dark:bg-[#4F46E5]/15 dark:text-[#A5B4FC]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-[16px] font-bold text-slate-900 dark:text-white">
                    {f.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3 Role Responsibility Cards */}
      <section
        id="roles"
        className="border-t border-slate-200/70 bg-[#F8F9FC] py-16 dark:border-[#1F2937] dark:bg-[#0B0E14]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] dark:border-[#1F2937] dark:bg-[#151A25]">
              <div className="flex items-center gap-2 text-[#2E2A85] dark:text-[#A5B4FC]">
                <ShieldCheck className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  {isBn ? "সুপার অ্যাডমিন" : "Super Admin"}
                </span>
              </div>
              <p className="mt-3 text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                {isBn
                  ? "সদস্য তৈরি/আমন্ত্রণ, কমিটির পদবী ও রোল নির্ধারণ, সদস্যের পক্ষে জমা এন্ট্রি, পাসওয়ার্ড রিসেট, সেটিংস ও ব্যাকআপ নিয়ন্ত্রণ।"
                  : "Creates/invites members, assigns committee titles & roles, records proxy deposits, resets passwords, and controls settings & backups."}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] dark:border-[#1F2937] dark:bg-[#151A25]">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  {isBn ? "অ্যাডমিনিস্ট্রেশন" : "Administration"}
                </span>
              </div>
              <p className="mt-3 text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                {isBn
                  ? "ডিপোজিট যাচাই ও অনুমোদন (স্ব-অনুমোদন ব্যতীত), খরচ এন্ট্রি/রিভার্সাল, ব্যাংক রিকনসিলিয়েশন ও রিপোর্ট পরিচালনা।"
                  : "Verifies deposits (excluding self-approval), records & reverses expenses, logs bank reconciliations, and reviews reports."}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.18)] dark:border-[#1F2937] dark:bg-[#151A25]">
              <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400">
                <Users className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  {isBn ? "সদস্য" : "Member"}
                </span>
              </div>
              <p className="mt-3 text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                {isBn
                  ? "নিজের ও সোসাইটির ড্যাশবোর্ড, মাসিক চাঁদা ও বকেয়া, জমা প্রদান, লেনদেন, মাসিক স্টেটমেন্ট PDF ও নীতিমালা দেখা।"
                  : "Views society & personal balances, monthly dues, deposit submissions, ledger history, printable statements, and bylaws."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Public Constitution / Bylaws Section */}
      <section
        id="constitution"
        className="border-t border-slate-200/70 bg-white py-16 lg:py-20 dark:border-[#1F2937] dark:bg-[#0F131C]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30">
              <ScrollText className="h-3.5 w-3.5" />
              {isBn ? "সমিতির গঠনতন্ত্র ও নীতিমালা" : "Society Constitution & Bylaws"}
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {isBn
                ? "বারাকাত ওয়েলফেয়ার সোসাইটির নীতিমালা (১–১০ নং ধারা)"
                : "Barakat Welfare Society Bylaws (Articles 1–10)"}
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {isBn
                ? "সদস্য হওয়ার নিয়ম, মাসিক চাঁদা ও তহবিল, কার্যকরী কমিটি, সভা, শৃঙ্খলা ও অডিট নিয়মাবলি।"
                : "Membership rules, monthly dues and fund policies, executive committee structure, meetings, discipline, and audit guidelines."}
            </p>
          </div>

          <ConstitutionArticlesGrid
            lang={lang}
            monthlyAmountFormatted={monthlyFormatted}
            monthlyDueDay={dueDay}
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/70 bg-[#F8F9FC] py-10 text-sm text-slate-500 dark:border-[#1F2937] dark:bg-[#0B0E14] dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="Barakat Welfare Society"
              width={28}
              height={28}
              className="rounded-full object-contain"
            />
            <span className="font-bold text-slate-900 dark:text-white">
              {isBn ? "বারাকাত ওয়েলফেয়ার সোসাইটি" : "Barakat Welfare Society"}
            </span>
          </div>
          <p className="text-xs">
            © 2026 Barakat Welfare Society ·{" "}
            {isBn ? "সাবালিয়া, টাঙ্গাইল সদর" : "Sabalia, Tangail Sadar"}
          </p>
          <div className="flex items-center gap-5 text-xs font-semibold">
            <Link
              href="/user-guide"
              className="hover:text-[#2E2A85] dark:hover:text-[#A5B4FC]"
            >
              {isBn ? "ইউজার গাইড" : "User Guide"}
            </Link>
            <Link
              href="/login"
              className="hover:text-[#2E2A85] dark:hover:text-[#A5B4FC]"
            >
              {isBn ? "লগইন" : "Sign In"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
