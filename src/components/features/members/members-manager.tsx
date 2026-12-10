"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  KeyRound,
  Mail,
  Pencil,
  Phone,
  RefreshCw,
  Search,
  Shield,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import {
  createDirectMemberAction,
  inviteMemberAction,
  resendInviteAction,
  resetMemberPasswordAction,
  updateCommitteeRoleAction,
  updateMemberDetailsAction,
  updateMemberRoleAction,
  updateMemberStatusAction,
} from "@/actions/members";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MonthPicker } from "@/components/ui/date-picker";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldWrapper, Input, PasswordInput, Select } from "@/components/ui/input";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { RowActionsMenu, type RowActionItem } from "@/components/ui/row-actions-menu";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate } from "@/lib/finance/dates";
import { formatBdt, formatLocalizedNumber } from "@/lib/finance/money";
import { translateFeedback } from "@/lib/i18n/feedback";
import { translateMemberStatus, translateRoleLabel } from "@/lib/i18n/labels";
import {
  COMMITTEE_ROLE_OPTIONS,
  formatCommitteeRoleLabel,
  type CommitteeRole,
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
  address: string | null;
  role: MemberRole;
  committeeRole: CommitteeRole;
  status: MemberStatus;
  joinedMonth: string;
  invitedAt: string;
  overdueMonthsCount: number;
  principalDepositedPoisha: number;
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
  const { lang } = usePreferences();
  const isBn = lang === "bn";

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
  const [editTarget, setEditTarget] = React.useState<MemberListItem | null>(null);
  const [editFullName, setEditFullName] = React.useState("");
  const [editUsername, setEditUsername] = React.useState("");
  const [editEmail, setEditEmail] = React.useState("");
  const [editPhone, setEditPhone] = React.useState("");
  const [editAddress, setEditAddress] = React.useState("");
  const [resendingId, setResendingId] = React.useState<string | null>(null);
  const [processingAction, setProcessingAction] = React.useState(false);

  // Directory search & filter state
  const [searchQuery, setSearchQuery] = React.useState("");
  const [filterTab, setFilterTab] = React.useState<
    "ALL" | "ACTIVE" | "INACTIVE" | "ADMIN"
  >("ALL");
  const [committeeTarget, setCommitteeTarget] =
    React.useState<MemberListItem | null>(null);
  const [committeeRoleDraft, setCommitteeRoleDraft] =
    React.useState<CommitteeRole>("MEMBER");

  const filteredMembers = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (filterTab === "ACTIVE" && m.status !== "ACTIVE") return false;
      if (filterTab === "INACTIVE" && m.status === "ACTIVE") return false;
      if (
        filterTab === "ADMIN" &&
        m.role !== "ADMIN" &&
        m.role !== "SUPER_ADMIN"
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        m.fullName,
        m.username ?? "",
        m.phone ?? "",
        m.email.endsWith("@member.barakat.local") ? "" : m.email,
        formatCommitteeRoleLabel(m.committeeRole, lang),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [members, searchQuery, filterTab, lang]);

  const activeCount = React.useMemo(
    () => members.filter((m) => m.status === "ACTIVE").length,
    [members]
  );
  const adminCount = React.useMemo(
    () =>
      members.filter((m) => m.role === "ADMIN" || m.role === "SUPER_ADMIN")
        .length,
    [members]
  );

  async function handleDirectCreate(e: React.FormEvent) {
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
        text: translateFeedback(res.message, lang),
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
        text: translateFeedback(res.message, lang),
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
        text: translateFeedback(res.message, lang),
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
        text: translateFeedback(res.message, lang),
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
        text: translateFeedback(res.message, lang),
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
        text: translateFeedback(res.message, lang),
      });
      if (res.ok) {
        setResetTarget(null);
        setResetPasswordValue("");
      }
    } finally {
      setProcessingAction(false);
    }
  }

  async function handleCommitteeRoleChange(
    memberId: string,
    committeeRole: CommitteeRole
  ) {
    setActionAlert(null);
    const res = await updateCommitteeRoleAction({ memberId, committeeRole });
    setActionAlert({
      tone: res.ok ? "success" : "error",
      text: translateFeedback(res.message, lang),
    });
    if (res.ok) {
      router.refresh();
    }
  }

  function openEditModal(m: MemberListItem) {
    setActionAlert(null);
    setEditTarget(m);
    setEditFullName(m.fullName);
    setEditUsername(m.username ?? "");
    setEditEmail(
      m.email.endsWith("@member.barakat.local") ? "" : m.email
    );
    setEditPhone(m.phone ?? "");
    setEditAddress(m.address ?? "");
  }

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setActionAlert(null);
    setProcessingAction(true);
    try {
      const res = await updateMemberDetailsAction({
        memberId: editTarget.id,
        fullName: editFullName,
        username: editUsername,
        email: editEmail,
        phone: editPhone,
        address: editAddress,
      });
      setActionAlert({
        tone: res.ok ? "success" : "error",
        text: translateFeedback(res.message, lang),
      });
      if (res.ok) {
        setEditTarget(null);
        router.refresh();
      }
    } finally {
      setProcessingAction(false);
    }
  }

  function renderMemberActions(m: MemberListItem) {
    if (!isSuperAdmin) {
      return null;
    }

    const items: RowActionItem[] = [
      {
        key: "edit",
        label: isBn ? "তথ্য এডিট করুন" : "Edit Details",
        icon: <Pencil className="h-3.5 w-3.5" />,
        onSelect: () => openEditModal(m),
      },
      {
        key: "committee",
        label: isBn ? "কমিটির পদবী" : "Committee Position",
        icon: <Award className="h-3.5 w-3.5" />,
        onSelect: () => {
          setActionAlert(null);
          setCommitteeRoleDraft(m.committeeRole);
          setCommitteeTarget(m);
        },
      },
    ];

    if (m.role === "SUPER_ADMIN") {
      return <RowActionsMenu label={`Actions for ${m.fullName}`} items={items} />;
    }

    const isSelf = m.userId === currentUserId;
    const nextRole = m.role === "ADMIN" ? "MEMBER" : "ADMIN";

    if (m.status === "INVITED" && !m.email.endsWith("@member.barakat.local")) {
      items.push({
        key: "resend",
        label: isBn ? "আমন্ত্রণ পুনরায় পাঠান" : "Resend Invitation",
        icon: <RefreshCw className="h-3.5 w-3.5" />,
        loading: resendingId === m.id,
        onSelect: () => handleResendInvite(m.id),
      });
    }

    items.push({
      key: "password",
      label: isBn ? "পাসওয়ার্ড রিসেট" : "Reset Password",
      icon: <KeyRound className="h-3.5 w-3.5" />,
      onSelect: () => {
        setActionAlert(null);
        setResetPasswordValue("");
        setResetTarget(m);
      },
    });

    items.push({
      key: "role",
      label:
        m.role === "ADMIN"
          ? isBn
            ? "সাধারণ সদস্য করুন"
            : "Make Member"
          : isBn
          ? "অ্যাডমিন করুন"
          : "Make Admin",
      icon: <Shield className="h-3.5 w-3.5" />,
      onSelect: () => {
        setActionAlert(null);
        setPendingRoleChange({ member: m, nextRole });
      },
    });

    items.push({
      key: "status",
      label:
        m.status === "ACTIVE"
          ? isBn
            ? "নিষ্ক্রিয় করুন"
            : "Deactivate"
          : isBn
          ? "সক্রিয় করুন"
          : "Activate",
      icon:
        m.status === "ACTIVE" ? (
          <UserX className="h-3.5 w-3.5" />
        ) : (
          <UserCheck className="h-3.5 w-3.5" />
        ),
      tone: m.status === "ACTIVE" ? "danger" : "default",
      disabled: m.status === "ACTIVE" ? isSelf : false,
      dividerBefore: true,
      onSelect: () => {
        setActionAlert(null);
        setPendingToggle({
          member: m,
          nextStatus: m.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
        });
      },
    });

    return <RowActionsMenu label={`Actions for ${m.fullName}`} items={items} />;
  }

  return (
    <div className="space-y-6">
      {isSuperAdmin ? (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#2E2A85] dark:text-[#4F46E5]" />
                {isBn
                  ? "নতুন সদস্য বা অ্যাডমিন যোগ করুন"
                  : "Add Society Member or Administrator"}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? "ইউজারনেম ও পাসওয়ার্ড দিয়ে সাথে সাথে সক্রিয় অ্যাকাউন্ট তৈরি করুন অথবা ইমেইল আমন্ত্রণ পাঠান।"
                  : "Create an active account immediately with username & password, or send an email invitation link."}
              </CardDescription>
            </div>
            <div className="flex rounded-full bg-[#F1F0FB] p-1 dark:bg-[#0F131C]">
              <button
                type="button"
                onClick={() => setOnboardingTab("direct")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  onboardingTab === "direct"
                    ? "bg-[#2E2A85] text-white shadow-xs dark:bg-[#4F46E5]"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {isBn ? "ইউজারনেম ও পাসওয়ার্ড" : "Username & Password"}
              </button>
              <button
                type="button"
                onClick={() => setOnboardingTab("invite")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  onboardingTab === "invite"
                    ? "bg-[#2E2A85] text-white shadow-xs dark:bg-[#4F46E5]"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                {isBn ? "ইমেইল আমন্ত্রণ" : "Email Invite"}
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {onboardingTab === "direct" ? (
              <form onSubmit={handleDirectCreate} className="space-y-4">
                {directAlert ? (
                  <Alert tone={directAlert.tone}>{directAlert.text}</Alert>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <FieldWrapper
                    id="direct-name"
                    label={isBn ? "পূর্ণ নাম" : "Full name"}
                    required
                  >
                    <Input
                      id="direct-name"
                      placeholder={isBn ? "সদস্যের পূর্ণ নাম" : "Member full name"}
                      value={directFullName}
                      onChange={(e) => setDirectFullName(e.target.value)}
                      required
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    id="direct-username"
                    label={isBn ? "ইউজারনেম" : "Username"}
                    hint={
                      isBn
                        ? "ছোট হাতের অক্ষর, সংখ্যা, '.', '_' বা '-'"
                        : "Lowercase letters, numbers, '.', '_' or '-'"
                    }
                    required
                  >
                    <Input
                      id="direct-username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      placeholder="e.g. karim_01"
                      value={directUsername}
                      onChange={(e) => setDirectUsername(e.target.value)}
                      required
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    id="direct-password"
                    label={isBn ? "পাসওয়ার্ড" : "Password"}
                    hint={
                      isBn
                        ? "কমপক্ষে ৬ অক্ষরের হতে হবে"
                        : "Minimum 6 characters"
                    }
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
                    label={isBn ? "ইমেইল (ঐচ্ছিক)" : "Email (optional)"}
                    hint={
                      isBn
                        ? "ঐচ্ছিক — শুধু পাসওয়ার্ড রিকভারির জন্য দরকার হয়"
                        : "Optional — needed only for self password-reset emails"
                    }
                  >
                    <Input
                      id="direct-email"
                      type="email"
                      placeholder="member@example.com"
                      value={directEmail}
                      onChange={(e) => setDirectEmail(e.target.value)}
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    id="direct-phone"
                    label={isBn ? "ফোন" : "Phone"}
                  >
                    <Input
                      id="direct-phone"
                      placeholder="+880 1XXX-XXXXXX"
                      value={directPhone}
                      onChange={(e) => setDirectPhone(e.target.value)}
                    />
                  </FieldWrapper>

                  <div className="grid grid-cols-2 gap-3">
                    <FieldWrapper
                      id="direct-role"
                      label={isBn ? "রোল" : "Role"}
                      required
                    >
                      <Select
                        id="direct-role"
                        value={directRole}
                        onChange={(e) =>
                          setDirectRole(e.target.value as "MEMBER" | "ADMIN")
                        }
                      >
                        <option value="MEMBER">
                          {isBn ? "সদস্য" : "Member"}
                        </option>
                        <option value="ADMIN">
                          {isBn ? "অ্যাডমিনিস্ট্রেশন" : "Administration"}
                        </option>
                      </Select>
                    </FieldWrapper>

                    <FieldWrapper
                      id="direct-start-month"
                      label={isBn ? "শুরুর মাস" : "Start Month"}
                      required
                    >
                      <MonthPicker
                        id="direct-start-month"
                        value={directJoinedMonth.slice(0, 7)}
                        onChange={(ym) => setDirectJoinedMonth(`${ym}-01`)}
                      />
                    </FieldWrapper>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" isLoading={creatingDirect}>
                    {isBn ? "সক্রিয় অ্যাকাউন্ট তৈরি করুন" : "Create Active Account"}
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleInvite} className="space-y-4">
                {inviteAlert ? (
                  <Alert tone={inviteAlert.tone}>{inviteAlert.text}</Alert>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <FieldWrapper
                    id="invite-name"
                    label={isBn ? "পূর্ণ নাম" : "Full name"}
                    required
                  >
                    <Input
                      id="invite-name"
                      placeholder={isBn ? "সদস্যের পূর্ণ নাম" : "Member full name"}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    id="invite-email"
                    label={isBn ? "ইমেইল" : "Email"}
                    required
                  >
                    <Input
                      id="invite-email"
                      type="email"
                      placeholder="member@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    id="invite-phone"
                    label={isBn ? "ফোন" : "Phone"}
                  >
                    <Input
                      id="invite-phone"
                      placeholder="+880 1XXX-XXXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    id="invite-role"
                    label={isBn ? "রোল" : "Role"}
                    required
                  >
                    <Select
                      id="invite-role"
                      value={role}
                      onChange={(e) =>
                        setRole(e.target.value as "MEMBER" | "ADMIN")
                      }
                    >
                      <option value="MEMBER">{isBn ? "সদস্য" : "Member"}</option>
                      <option value="ADMIN">
                        {isBn ? "অ্যাডমিনিস্ট্রেশন" : "Administration"}
                      </option>
                    </Select>
                  </FieldWrapper>

                  <FieldWrapper
                    id="invite-start-month"
                    label={isBn ? "শুরুর মাস" : "Start Month"}
                    required
                  >
                    <MonthPicker
                      id="invite-start-month"
                      value={joinedMonth.slice(0, 7)}
                      onChange={(ym) => setJoinedMonth(`${ym}-01`)}
                    />
                  </FieldWrapper>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" isLoading={inviting}>
                    {isBn ? "আমন্ত্রণ পাঠান" : "Send Invitation"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>
                {isBn ? "সদস্য তালিকা ও অবস্থা" : "Directory & Membership Status"}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? `মোট ${formatLocalizedNumber(members.length, lang)} জন নিবন্ধিত সদস্য।`
                  : `${members.length} registered members in Barakat Welfare Society.`}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                {isBn
                  ? `সক্রিয় ${formatLocalizedNumber(activeCount, lang)}`
                  : `${activeCount} Active`}
              </span>
              <span className="rounded-full bg-[#F1F0FB] px-3 py-1 font-semibold text-[#2E2A85] dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE]">
                {isBn
                  ? `অ্যাডমিন ${formatLocalizedNumber(adminCount, lang)}`
                  : `${adminCount} Admins`}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isBn
                    ? "নাম, ইউজারনেম বা ফোন খুঁজুন..."
                    : "Search name, username, phone..."
                }
                className="h-10 w-full rounded-full border border-slate-200/80 bg-[#F8F9FC] pr-4 pl-10 text-base text-slate-900 placeholder:text-slate-400 transition focus:border-[#2E2A85] focus:bg-white focus:outline-none sm:text-sm dark:border-[#1F2937] dark:bg-[#0F131C] dark:text-slate-100 dark:focus:border-[#4F46E5]"
              />
            </div>

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              {(
                [
                  { id: "ALL", bn: "সবাই", en: "All" },
                  { id: "ACTIVE", bn: "সক্রিয়", en: "Active" },
                  { id: "ADMIN", bn: "অ্যাডমিন", en: "Admins" },
                  { id: "INACTIVE", bn: "স্থগিত/আমন্ত্রিত", en: "Inactive" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    filterTab === tab.id
                      ? "bg-[#2E2A85] text-white shadow-2xs dark:bg-[#4F46E5]"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-[#0F131C] dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  {isBn ? tab.bn : tab.en}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {actionAlert ? (
            <div className="p-4">
              <Alert tone={actionAlert.tone}>{actionAlert.text}</Alert>
            </div>
          ) : null}

          {filteredMembers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {isBn
                ? "খুঁজে পাওয়া কোনো সদস্য নেই।"
                : "No matching members found."}
            </div>
          ) : null}

          {/* Mobile Card Layout */}
          <div className="divide-y divide-slate-200/70 sm:hidden dark:divide-[#1F2937]">
            {filteredMembers.map((m) => (
              <div key={m.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <MemberAvatar
                      name={m.fullName}
                      seed={m.userId}
                      sizeClass="h-10 w-10 text-xs"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900 dark:text-slate-100">
                        {m.fullName}
                        {m.userId === currentUserId ? (
                          <span className="ml-1.5 text-xs font-normal text-slate-400">
                            {isBn ? "(আপনি)" : "(You)"}
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {m.username ? (
                          <span className="font-semibold text-[#2E2A85] dark:text-indigo-400">
                            @{m.username}
                          </span>
                        ) : null}
                        {!m.email.endsWith("@member.barakat.local") ? (
                          <span>
                            {m.username ? ` · ${m.email}` : m.email}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                  {renderMemberActions(m) ? (
                    <div className="shrink-0">{renderMemberActions(m)}</div>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={roleBadgeTone(m.role)}>
                    {translateRoleLabel(m.role, lang)}
                  </Badge>
                  {m.committeeRole !== "MEMBER" ? (
                    <Badge tone="brand">
                      {formatCommitteeRoleLabel(m.committeeRole, lang)}
                    </Badge>
                  ) : null}
                  <Badge tone={statusBadgeTone(m.status)}>
                    {translateMemberStatus(m.status, lang)}
                  </Badge>
                  {m.overdueMonthsCount >= 6 ? (
                    <Badge tone="danger">
                      {isBn
                        ? `${formatLocalizedNumber(m.overdueMonthsCount, lang)} মাস বকেয়া`
                        : `${m.overdueMonthsCount}m Due (Review)`}
                    </Badge>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F8F9FC] px-3 py-2.5 text-xs dark:bg-[#0F131C]">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">
                      {isBn ? "ফোন" : "Phone"}
                    </p>
                    {m.phone ? (
                      <a
                        href={`tel:${m.phone}`}
                        className="mt-0.5 inline-flex items-center gap-1 font-medium text-slate-800 hover:text-[#2E2A85] dark:text-slate-200"
                      >
                        <Phone className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">{m.phone}</span>
                      </a>
                    ) : (
                      <p className="mt-0.5 text-slate-400">—</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400">
                      {isBn ? "যাচাইকৃত মূল জমা" : "Verified Principal"}
                    </p>
                    <p className="mt-0.5 font-bold text-[#2E2A85] tabular-nums dark:text-indigo-300">
                      {formatBdt(m.principalDepositedPoisha, { locale: lang })}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden sm:block">
            <TableContainer>
              <thead>
                <tr>
                  <Th>{isBn ? "সদস্য" : "Member"}</Th>
                  <Th>{isBn ? "ফোন" : "Phone"}</Th>
                  <Th>{isBn ? "অ্যাক্সেস ও কমিটি" : "Access & Committee"}</Th>
                  <Th>{isBn ? "অবস্থা" : "Status"}</Th>
                  <Th>{isBn ? "যাচাইকৃত মূল জমা" : "Verified Principal"}</Th>
                  <Th>{isBn ? "শুরুর মাস" : "Start Month"}</Th>
                  {isSuperAdmin ? (
                    <Th className="text-right">{isBn ? "অ্যাকশন" : "Actions"}</Th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white dark:divide-[#1F2937] dark:bg-[#151A25]">
                {filteredMembers.map((m) => (
                  <tr
                    key={m.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-[#1B2130]/50"
                  >
                    <Td>
                      <div className="flex items-center gap-3">
                        <MemberAvatar
                          name={m.fullName}
                          seed={m.userId}
                          sizeClass="h-9 w-9 text-xs"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {m.fullName}
                            {m.userId === currentUserId ? (
                              <span className="ml-1.5 text-xs font-normal text-slate-400">
                                {isBn ? "(আপনি)" : "(You)"}
                              </span>
                            ) : null}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            {m.username ? (
                              <span className="font-medium text-[#2E2A85] dark:text-indigo-400">
                                @{m.username}
                              </span>
                            ) : null}
                            {!m.email.endsWith("@member.barakat.local") ? (
                              <span className="truncate">
                                {m.username ? `· ${m.email}` : m.email}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {m.phone || "—"}
                    </Td>
                    <Td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={roleBadgeTone(m.role)}>
                          {translateRoleLabel(m.role, lang)}
                        </Badge>
                        {m.committeeRole !== "MEMBER" ? (
                          <Badge tone="brand">
                            {formatCommitteeRoleLabel(m.committeeRole, lang)}
                          </Badge>
                        ) : null}
                      </div>
                    </Td>
                    <Td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={statusBadgeTone(m.status)}>
                          {translateMemberStatus(m.status, lang)}
                        </Badge>
                        {m.overdueMonthsCount >= 6 ? (
                          <Badge tone="danger">
                            {isBn
                              ? `${formatLocalizedNumber(m.overdueMonthsCount, lang)} মাস বকেয়া`
                              : `${m.overdueMonthsCount}m Due (Review)`}
                          </Badge>
                        ) : null}
                      </div>
                    </Td>
                    <Td className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {formatBdt(m.principalDepositedPoisha, { locale: lang })}
                    </Td>
                    <Td className="whitespace-nowrap text-slate-600 dark:text-slate-400">
                      {formatDhakaDate(m.joinedMonth, lang)}
                    </Td>
                    {isSuperAdmin ? (
                      <Td className="text-right">
                        {renderMemberActions(m)}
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
            ? isBn
              ? "সদস্য নিষ্ক্রিয় করুন"
              : "Deactivate Member"
            : isBn
            ? "সদস্য সক্রিয় করুন"
            : "Activate Member"
        }
        description={
          pendingToggle?.nextStatus === "INACTIVE"
            ? isBn
              ? `${pendingToggle?.member.fullName}-কে নিষ্ক্রিয় করলে তিনি লগইন বা ডিপোজিট করতে পারবেন না, তবে তাঁর পূর্বের সকল হিসাব সংরক্ষিত থাকবে।`
              : `Deactivating ${pendingToggle?.member.fullName} will prevent them from signing in or submitting deposits, while preserving all historical financial records.`
            : isBn
            ? `${pendingToggle?.member.fullName}-কে সক্রিয় করলে তিনি সোসাইটি পোর্টালে পূর্ণ প্রবেশাধিকার পাবেন।`
            : `Activating ${pendingToggle?.member.fullName} will grant active society access and include them in future monthly contributions.`
        }
        confirmLabel={
          pendingToggle?.nextStatus === "INACTIVE"
            ? isBn
              ? "নিষ্ক্রিয় করুন"
              : "Deactivate"
            : isBn
            ? "সক্রিয় করুন"
            : "Activate"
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
            ? isBn
              ? "অ্যাডমিনিস্ট্রেশন রোল দিন"
              : "Grant Administration Role"
            : isBn
            ? "সাধারণ সদস্য হিসেবে সেট করুন"
            : "Set Role to Member"
        }
        description={
          pendingRoleChange?.nextRole === "ADMIN"
            ? isBn
              ? `${pendingRoleChange?.member.fullName} ডিপোজিট যাচাই, খরচ এন্ট্রি/রিভার্স, ব্যাংক রিকনসিলিয়েশন ও রিপোর্ট দেখতে পারবেন (ডিলিট বা ইউজার তৈরির অনুমতি ছাড়া)।`
              : `${pendingRoleChange?.member.fullName} will be able to verify deposits, post/reverse expenses, record reconciliations, and view all reports & audit logs (without delete or user-creation permissions).`
            : isBn
            ? `${pendingRoleChange?.member.fullName} সাধারণ সদস্যের অনুমতিতে ফিরে যাবেন।`
            : `${pendingRoleChange?.member.fullName} will move to standard Member permissions.`
        }
        confirmLabel={
          pendingRoleChange?.nextRole === "ADMIN"
            ? isBn
              ? "অ্যাডমিন করুন"
              : "Promote to Administration"
            : isBn
            ? "সদস্য করুন"
            : "Set as Member"
        }
        isSubmitting={processingAction}
        onConfirm={confirmRoleChange}
        onCancel={() => setPendingRoleChange(null)}
      />

      {resetTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl dark:border-[#1F2937] dark:bg-[#151A25]">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {isBn
                ? `পাসওয়ার্ড রিসেট — ${resetTarget.fullName}`
                : `Reset Password — ${resetTarget.fullName}`}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {isBn
                ? "নতুন পাসওয়ার্ড দিন (কমপক্ষে ৬ অক্ষর)। এটি অডিট লগে রেকর্ড থাকবে।"
                : "Set a new password (minimum 6 characters). This action is recorded in the audit log."}
            </p>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <FieldWrapper
                id="admin-reset-pw"
                label={isBn ? "নতুন পাসওয়ার্ড" : "New Password"}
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
                  {isBn ? "বাতিল" : "Cancel"}
                </Button>
                <Button type="submit" isLoading={processingAction}>
                  {isBn ? "পাসওয়ার্ড আপডেট করুন" : "Update Password"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {editTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl dark:border-[#1F2937] dark:bg-[#151A25]">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {isBn
                ? `সদস্যের তথ্য এডিট — ${editTarget.fullName}`
                : `Edit Member Details — ${editTarget.fullName}`}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {isBn
                ? "যোগাযোগের তথ্য, ইউজারনেম অথবা ইমেইল আপডেট করুন। লগইন তথ্য স্বয়ংক্রিয়ভাবে সিঙ্ক থাকবে।"
                : "Update contact details, username, or email. Login credentials stay in sync automatically."}
            </p>
            <form onSubmit={handleSaveDetails} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldWrapper
                  id="edit-full-name"
                  label={isBn ? "পূর্ণ নাম" : "Full name"}
                  required
                >
                  <Input
                    id="edit-full-name"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    required
                  />
                </FieldWrapper>

                <FieldWrapper
                  id="edit-username"
                  label={isBn ? "ইউজারনেম" : "Username"}
                >
                  <Input
                    id="edit-username"
                    placeholder="e.g. mahbub"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                  />
                </FieldWrapper>

                <FieldWrapper
                  id="edit-email"
                  label={isBn ? "ইমেইল" : "Email"}
                  hint={
                    isBn
                      ? "ইউজারনেম থাকলে ইমেইল ঐচ্ছিক।"
                      : "Optional if username is set."
                  }
                >
                  <Input
                    id="edit-email"
                    type="email"
                    placeholder="member@example.com"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                  />
                </FieldWrapper>

                <FieldWrapper
                  id="edit-phone"
                  label={isBn ? "ফোন" : "Phone"}
                >
                  <Input
                    id="edit-phone"
                    placeholder="+880 1XXX-XXXXXX"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                  />
                </FieldWrapper>
              </div>

              <FieldWrapper
                id="edit-address"
                label={isBn ? "ঠিকানা" : "Address"}
              >
                <Input
                  id="edit-address"
                  placeholder={
                    isBn ? "যেমন: সাবালিয়া, টাঙ্গাইল সদর" : "e.g. Sabalia, Tangail Sadar"
                  }
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                />
              </FieldWrapper>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={processingAction}
                  onClick={() => setEditTarget(null)}
                >
                  {isBn ? "বাতিল" : "Cancel"}
                </Button>
                <Button type="submit" isLoading={processingAction}>
                  {isBn ? "পরিবর্তন সেভ করুন" : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      {committeeTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl dark:border-[#1F2937] dark:bg-[#151A25]">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {isBn
                ? `কমিটির পদবী — ${committeeTarget.fullName}`
                : `Committee Position — ${committeeTarget.fullName}`}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {isBn
                ? "কার্যকরী কমিটির পদবী নির্বাচন করুন।"
                : "Select the executive committee position for this member."}
            </p>
            <div className="mt-4 space-y-4">
              <FieldWrapper
                id="modal-committee-role"
                label={isBn ? "কমিটির পদবী" : "Committee Position"}
              >
                <Select
                  id="modal-committee-role"
                  value={committeeRoleDraft}
                  onChange={(e) =>
                    setCommitteeRoleDraft(e.target.value as CommitteeRole)
                  }
                >
                  {COMMITTEE_ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isBn ? opt.bn : opt.en}
                    </option>
                  ))}
                </Select>
              </FieldWrapper>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={processingAction}
                  onClick={() => setCommitteeTarget(null)}
                >
                  {isBn ? "বাতিল" : "Cancel"}
                </Button>
                <Button
                  type="button"
                  isLoading={processingAction}
                  onClick={async () => {
                    const target = committeeTarget;
                    setCommitteeTarget(null);
                    await handleCommitteeRoleChange(
                      target.id,
                      committeeRoleDraft
                    );
                  }}
                >
                  {isBn ? "সেভ করুন" : "Save"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
