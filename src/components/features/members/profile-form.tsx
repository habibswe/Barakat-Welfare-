"use client";

import * as React from "react";
import { updateProfileAction } from "@/actions/members";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldWrapper, Input, PasswordInput } from "@/components/ui/input";
import {
  formatMemberRoleLabel,
  type MemberRole,
  type MemberStatus,
} from "@/types/domain";

export function ProfileForm({
  email,
  username,
  initialFullName,
  initialPhone,
  role,
  status,
}: {
  email: string;
  username: string | null;
  initialFullName: string;
  initialPhone: string | null;
  role: MemberRole;
  status: MemberStatus;
}) {
  const [fullName, setFullName] = React.useState(initialFullName);
  const [phone, setPhone] = React.useState(initialPhone ?? "");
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
      const res = await updateProfileAction({ fullName, phone });
      setProfileMsg({
        tone: res.ok ? "success" : "error",
        text: res.message,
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
        text: "Password must be at least 6 characters.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ tone: "error", text: "Passwords do not match." });
      return;
    }

    setSavingPw(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setPwMsg({ tone: "error", text: error.message });
      } else {
        setPwMsg({ tone: "success", text: "Password updated successfully." });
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
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>
            Update your display name and contact phone number.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            {profileMsg ? (
              <Alert tone={profileMsg.tone}>{profileMsg.text}</Alert>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm">
              <span className="text-slate-600">Role:</span>
              <Badge
                tone={
                  role === "SUPER_ADMIN"
                    ? "success"
                    : role === "ADMIN"
                    ? "info"
                    : "neutral"
                }
              >
                {formatMemberRoleLabel(role)}
              </Badge>
              <span className="ml-2 text-slate-600">Status:</span>
              <Badge tone={status === "ACTIVE" ? "success" : "warning"}>
                {status}
              </Badge>
            </div>

            {username ? (
              <FieldWrapper id="profile-username" label="Username">
                <Input id="profile-username" value={`@${username}`} disabled />
              </FieldWrapper>
            ) : null}

            <FieldWrapper id="profile-email" label="Email address">
              <Input
                id="profile-email"
                type="email"
                value={
                  email.endsWith("@member.barakat.local")
                    ? "Not set (username login)"
                    : email
                }
                disabled
              />
            </FieldWrapper>

            <FieldWrapper id="profile-name" label="Full name" required>
              <Input
                id="profile-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </FieldWrapper>

            <FieldWrapper id="profile-phone" label="Phone number">
              <Input
                id="profile-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 1XXX-XXXXXX"
              />
            </FieldWrapper>

            <Button type="submit" isLoading={savingProfile}>
              Save changes
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Security & Password</CardTitle>
          <CardDescription>
            Change your account password (at least 6 characters).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {pwMsg ? <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert> : null}

            <FieldWrapper id="profile-new-pw" label="New password" required>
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
              label="Confirm new password"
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

            <Button type="submit" variant="secondary" isLoading={savingPw}>
              Update password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
