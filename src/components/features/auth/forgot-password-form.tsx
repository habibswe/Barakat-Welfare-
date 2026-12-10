"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { z } from "zod";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldWrapper, Input } from "@/components/ui/input";
import { translateFeedback } from "@/lib/i18n/feedback";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const forgotSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export function ForgotPasswordForm() {
  const { lang } = usePreferences();
  const isBn = lang === "bn";
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsed = forgotSchema.safeParse({ email });
    if (!parsed.success) {
      setError(
        translateFeedback(
          parsed.error.issues[0]?.message ?? "Enter a valid email address",
          lang
        )
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        parsed.data.email,
        { redirectTo }
      );

      if (resetError) {
        setError(translateFeedback(resetError.message, lang));
        return;
      }

      setSent(true);
    } catch {
      setError(
        isBn
          ? "পাসওয়ার্ড রিসেট অনুরোধ ব্যর্থ হয়েছে। আবার চেষ্টা করুন।"
          : "Failed to request password reset. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[18px]">
          {isBn ? "পাসওয়ার্ড রিসেট করুন" : "Reset your password"}
        </CardTitle>
        <CardDescription>
          {isBn
            ? "আপনার অ্যাকাউন্টের ইমেইল লিখুন, আমরা রিকভারি লিংক পাঠিয়ে দেব।"
            : "Enter your account email and we will send a password recovery link."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {sent ? (
          <div className="space-y-4">
            <Alert
              tone="success"
              title={isBn ? "আপনার ইমেইল চেক করুন" : "Check your email"}
            >
              {isBn ? (
                <>
                  <strong>{email}</strong> ঠিকানায় একটি পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।
                </>
              ) : (
                <>
                  If an account exists for <strong>{email}</strong>, a password
                  reset link has been sent.
                </>
              )}
            </Alert>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error ? <Alert tone="error">{error}</Alert> : null}

            <FieldWrapper
              id="reset-email"
              label={isBn ? "ইমেইল ঠিকানা" : "Email address"}
              required
            >
              <Input
                id="reset-email"
                type="email"
                autoComplete="email"
                placeholder="member@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </FieldWrapper>

            <Button type="submit" pill size="lg" className="w-full" isLoading={isSubmitting}>
              {isBn ? "রিসেট লিংক পাঠান" : "Send recovery link"}
            </Button>
          </form>
        )}

        {/* Username-only account Super Admin notice */}
        <div className="flex items-start gap-3 rounded-2xl border border-[#2E2A85]/15 bg-[#F1F0FB] p-3.5 text-xs leading-relaxed text-slate-700 dark:border-[#4F46E5]/30 dark:bg-[#4F46E5]/10 dark:text-slate-300">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#2E2A85] dark:text-[#A5B4FC]" />
          <div>
            <p className="font-bold text-[#2E2A85] dark:text-[#C7D2FE]">
              {isBn ? "শুধু ইউজারনেম দিয়ে লগইন করেন?" : "Using a username-only account?"}
            </p>
            <p className="mt-0.5">
              {isBn
                ? "আপনার অ্যাকাউন্টে ইমেইল যুক্ত না থাকলে পাসওয়ার্ড রিসেট করতে সরাসরি সুপার অ্যাডমিনের সাথে যোগাযোগ করুন।"
                : "If your account has no email address attached, contact the Super Admin directly to reset your password."}
            </p>
          </div>
        </div>

        <Link
          href="/login"
          className="inline-flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-semibold text-[#2E2A85] hover:underline dark:text-[#A5B4FC]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{isBn ? "লগইন পেজে ফিরে যান" : "Return to sign in"}</span>
        </Link>
      </CardContent>
    </Card>
  );
}
