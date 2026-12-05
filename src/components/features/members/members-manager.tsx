"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Mail, RefreshCw, Shield, UserPlus } from "lucide-react";
import {
  createDirectMemberAction,
  inviteMemberAction,
  resendInviteAction,
  resetMemberPasswordAction,
  updateMemberRoleAction,
  updateMemberStatusAction,
} from "@/actions/members";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldWrapper, Input, PasswordInput, Select } from "@/components/ui/input";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate } from "@/lib/finance/dates";
import {
  formatMemberRoleLabel,
  type MemberRole,
  type MemberStatus,
} from "@/types/domain";

export interface MemberListItem {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  username: string | null;
  phone: string | null;
  role: MemberRole;
  status: MemberStatus;
  joinedMonth: string;
  invitedAt: string;
}

function roleBadgeTone(role: MemberRole): "success" | "info" | "neutral" {
  if (role === "SUPER_ADMIN") return "success";
  if (role === "ADMIN") return "info";
  return "neutral";
}

function statusBadgeTone(
  status: MemberStatus
): "success" | "warning" | "danger" {
  if (status === "ACTIVE") return "success";
  if (status === "INVITED") return "warning";
  return "danger";
}

function formatDisplayEmail(email: string): string {
  return email.endsWith("@member.barakat.local") ? "No email (username login)" : email;
}

export function MembersManager({
  members,
  currentUserId,
  isSuperAdmin,
  defaultJoinedMonth,
}: {
  members: MemberListItem[];
  currentUserId: string;
  isSuperAdmin: boolean;
  defaultJoinedMonth: string;
}) {
  const router = useRouter();
  const [onboardingTab, setOnboardingTab] = React.useState<"direct" | "invite">(
    "direct"
  );

  // Direct creation state
  const [directFullName, setDirectFullName] = React.useState("");
  const [directUsername, setDirectUsername] = React.useState("");
  const [directPassword, setDirectPassword] = React.useState("");
  const [directEmail, setDirectEmail] = React.useState("");
  const [directPhone, setDirectPhone] = React.useState("");
  const [directRole, setDirectRole] = React.useState<"MEMBER" | "ADMIN">("MEMBER");
  const [directJoinedMonth, setDirectJoinedMonth] =
    React.useState(defaultJoinedMonth);
  const [directAlert, setDirectAlert] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [creatingDirect, setCreatingDirect] = React.useState(false);

  // Email invite state
  const [email, setEmail] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [role, setRole] = React.useState<"MEMBER" | "ADMIN">("MEMBER");
  const [joinedMonth, setJoinedMonth] = React.useState(defaultJoinedMonth);
  const [inviteAlert, setInviteAlert] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [inviting, setInviting] = React.useState(false);

  // Directory action state
  const [actionAlert, setActionAlert] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [pendingToggle, setPendingToggle] = React.useState<{
    member: MemberListItem;
    nextStatus: "ACTIVE" | "INACTIVE";
  } | null>(null);
  const [pendingRoleChange, setPendingRoleChange] = React.useState<{
    member: MemberListItem;
    nextRole: "ADMIN" | "MEMBER";
  } | null>(null);
  const [resetTarget, setResetTarget] = React.useState<MemberListItem | null>(
    null
  );
  const [resetPasswordValue, setResetPasswordValue] = React.useState("");
  const [resendingId, setResendingId] = React.useState<string | null>(null);
  const [processingAction, setProcessingAction] = React.useState(false);

  async function handleCreateDirect(e: React.FormEvent) {
    e.preventDefault();
    setDirectAlert(null);
    setCreatingDirect(true);
    try {
      const res = await createDirectMemberAction({
        username: directUsername,
        password: directPassword,
        email: directEmail,
        fullName: directFullName,
        phone: directPhone,
        role: directRole,
        joinedMonth: directJoinedMonth,
      });
      setDirectAlert({
        tone: res.ok ? "success" : "error",
        text: res.message,
      });
      if (res.ok) {
        setDirectFullName("");
        setDirectUsername("");
        setDirectPassword("");
        setDirectEmail("");
        setDirectPhone("");
        setDirectRole("MEMBER");
        router.refresh();
      }
    } finally {
      setCreatingDirect(false);
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviteAlert(null);
    setInviting(true);
    try {
      const res = await inviteMemberAction({
        email,
        fullName,
        phone,
        role,
        joinedMonth,
      });
      setInviteAlert({
        tone: res.ok ? "success" : "error",
        text: res.message,
      });
      if (res.ok) {
        setEmail("");
        setFullName("");
        setPhone("");
        setRole("MEMBER");
        router.refresh();
      }
    } finally {
      setInviting(false);
    }
  }

  async function confirmStatusChange() {
    if (!pendingToggle) return;
    setActionAlert(null);
    setProcessingAction(true);
    try {
      const res = await updateMemberStatusAction({
        memberId: pendingToggle.member.id,
        newStatus: pendingToggle.nextStatus,
      });
      setActionAlert({
        tone: res.ok ? "success" : "error",
        text: res.message,
      });
      if (res.ok) {
        setPendingToggle(null);
        router.refresh();
      }
    } finally {
      setProcessingAction(false);
    }
  }

  async function confirmRoleChange() {
    if (!pendingRoleChange) return;
    setActionAlert(null);
    setProcessingAction(true);
    try {
      const res = await updateMemberRoleAction({
        memberId: pendingRoleChange.member.id,
        newRole: pendingRoleChange.nextRole,
      });
      setActionAlert({
        tone: res.ok ? "success" : "error",
        text: res.message,
      });
      if (res.ok) {
        setPendingRoleChange(null);
        router.refresh();
      }
    } finally {
      setProcessingAction(false);
    }
  }

  async function handleResendInvite(memberId: string) {
    setActionAlert(null);
    setResendingId(memberId);
    try {
      const res = await resendInviteAction(memberId);
      setActionAlert({
        tone: res.ok ? "success" : "error",
        text: res.message,
      });
    } finally {
      setResendingId(null);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setActionAlert(null);
    setProcessingAction(true);
    try {
      const res = await resetMemberPasswordAction({
        memberId: resetTarget.id,
        newPassword: resetPasswordValue,
      });
      setActionAlert({
        tone: res.ok ? "success" : "error",
        text: res.message,
      });
      if (res.ok) {
        setResetTarget(null);
        setResetPasswordValue("");
      }
    } finally {
      setProcessingAction(false);
    }
  }

  function renderMemberActions(m: MemberListItem) {
    if (!isSuperAdmin || m.role === "SUPER_ADMIN") {
      return null;
    }
    const isSelf = m.userId === currentUserId;
    const nextRole = m.role === "ADMIN" ? "MEMBER" : "ADMIN";

    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        {m.status === "INVITED" && !m.email.endsWith("@member.barakat.local") ? (
          <Button
            size="sm"
            variant="ghost"
            isLoading={resendingId === m.id}
            onClick={() => handleResendInvite(m.id)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Resend
          </Button>
        ) : null}

        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setActionAlert(null);
            setResetPasswordValue("");
            setResetTarget(m);
          }}
        >
          <KeyRound className="h-3.5 w-3.5" />
          Password
        </Button>

        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setActionAlert(null);
            setPendingRoleChange({ member: m, nextRole });
          }}
        >
          <Shield className="h-3.5 w-3.5" />
          {m.role === "ADMIN" ? "Make Member" : "Make Admin"}
        </Button>

        {m.status === "ACTIVE" ? (
          <Button
            size="sm"
            variant="secondary"
            disabled={isSelf}
            onClick={() => {
              setActionAlert(null);
              setPendingToggle({ member: m, nextStatus: "INACTIVE" });
            }}
          >
            Deactivate
          </Button>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setActionAlert(null);
              setPendingToggle({ member: m, nextStatus: "ACTIVE" });
            }}
          >
            Activate
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {isSuperAdmin ? (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-emerald-700" />
                Add Society Member or Administrator
              </CardTitle>
              <CardDescription>
                Create an active account immediately with username &amp; password,
                or send an email invitation link.
              </CardDescription>
            </div>
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setOnboardingTab("direct")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  onboardingTab === "direct"
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Username &amp; Password
              </button>
              <button
                type="button"
                onClick={() => setOnboardingTab("invite")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  onboardingTab === "invite"
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Email Invite
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {onboardingTab === "direct" ? (
              <form onSubmit={handleCreateDirect} className="space-y-4">
                {directAlert ? (
                  <Alert tone={directAlert.tone}>{directAlert.text}</Alert>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <FieldWrapper id="direct-name" label="Full name" required>
                    <Input
                      id="direct-name"
                      placeholder="Member full name"
                      value={directFullName}
                      onChange={(e) => setDirectFullName(e.target.value)}
                      required
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    id="direct-username"
                    label="Username"
                    hint="3-32 chars (letters, numbers, ., _, -)"
                    required
                  >
                    <Input
                      id="direct-username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      placeholder="e.g. karim_rahman"
                      value={directUsername}
                      onChange={(e) => setDirectUsername(e.target.value)}
                      required
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    id="direct-password"
                    label="Initial Password"
                    hint="Minimum 6 characters"
                    required
                  >
                    <PasswordInput
                      id="direct-password"
                      placeholder="••••••"
                      value={directPassword}
                      onChange={(e) => setDirectPassword(e.target.value)}
                      required
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    id="direct-email"
                    label="Email (optional)"
                    hint="Optional — needed only for self password-reset emails"
                  >
                    <Input
                      id="direct-email"
                      type="email"
                      placeholder="member@example.com"
                      value={directEmail}
                      onChange={(e) => setDirectEmail(e.target.value)}
                    />
                  </FieldWrapper>

                  <FieldWrapper id="direct-phone" label="Phone">
                    <Input
                      id="direct-phone"
                      placeholder="+880 1XXX-XXXXXX"
                      value={directPhone}
                      onChange={(e) => setDirectPhone(e.target.value)}
                    />
                  </FieldWrapper>

                  <div className="grid grid-cols-2 gap-3">
                    <FieldWrapper id="direct-role" label="Role" required>
                      <Select
                        id="direct-role"
                        value={directRole}
                        onChange={(e) =>
                          setDirectRole(e.target.value as "MEMBER" | "ADMIN")
                        }
                      >
                        <option value="MEMBER">Member</option>
                        <option value="ADMIN">Administration</option>
                      </Select>
                    </FieldWrapper>

                    <FieldWrapper
                      id="direct-start-month"
                      label="Start Month"
                      required
                    >
                      <Input
                        id="direct-start-month"
                        type="month"
                        value={directJoinedMonth.slice(0, 7)}
                        onChange={(e) =>
                          setDirectJoinedMonth(`${e.target.value}-01`)
                        }
                        required
                      />
                    </FieldWrapper>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" isLoading={creatingDirect}>
                    Create Active Account
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleInvite} className="space-y-4">
                {inviteAlert ? (
                  <Alert tone={inviteAlert.tone}>{inviteAlert.text}</Alert>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <FieldWrapper id="invite-name" label="Full name" required>
                    <Input
                      id="invite-name"
                      placeholder="Member full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </FieldWrapper>

                  <FieldWrapper id="invite-email" label="Email" required>
                    <Input
                      id="invite-email"
                      type="email"
                      placeholder="member@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </FieldWrapper>

                  <FieldWrapper id="invite-phone" label="Phone">
                    <Input
                      id="invite-phone"
                      placeholder="+880 1XXX-XXXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </FieldWrapper>

                  <FieldWrapper id="invite-role" label="Role" required>
                    <Select
                      id="invite-role"
                      value={role}
                      onChange={(e) =>
                        setRole(e.target.value as "MEMBER" | "ADMIN")
                      }
                    >
                      <option value="MEMBER">Member</option>
                      <option value="ADMIN">Administration</option>
                    </Select>
                  </FieldWrapper>

                  <FieldWrapper
                    id="invite-start-month"
                    label="Contribution Start Month"
                    required
                  >
                    <Input
                      id="invite-start-month"
                      type="month"
                      value={joinedMonth.slice(0, 7)}
                      onChange={(e) => setJoinedMonth(`${e.target.value}-01`)}
                      required
                    />
                  </FieldWrapper>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" isLoading={inviting}>
                    <Mail className="h-4 w-4" />
                    Send Invitation
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      ) : (
        <Alert tone="info">
          Viewing in Administration read-only mode. Only the Super Admin can
          create accounts, change roles, reset passwords, or activate/deactivate
          members.
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Directory &amp; Membership Status</CardTitle>
          <CardDescription>
            {members.length} registered{" "}
            {members.length === 1 ? "member" : "members"} in Barakat Welfare
            Society.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {actionAlert ? (
            <div className="p-4">
              <Alert tone={actionAlert.tone}>{actionAlert.text}</Alert>
            </div>
          ) : null}

          {/* Mobile Card Layout */}
          <div className="divide-y divide-slate-200 sm:hidden">
            {members.map((m) => (
              <div key={m.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">
                      {m.fullName}
                      {m.userId === currentUserId ? (
                        <span className="ml-1.5 text-xs text-slate-400">
                          (You)
                        </span>
                      ) : null}
                    </p>
                    {m.username ? (
                      <p className="text-xs font-medium text-emerald-700">
                        @{m.username}
                      </p>
                    ) : null}
                    <p className="truncate text-xs text-slate-500">
                      {formatDisplayEmail(m.email)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={roleBadgeTone(m.role)}>
                      {formatMemberRoleLabel(m.role)}
                    </Badge>
                    <Badge tone={statusBadgeTone(m.status)}>{m.status}</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div>
                    <span className="text-slate-400">Phone:</span>{" "}
                    {m.phone || "—"}
                  </div>
                  <div>
                    <span className="text-slate-400">Start:</span>{" "}
                    {formatDhakaDate(m.joinedMonth)}
                  </div>
                </div>

                {renderMemberActions(m) ? (
                  <div className="pt-1">{renderMemberActions(m)}</div>
                ) : null}
              </div>
            ))}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden sm:block">
            <TableContainer>
              <thead>
                <tr>
                  <Th>Member</Th>
                  <Th>Phone</Th>
                  <Th>Role</Th>
                  <Th>Status</Th>
                  <Th>Start Month</Th>
                  <Th>Joined / Invited</Th>
                  {isSuperAdmin ? <Th className="text-right">Actions</Th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {members.map((m) => (
                  <tr key={m.id}>
                    <Td>
                      <div className="font-medium text-slate-900">
                        {m.fullName}
                        {m.userId === currentUserId ? (
                          <span className="ml-1.5 text-xs text-slate-400">
                            (You)
                          </span>
                        ) : null}
                      </div>
                      {m.username ? (
                        <div className="text-xs font-medium text-emerald-700">
                          @{m.username}
                        </div>
                      ) : null}
                      <div className="text-xs text-slate-500">
                        {formatDisplayEmail(m.email)}
                      </div>
                    </Td>
                    <Td>{m.phone || "—"}</Td>
                    <Td>
                      <Badge tone={roleBadgeTone(m.role)}>
                        {formatMemberRoleLabel(m.role)}
                      </Badge>
                    </Td>
                    <Td>
                      <Badge tone={statusBadgeTone(m.status)}>{m.status}</Badge>
                    </Td>
                    <Td>{formatDhakaDate(m.joinedMonth)}</Td>
                    <Td>{formatDhakaDate(m.invitedAt)}</Td>
                    {isSuperAdmin ? (
                      <Td className="text-right">
                        {m.role === "SUPER_ADMIN" ? (
                          <span className="text-xs text-slate-400">
                            Protected
                          </span>
                        ) : (
                          renderMemberActions(m)
                        )}
                      </Td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </TableContainer>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(pendingToggle)}
        title={
          pendingToggle?.nextStatus === "INACTIVE"
            ? "Deactivate Member"
            : "Activate Member"
        }
        description={
          pendingToggle?.nextStatus === "INACTIVE"
            ? `Deactivating ${pendingToggle?.member.fullName} will prevent them from signing in or submitting deposits, while preserving all historical financial records.`
            : `Activating ${pendingToggle?.member.fullName} will grant active society access and include them in future monthly contributions.`
        }
        confirmLabel={
          pendingToggle?.nextStatus === "INACTIVE" ? "Deactivate" : "Activate"
        }
        variant={
          pendingToggle?.nextStatus === "INACTIVE" ? "danger" : "primary"
        }
        isSubmitting={processingAction}
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingToggle(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingRoleChange)}
        title={
          pendingRoleChange?.nextRole === "ADMIN"
            ? "Promote to Administration"
            : "Change Role to Member"
        }
        description={
          pendingRoleChange?.nextRole === "ADMIN"
            ? `${pendingRoleChange?.member.fullName} will be able to verify deposits, post/reverse expenses, record reconciliations, and view all reports & audit logs (without delete or user-creation permissions).`
            : `${pendingRoleChange?.member.fullName} will move to standard Member permissions.`
        }
        confirmLabel={
          pendingRoleChange?.nextRole === "ADMIN"
            ? "Promote to Administration"
            : "Set as Member"
        }
        isSubmitting={processingAction}
        onConfirm={confirmRoleChange}
        onCancel={() => setPendingRoleChange(null)}
      />

      {resetTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">
              Reset Password — {resetTarget.fullName}
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Set a new password (minimum 6 characters). This action is recorded
              in the audit log.
            </p>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <FieldWrapper
                id="admin-reset-pw"
                label="New Password"
                required
              >
                <PasswordInput
                  id="admin-reset-pw"
                  placeholder="••••••"
                  value={resetPasswordValue}
                  onChange={(e) => setResetPasswordValue(e.target.value)}
                  required
                />
              </FieldWrapper>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={processingAction}
                  onClick={() => {
                    setResetTarget(null);
                    setResetPasswordValue("");
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" isLoading={processingAction}>
                  Update Password
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
