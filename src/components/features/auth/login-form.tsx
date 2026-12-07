"use client";

import * as React from "react";
import Link from "next/link";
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

      const safeTarget =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "/";
      window.location.assign(safeTarget);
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
        <CardTitle>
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
              placeholder={
                isBn
                  ? "ইউজারনেম অথবা member@example.com"
                  : "username or member@example.com"
              }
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
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              {isBn ? "পাসওয়ার্ড ভুলে গেছেন?" : "Forgot password?"}
            </Link>
          </div>

          <Button type="submit" className="w-full min-h-11" isLoading={isSubmitting}>
            {isBn ? "লগইন করুন" : "Sign in"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
