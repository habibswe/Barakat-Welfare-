"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, User } from "lucide-react";
import { z } from "zod";
import { signInWithIdentifierAction } from "@/actions/auth";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldWrapper, Input, PasswordInput } from "@/components/ui/input";
import { translateFeedback } from "@/lib/i18n/feedback";

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Enter your username or email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export function LoginForm({
  initialError,
  nextPath,
}: {
  initialError?: string;
  nextPath?: string;
}) {
  const { lang } = usePreferences();
  const isBn = lang === "bn";
  const [identifier, setIdentifier] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(initialError ?? null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [portalChoiceOpen, setPortalChoiceOpen] = React.useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? "Check your login details";
      setError(translateFeedback(msg, lang));
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await signInWithIdentifierAction({
        identifier: parsed.data.identifier,
        password: parsed.data.password,
      });

      if (!res.ok) {
        setError(translateFeedback(res.message ?? "Invalid login credentials", lang));
        return;
      }

      const hasExplicitNext =
        Boolean(nextPath) &&
        nextPath!.startsWith("/") &&
        !nextPath!.startsWith("//") &&
        nextPath !== "/";

      if (hasExplicitNext) {
        window.location.assign(nextPath!);
        return;
      }

      if (res.role === "ADMIN" || res.role === "SUPER_ADMIN") {
        setPortalChoiceOpen(true);
        return;
      }

      window.location.assign("/dashboard");
    } catch {
      setError(
        isBn
          ? "এই মুহূর্তে লগইন করা যাচ্ছে না। অনুগ্রহ করে আবার চেষ্টা করুন।"
          : "Unable to sign in right now. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[18px]">
          {isBn ? "আপনার অ্যাকাউন্টে লগইন করুন" : "Sign in to your account"}
        </CardTitle>
        <CardDescription>
          {isBn
            ? "আপনার ইউজারনেম অথবা ইমেইল ও পাসওয়ার্ড লিখুন।"
            : "Enter your username or email address and password."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error ? <Alert tone="error">{translateFeedback(error, lang)}</Alert> : null}

          <FieldWrapper
            id="identifier"
            label={isBn ? "ইউজারনেম অথবা ইমেইল" : "Username or Email"}
            required
          >
            <Input
              id="identifier"
              name="identifier"
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="username"
              placeholder={isBn ? "ইউজারনেম অথবা ইমেইল" : "Username or email"}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </FieldWrapper>

          <FieldWrapper
            id="password"
            label={isBn ? "পাসওয়ার্ড" : "Password"}
            required
          >
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              placeholder="••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </FieldWrapper>

          <div className="flex items-center justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-[#2E2A85] hover:underline dark:text-[#A5B4FC]"
            >
              {isBn ? "পাসওয়ার্ড ভুলে গেছেন?" : "Forgot password?"}
            </Link>
          </div>

          <Button type="submit" pill size="lg" className="w-full" isLoading={isSubmitting}>
            {isBn ? "লগইন করুন" : "Sign in"}
          </Button>
        </form>
      </CardContent>

      {/* Post-Login Portal Chooser (Bottom Sheet on Mobile <1024px, Centered Modal on >=1024px) */}
      {portalChoiceOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] lg:items-center lg:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="portal-choice-title"
        >
          <div className="w-full max-w-md rounded-t-[28px] border border-slate-200/80 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl animate-[bws-slideup_0.25s_cubic-bezier(0.2,0.8,0.2,1)] lg:rounded-3xl lg:p-6 lg:animate-[bws-fadein_0.2s_ease-out] dark:border-[#1F2937] dark:bg-[#151A25]">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 lg:hidden dark:bg-[#2A3344]" />
            <h2
              id="portal-choice-title"
              className="text-[18px] font-bold text-slate-900 dark:text-white"
            >
              {isBn ? "আপনি কোথায় প্রবেশ করতে চান?" : "Where would you like to enter?"}
            </h2>
            <p className="mt-1 text-[12.5px] leading-snug text-slate-500 dark:text-slate-400">
              {isBn
                ? "আপনার অ্যাডমিন ও ব্যক্তিগত পোর্টাল আলাদা রাখা হয়েছে। যেকোনো সময় সাইডবার থেকে পোর্টাল পরিবর্তন করতে পারবেন।"
                : "Your Member and Admin portals are separated. You can switch portals anytime from the sidebar."}
            </p>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={() => window.location.assign("/dashboard")}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-[#2E2A85]/40 hover:bg-[#F1F0FB]/60 active:scale-[0.99] dark:border-[#1F2937] dark:bg-[#0F131C] dark:hover:border-[#4F46E5]"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#EEEDFB] text-[#2E2A85] dark:bg-[#4F46E5]/15 dark:text-[#A5B4FC]">
                    <User className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {isBn ? "আমার পোর্টাল (সদস্য)" : "My Portal (Member)"}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isBn
                        ? "ব্যক্তিগত ড্যাশবোর্ড, চাঁদা, জমা দিন ও প্রোফাইল"
                        : "Personal dashboard, dues, deposit & profile"}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => window.location.assign("/admin")}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#2E2A85]/25 bg-[#F1F0FB] p-4 text-left transition-all hover:bg-[#E7E5F9] active:scale-[0.99] dark:border-[#4F46E5]/50 dark:bg-[#4F46E5]/12 dark:hover:bg-[#4F46E5]/20"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2E2A85] text-white dark:bg-[#4F46E5]">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#2E2A85] dark:text-[#C7D2FE]">
                      {isBn ? "অ্যাডমিন পোর্টাল" : "Admin Portal"}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {isBn
                        ? "জমা অনুমোদন, খরচ, সদস্য, রিপোর্ট ও অডিট"
                        : "Deposit approvals, expenses, members, reports & audit"}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#2E2A85] dark:text-[#A5B4FC]" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
