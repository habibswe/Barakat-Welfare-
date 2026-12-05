"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const signInSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your username or email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function signInWithIdentifierAction(input: {
  identifier: string;
  password: string;
}): Promise<{ ok: boolean; message?: string }> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check your login details",
    };
  }

  const rawIdentifier = parsed.data.identifier;
  let resolvedEmail = rawIdentifier.toLowerCase();

  if (!rawIdentifier.includes("@")) {
    try {
      const adminClient = createSupabaseAdminClient();
      const { data: profile } = await adminClient
        .from("profiles")
        .select("email")
        .ilike("username", rawIdentifier)
        .maybeSingle();

      if (!profile?.email) {
        return { ok: false, message: "Invalid login credentials" };
      }
      resolvedEmail = profile.email;
    } catch {
      return { ok: false, message: "Unable to verify login credentials right now." };
    }
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: resolvedEmail,
    password: parsed.data.password,
  });

  if (error) {
    return {
      ok: false,
      message:
        error.message === "Email not confirmed"
          ? "Please confirm your email link before signing in."
          : "Invalid login credentials",
    };
  }

  return { ok: true };
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
