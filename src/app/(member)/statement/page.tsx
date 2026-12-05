import type { Metadata } from "next";
import { requireMemberContext } from "@/lib/auth/guards";
import { getDhakaToday } from "@/lib/finance/dates";
import { getMonthlyStatementData } from "@/lib/queries/financial";
import { StatementView } from "@/components/features/statement/statement-view";

export const metadata: Metadata = {
  title: "Monthly Statement",
};

function parsePositiveInt(
  raw: string | string[] | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number.parseInt(String(val ?? ""), 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return fallback;
  }
  return parsed;
}

export default async function StatementPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireMemberContext();
  const params = await searchParams;
  const today = getDhakaToday();

  const year = parsePositiveInt(params.year, today.year, 2020, 2100);
  const month = parsePositiveInt(params.month, today.month, 1, 12);

  const statement = await getMonthlyStatementData(ctx.groupId, year, month);

  return (
    <StatementView
      groupName={ctx.groupName}
      generatedDate={today.isoDate}
      statement={statement}
    />
  );
}
