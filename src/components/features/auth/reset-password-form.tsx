"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldWrapper, PasswordInput } from "@/components/ui/input";
import { translateFeedback } from "@/lib/i18n/feedback";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const resetSchema = z
  .object({
    password: z
      .string()
      .min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export function ResetPasswordForm() {
  const router = useRouter();
  const { lang } = usePreferences();
  const isBn = lang === "bn";
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsed = resetSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setError(
        translateFeedback(
          parsed.error.issues[0]?.message ?? "Check password fields",
          lang
        )
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });

      if (updateError) {
        setError(translateFeedback(updateError.message, lang));
        return;
      }

      await supabase.rpc("activate_my_membership");
      setSuccess(true);
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 1000);
    } catch {
      setError(
        isBn
          ? "পাসওয়ার্ড আপডেট করা যায়নি। আপনার রিকভারি লিংকটি সঠিক কিনা দেখুন।"
          : "Unable to update password. Ensure your recovery link is valid."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isBn ? "নতুন পাসওয়ার্ড সেট করুন" : "Set your password"}
        </CardTitle>
        <CardDescription>
          {isBn
            ? "কমপক্ষে ৬ অক্ষরের একটি পাসওয়ার্ড দিন।"
            : "Choose a password (at least 6 characters)."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {success ? (
          <Alert
            tone="success"
            title={isBn ? "পাসওয়ার্ড আপডেট হয়েছে" : "Password updated"}
          >
            {isBn
              ? "ড্যাশবোর্ডে নিয়ে যাওয়া হচ্ছে..."
              : "Redirecting to your dashboard..."}
          </Alert>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error ? <Alert tone="error">{error}</Alert> : null}

            <FieldWrapper
              id="new-password"
              label={isBn ? "নতুন পাসওয়ার্ড" : "New password"}
              required
            >
              <PasswordInput
                id="new-password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </FieldWrapper>

            <FieldWrapper
              id="confirm-password"
              label={isBn ? "পাসওয়ার্ড নিশ্চিত করুন" : "Confirm password"}
              required
            >
              <PasswordInput
                id="confirm-password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </FieldWrapper>

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              {isBn ? "পাসওয়ার্ড সেভ করুন" : "Save password"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
