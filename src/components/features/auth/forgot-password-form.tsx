"use client";

import * as React from "react";
import Link from "next/link";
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
        <CardTitle>
          {isBn ? "পাসওয়ার্ড রিসেট করুন" : "Reset your password"}
        </CardTitle>
        <CardDescription>
          {isBn
            ? "আপনার অ্যাকাউন্টের ইমেইল লিখুন, আমরা রিকভারি লিংক পাঠিয়ে দেব।"
            : "Enter your account email and we will send a password recovery link."}
        </CardDescription>
      </CardHeader>
      <CardContent>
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
            <Link
              href="/login"
              className="block text-center text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              {isBn ? "লগইন পেজে ফিরে যান" : "Return to sign in"}
            </Link>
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

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              {isBn ? "রিসেট লিংক পাঠান" : "Send recovery link"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
