import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireMemberContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import { poishaToDecimalString } from "@/lib/finance/money";
import { getServerLocale } from "@/lib/i18n/server";
import {
  ensureCurrentMonthContributions,
  getGroupFinancialSummary,
  getMemberOwnDeposits,
} from "@/lib/queries/financial";
import { SubmitDepositView } from "@/components/features/deposits/submit-deposit-form";

export const metadata: Metadata = {
  title: "Submit Deposit",
};

export default async function SubmitDepositPage() {
  const [ctx, lang] = await Promise.all([
    requireMemberContext(),
    getServerLocale(),
  ]);
  const isBn = lang === "bn";
  await ensureCurrentMonthContributions(ctx.groupId);

  const [summary, ownDeposits] = await Promise.all([
    getGroupFinancialSummary(ctx.groupId),
    getMemberOwnDeposits(ctx.groupId, ctx.memberId),
  ]);

  const today = getDhakaToday();
  const expectedBdt = poishaToDecimalString(
    summary?.monthlyContributionPoisha ?? 500_000
  );

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/dashboard"
          className="mb-1.5 inline-flex items-center gap-1 text-[13px] font-semibold text-[#2E2A85] hover:underline dark:text-[#A5B4FC]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isBn ? "হোম" : "Home"}</span>
        </Link>
        <h1 className="text-[22px] font-bold leading-tight text-slate-900 dark:text-white">
          {isBn ? "ডিপোজিট জমা দিন" : "Submit a deposit"}
        </h1>
        <p className="mt-1 text-[13px] leading-snug text-slate-500 dark:text-slate-400">
          {isBn
            ? "অ্যাডমিন যাচাইয়ের জন্য আপনার জমার তথ্য রেকর্ড করুন।"
            : "Record your deposit for administrator verification."}
        </p>
      </div>

      <SubmitDepositView
        defaultDate={today.isoDate}
        monthlyExpectedBdt={expectedBdt}
        ownDeposits={ownDeposits}
      />
    </div>
  );
}
