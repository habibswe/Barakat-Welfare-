"use client";

import * as React from "react";
import { Activity, CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatLocalizedNumber } from "@/lib/finance/money";

export function KeepaliveHealthCard() {
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const [loading, setLoading] = React.useState(false);
  const [status, setStatus] = React.useState<{
    ok: boolean;
    latencyMs?: number;
    checkedAt?: string;
    error?: string;
  } | null>(null);

  const checkHealth = React.useCallback(async () => {
    setLoading(true);
    const start = performance.now();
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const latencyMs = Math.round(performance.now() - start);
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        timestamp?: string;
        error?: string;
      } | null;

      setStatus({
        ok: Boolean(res.ok && data?.ok),
        latencyMs,
        checkedAt: data?.timestamp ?? new Date().toISOString(),
        error: data?.error,
      });
    } catch {
      setStatus({
        ok: false,
        error: isBn ? "সার্ভার সংযোগ ব্যর্থ" : "Failed to reach health endpoint",
      });
    } finally {
      setLoading(false);
    }
  }, [isBn]);

  React.useEffect(() => {
    let active = true;
    const start = performance.now();
    fetch("/api/health", { cache: "no-store" })
      .then(async (res) => {
        const latencyMs = Math.round(performance.now() - start);
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          timestamp?: string;
          error?: string;
        } | null;
        if (!active) return;
        setStatus({
          ok: Boolean(res.ok && data?.ok),
          latencyMs,
          checkedAt: data?.timestamp ?? new Date().toISOString(),
          error: data?.error,
        });
      })
      .catch(() => {
        if (!active) return;
        setStatus({
          ok: false,
          error: isBn ? "সার্ভার সংযোগ ব্যর্থ" : "Failed to reach health endpoint",
        });
      });
    return () => {
      active = false;
    };
  }, [isBn]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#2E2A85] dark:text-[#A5B4FC]" />
            {isBn ? "সিস্টেম হেলথ ও কিপ-অ্যালাইভ (/api/health)" : "System Health & Keepalive (/api/health)"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "Supabase ডাটাবেজ সংযোগ ও ফ্রি-টিয়ার কিপ-অ্যালাইভ এন্ডপয়েন্টের বর্তমান অবস্থা।"
              : "Live status of Supabase PostgreSQL connectivity and the keepalive endpoint."}
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="soft"
          size="sm"
          pill
          isLoading={loading}
          onClick={checkHealth}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{isBn ? "পুনরায় পরীক্ষা" : "Check now"}</span>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-100/80 p-4 dark:bg-[#0F131C]">
          <div className="flex items-center gap-3">
            {status?.ok ? (
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                <CheckCircle2 className="h-5 w-5" />
              </span>
            ) : (
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                <XCircle className="h-5 w-5" />
              </span>
            )}
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {status === null
                  ? isBn
                    ? "পরীক্ষা করা হচ্ছে..."
                    : "Checking..."
                  : status.ok
                    ? isBn
                      ? "ডাটাবেজ ও এপিআই সচল"
                      : "Database & API Healthy"
                    : status.error || (isBn ? "সংযোগ সমস্যা" : "Health Check Failed")}
              </p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {status?.latencyMs !== undefined
                  ? isBn
                    ? `রেসপন্স সময়: ${formatLocalizedNumber(status.latencyMs, lang)} ms`
                    : `Response latency: ${status.latencyMs} ms`
                  : "—"}
              </p>
            </div>
          </div>
          <Badge tone={status?.ok ? "success" : "warning"}>
            {status?.ok ? (isBn ? "সচল (OK)" : "Healthy") : isBn ? "যাচাই করুন" : "Check"}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
