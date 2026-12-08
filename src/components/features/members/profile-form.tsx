"use client";

import * as React from "react";
import { LogOut } from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { updateProfileAction } from "@/actions/members";
import {
  LanguageToggle,
  ThemeToggleButton,
  usePreferences,
} from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldWrapper, Input, PasswordInput } from "@/components/ui/input";
import { translateFeedback } from "@/lib/i18n/feedback";
import { translateMemberStatus, translateRoleLabel } from "@/lib/i18n/labels";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { MemberRole, MemberStatus } from "@/types/domain";

export function ProfileForm({
  email,
  username,
  initialFullName,
  initialPhone,
  initialAddress = null,
  role,
  status,
}: {
  email: string;
  username: string | null;
  initialFullName: string;
  initialPhone: string | null;
  initialAddress?: string | null;
  role: MemberRole;
  status: MemberStatus;
}) {
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const [fullName, setFullName] = React.useState(initialFullName);
  const [phone, setPhone] = React.useState(initialPhone ?? "");
  const [address, setAddress] = React.useState(initialAddress ?? "");
  const [profileMsg, setProfileMsg] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [savingProfile, setSavingProfile] = React.useState(false);

  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [pwMsg, setPwMsg] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [savingPw, setSavingPw] = React.useState(false);

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await updateProfileAction({ fullName, phone, address });
      setProfileMsg({
        tone: res.ok ? "success" : "error",
        text: translateFeedback(res.message, lang),
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword.length < 6) {
      setPwMsg({
        tone: "error",
        text: translateFeedback("Password must be at least 6 characters.", lang),
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({
        tone: "error",
        text: translateFeedback("Passwords do not match.", lang),
      });
      return;
    }

    setSavingPw(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setPwMsg({ tone: "error", text: translateFeedback(error.message, lang) });
      } else {
        setPwMsg({
          tone: "success",
          text: translateFeedback("Password updated successfully.", lang),
        });
        setNewPassword("");
        setConfirmPassword("");
      }
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>
            {isBn ? "ব্যক্তিগত তথ্য" : "Personal Information"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "আপনার নাম, ফোন নম্বর এবং ঠিকানা আপডেট করুন।"
              : "Update your display name, contact phone number, and address."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            {profileMsg ? (
              <Alert tone={profileMsg.tone}>{profileMsg.text}</Alert>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800/70">
              <span className="text-slate-600 dark:text-slate-400">
                {isBn ? "রোল:" : "Role:"}
              </span>
              <Badge
                tone={
                  role === "SUPER_ADMIN"
                    ? "success"
                    : role === "ADMIN"
                    ? "info"
                    : "neutral"
                }
              >
                {translateRoleLabel(role, lang)}
              </Badge>
              <span className="ml-2 text-slate-600 dark:text-slate-400">
                {isBn ? "অবস্থা:" : "Status:"}
              </span>
              <Badge tone={status === "ACTIVE" ? "success" : "warning"}>
                {translateMemberStatus(status, lang)}
              </Badge>
            </div>

            {username ? (
              <FieldWrapper
                id="profile-username"
                label={isBn ? "ইউজারনেম" : "Username"}
              >
                <Input id="profile-username" value={`@${username}`} disabled />
              </FieldWrapper>
            ) : null}

            <FieldWrapper
              id="profile-email"
              label={isBn ? "ইমেইল ঠিকানা" : "Email address"}
            >
              <Input
                id="profile-email"
                type="email"
                value={
                  email.endsWith("@member.barakat.local")
                    ? isBn
                      ? "সেট করা নেই (ইউজারনেম লগইন)"
                      : "Not set (username login)"
                    : email
                }
                disabled
              />
            </FieldWrapper>

            <FieldWrapper
              id="profile-name"
              label={isBn ? "পূর্ণ নাম" : "Full name"}
              required
            >
              <Input
                id="profile-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </FieldWrapper>

            <FieldWrapper
              id="profile-phone"
              label={isBn ? "ফোন নম্বর" : "Phone number"}
            >
              <Input
                id="profile-phone"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 1XXX-XXXXXX"
              />
            </FieldWrapper>

            <FieldWrapper
              id="profile-address"
              label={isBn ? "ঠিকানা" : "Address"}
            >
              <Input
                id="profile-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={
                  isBn ? "যেমন: সাবালিয়া, টাঙ্গাইল সদর" : "e.g. Sabalia, Tangail Sadar"
                }
              />
            </FieldWrapper>

            <Button type="submit" pill className="w-full sm:w-auto" isLoading={savingProfile}>
              {isBn ? "পরিবর্তন সেভ করুন" : "Save changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {isBn ? "নিরাপত্তা ও পাসওয়ার্ড" : "Security & Password"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "আপনার অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তন করুন (কমপক্ষে ৬ অক্ষর)।"
              : "Change your account password (at least 6 characters)."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {pwMsg ? <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert> : null}

            <FieldWrapper
              id="profile-new-pw"
              label={isBn ? "নতুন পাসওয়ার্ড" : "New password"}
              required
            >
              <PasswordInput
                id="profile-new-pw"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </FieldWrapper>

            <FieldWrapper
              id="profile-confirm-pw"
              label={isBn ? "নতুন পাসওয়ার্ড নিশ্চিত করুন" : "Confirm new password"}
              required
            >
              <PasswordInput
                id="profile-confirm-pw"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </FieldWrapper>

            <Button
              type="submit"
              variant="soft"
              pill
              className="w-full sm:w-auto"
              isLoading={savingPw}
            >
              {isBn ? "পাসওয়ার্ড আপডেট করুন" : "Update password"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>
            {isBn ? "অ্যাপ সেটিংস ও অ্যাকাউন্ট" : "App Preferences & Account"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "ভাষা, থিম (লাইট/ডার্ক মোড) এবং লগআউট পরিচালনা করুন।"
              : "Manage app language, light/dark theme, and sign out."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <LanguageToggle />
            <ThemeToggleButton />
          </div>
          <form action={signOutAction}>
            <Button
              type="submit"
              variant="danger"
              pill
              className="w-full sm:w-auto"
            >
              <LogOut className="h-4 w-4" />
              <span>{isBn ? "লগআউট" : "Sign out"}</span>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
