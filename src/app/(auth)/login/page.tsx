import type { Metadata } from "next";
import { LoginForm } from "@/components/features/auth/login-form";

export const metadata: Metadata = {
  title: "Sign In",
};

const ERROR_MESSAGES: Record<string, string> = {
  membership_required:
    "Your account does not have an active membership in Barakat Welfare Society.",
  account_inactive:
    "Your membership is currently inactive. Please contact an administrator.",
  auth_callback_failed:
    "The authentication link is invalid or has expired. Please request a new one.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const initialError = params.error ? ERROR_MESSAGES[params.error] : undefined;

  return <LoginForm initialError={initialError} nextPath={params.next} />;
}
