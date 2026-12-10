import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BookOpen, Home, LayoutDashboard, SearchX } from "lucide-react";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { getServerLocale } from "@/lib/i18n/server";

export default async function NotFoundPage() {
  const lang = await getServerLocale();
  const isBn = lang === "bn";

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-900 dark:bg-[#0B0E14] dark:text-slate-100">
      <PublicNavbar />

      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-3xl flex-col items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full overflow-hidden rounded-[28px] border border-slate-200/70 bg-white shadow-[0_24px_60px_-28px_rgba(46,42,133,0.22)] dark:border-[#1F2937] dark:bg-[#151A25] dark:shadow-[0_24px_60px_-28px_rgba(0,0,0,0.6)]">
          {/* Indigo Header Banner */}
          <div className="relative overflow-hidden bg-gradient-to-br from-[#2E2A85] via-[#2C2F99] to-[#1E3A8A] px-6 py-9 text-center text-white dark:from-[#3730A3] dark:via-[#2E2A85] dark:to-[#1E1B4B]">
            <div className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-indigo-300/15 blur-2xl" />

            <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white p-1 shadow-lg ring-4 ring-white/20">
              <Image
                src="/logo.png"
                alt={isBn ? "বারাকাত ওয়েলফেয়ার সোসাইটি" : "Barakat Welfare Society"}
                width={64}
                height={64}
                className="h-full w-full rounded-full object-contain"
                priority
              />
            </div>

            <div className="relative inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-indigo-100">
              <SearchX className="h-3.5 w-3.5" />
              <span>{isBn ? "ত্রুটি ৪০৪ · পাতা পাওয়া যায়নি" : "Error 404 · Page Not Found"}</span>
            </div>

            <h1 className="relative mt-4 text-5xl font-extrabold tracking-tight tabular-nums sm:text-6xl">
              {isBn ? "৪০৪" : "404"}
            </h1>
            <p className="relative mt-2 text-lg font-bold text-white sm:text-xl">
              {isBn
                ? "দুঃখিত, আপনি যে পাতাটি খুঁজছেন তা পাওয়া যায়নি"
                : "Sorry, the page you are looking for could not be found"}
            </p>
          </div>

          {/* Body & Quick Navigation */}
          <div className="space-y-6 px-6 py-7 text-center sm:px-10 sm:py-8">
            <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {isBn
                ? "লিংকটি ভুল হতে পারে অথবা পাতাটি সরিয়ে নেওয়া হয়েছে। নিচের বাটনগুলো ব্যবহার করে আপনার পোর্টাল বা মূল পাতায় ফিরে যান।"
                : "The link may be incorrect or the page has been moved. Use the shortcuts below to return to the home page or your portal."}
            </p>

            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#2E2A85] px-6 text-sm font-bold text-white shadow-[0_12px_24px_-10px_rgba(46,42,133,0.7)] transition hover:bg-[#25217A] active:scale-95 dark:bg-[#4F46E5] dark:hover:bg-[#4338CA]"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>{isBn ? "পোর্টালে ফিরে যান" : "Go to Portal"}</span>
              </Link>

              <Link
                href="/"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-200 bg-[#F8F9FC] px-6 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-95 dark:border-[#1F2937] dark:bg-[#0F131C] dark:text-slate-200 dark:hover:bg-[#1B2130]"
              >
                <Home className="h-4 w-4" />
                <span>{isBn ? "মূল পাতা" : "Home Page"}</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 border-t border-slate-100 pt-5 text-xs font-semibold text-slate-500 dark:border-[#1F2937] dark:text-slate-400">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 transition hover:text-[#2E2A85] dark:hover:text-[#A5B4FC]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{isBn ? "লগইন পাতা" : "Login"}</span>
              </Link>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <Link
                href="/user-guide"
                className="inline-flex items-center gap-1.5 transition hover:text-[#2E2A85] dark:hover:text-[#A5B4FC]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>{isBn ? "ইউজার গাইড" : "User Guide"}</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
