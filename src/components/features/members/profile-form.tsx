"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  AtSign,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Phone,
  Sun,
} from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { updateProfileAction } from "@/actions/members";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge, statusToBadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldWrapper, Input, PasswordInput } from "@/components/ui/input";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { translateFeedback } from "@/lib/i18n/feedback";
import { translateMemberStatus } from "@/lib/i18n/labels";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  formatCommitteeRoleLabel,
  isAdminRole,
  type CommitteeRole,
  type MemberRole,
  type MemberStatus,
} from "@/types/domain";

export function ProfileForm({
  email,
  username,
  initialFullName,
  initialPhone,
  initialAddress = null,
  role,
  committeeRole = "MEMBER",
  status,
}: {
  email: string;
  username: string | null;
  initialFullName: string;
  initialPhone: string | null;
  initialAddress?: string | null;
  role: MemberRole;
  committeeRole?: CommitteeRole;
  status: MemberStatus;
}) {
  const { lang, setLang, theme, toggleTheme } = usePreferences();
  const isBn = lang === "bn";
  const isDark = theme === "dark";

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

  const isDirty =
    fullName.trim() !== initialFullName.trim() ||
    phone.trim() !== (initialPhone ?? "").trim() ||
    address.trim() !== (initialAddress ?? "").trim();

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
        text: translateFeedback(
          "Password must be at least 6 characters.",
          lang
        ),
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
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setPwMsg({
          tone: "error",
          text: translateFeedback(error.message, lang),
        });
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

  const displayEmail = email.endsWith("@member.barakat.local")
    ? isBn
      ? "সেট করা নেই (ইউজারনেম লগইন)"
      : "Not set (username login)"
    : email;

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      {/* Personal Information Card */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>
            {isBn ? "ব্যক্তিগত তথ্য" : "Personal information"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "আপনার নাম, ফোন নম্বর এবং ঠিকানা আপডেট করুন।"
              : "Update your name, phone and address."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            {profileMsg ? (
              <Alert tone={profileMsg.tone}>{profileMsg.text}</Alert>
            ) : null}

            {/* Prototype Avatar Banner */}
            <div className="flex items-center gap-3 rounded-2xl bg-[#F1F0FB] p-3 dark:bg-[#4F46E5]/10">
              <MemberAvatar
                name={fullName || initialFullName}
                seed={email}
                solidBrand
                sizeClass="h-14 w-14 text-[18px]"
              />
              <div className="min-w-0">
                <p className="truncate text-[16px] font-bold text-slate-900 dark:text-white">
                  {fullName || initialFullName}
                </p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Badge tone="brand">
                    {isBn ? "পদবী" : "Position"}:{" "}
                    {formatCommitteeRoleLabel(committeeRole, lang)}
                  </Badge>
                  <Badge tone={statusToBadgeTone(status)}>
                    {isBn ? "অবস্থা" : "Status"}:{" "}
                    {translateMemberStatus(status, lang)}
                  </Badge>
                </div>
              </div>
            </div>

            {username ? (
              <FieldWrapper
                id="profile-username"
                label={isBn ? "ইউজারনেম" : "Username"}
              >
                <div className="relative">
                  <AtSign className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="profile-username"
                    value={username}
                    readOnly
                    className="pl-9"
                  />
                </div>
              </FieldWrapper>
            ) : null}

            <FieldWrapper
              id="profile-email"
              label={isBn ? "ইমেইল ঠিকানা" : "Email address"}
            >
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="profile-email"
                  type="text"
                  value={displayEmail}
                  readOnly
                  className="pl-9"
                />
              </div>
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
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="profile-phone"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/[^\d+-\s]/g, "").slice(0, 16))
                  }
                  placeholder="01XXXXXXXXX"
                  className="pl-9"
                />
              </div>
            </FieldWrapper>

            <FieldWrapper
              id="profile-address"
              label={isBn ? "ঠিকানা" : "Address"}
            >
              <div className="relative">
                <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="profile-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={
                    isBn
                      ? "আপনার ঠিকানা লিখুন"
                      : "Your address"
                  }
                  className="pl-9"
                />
              </div>
            </FieldWrapper>

            <Button
              type="submit"
              pill
              size="lg"
              disabled={!isDirty}
              className="w-full"
              isLoading={savingProfile}
            >
              {isBn ? "পরিবর্তন সেভ করুন" : "Save changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Right Column: Security & App Settings */}
      <div className="space-y-4">
        {/* Security & Password Card */}
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>
              {isBn ? "নিরাপত্তা ও পাসওয়ার্ড" : "Security & password"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "আপনার অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তন করুন (কমপক্ষে ৬ অক্ষর)।"
                : "Change your password (at least 6 characters)."}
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
                label={
                  isBn ? "নতুন পাসওয়ার্ড নিশ্চিত করুন" : "Confirm new password"
                }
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
                className="w-full"
                isLoading={savingPw}
              >
                {isBn ? "পাসওয়ার্ড আপডেট করুন" : "Update password"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* App Settings & Account Card */}
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>
              {isBn ? "অ্যাপ সেটিংস ও অ্যাকাউন্ট" : "App settings & account"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "ভাষা, থিম (লাইট/ডার্ক মোড) এবং লগআউট পরিচালনা করুন।"
                : "Language, theme (light/dark) and logout."}
            </CardDescription>
          </CardHeader>
          <div className="divide-y divide-slate-100 dark:divide-[#1F2937]">
            {/* Language Row */}
            <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
              <span className="text-[14px] font-semibold text-slate-900 dark:text-white">
                {isBn ? "ভাষা" : "Language"}
              </span>
              <SegmentedControl
                value={lang}
                onChange={setLang}
                options={[
                  { value: "bn", label: "বাংলা" },
                  { value: "en", label: "EN" },
                ]}
              />
            </div>

            {/* Dark Mode iOS-style Switch Row */}
            <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
              <span className="flex items-center gap-2 text-[14px] font-semibold text-slate-900 dark:text-white">
                {isDark ? (
                  <Moon className="h-[17px] w-[17px] text-[#A5B4FC]" />
                ) : (
                  <Sun className="h-[17px] w-[17px] text-amber-500" />
                )}
                <span>{isBn ? "ডার্ক মোড" : "Dark mode"}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isDark}
                onClick={toggleTheme}
                className={`relative h-7 w-12 rounded-full transition-colors ${
                  isDark ? "bg-[#4F46E5]" : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    isDark ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>

            {/* Portal Switcher Row for ADMIN & SUPER_ADMIN */}
            {isAdminRole(role) ? (
              <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
                <span className="text-[14px] font-semibold text-slate-900 dark:text-white">
                  {isBn ? "পোর্টাল পরিবর্তন" : "Switch Portal"}
                </span>
                <Link
                  href="/admin"
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#EEEDFB] px-3.5 text-xs font-bold text-[#2E2A85] ring-1 ring-[#2E2A85]/10 transition hover:bg-[#E3E1F8] dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE]"
                >
                  <span>
                    {isBn ? "অ্যাডমিন পোর্টাল" : "Admin Portal"}
                  </span>
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : null}

            {/* Logout Button */}
            <div className="p-4 sm:p-5">
              <form action={signOutAction}>
                <Button
                  type="submit"
                  variant="danger"
                  pill
                  size="lg"
                  className="w-full"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{isBn ? "লগআউট" : "Log out"}</span>
                </Button>
              </form>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
