"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import {
  inviteMemberAction,
  updateMemberStatusAction,
} from "@/actions/members";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldWrapper, Input, Select } from "@/components/ui/input";
import { TableContainer, Td, Th } from "@/components/ui/table";
import { formatDhakaDate } from "@/lib/finance/dates";
import type { MemberRole, MemberStatus } from "@/types/domain";

export interface MemberListItem {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: MemberRole;
  status: MemberStatus;
  joinedMonth: string;
  invitedAt: string;
}

export function MembersManager({
  members,
  currentUserId,
  defaultJoinedMonth,
}: {
  members: MemberListItem[];
  currentUserId: string;
  defaultJoinedMonth: string;
}) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [role, setRole] = React.useState<MemberRole>("MEMBER");
  const [joinedMonth, setJoinedMonth] = React.useState(defaultJoinedMonth);
  const [inviteAlert, setInviteAlert] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [inviting, setInviting] = React.useState(false);

  const [pendingToggle, setPendingToggle] = React.useState<{
    member: MemberListItem;
    nextStatus: "ACTIVE" | "INACTIVE";
  } | null>(null);
  const [toggling, setToggling] = React.useState(false);
  const [statusError, setStatusError] = React.useState<string | null>(null);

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
    setStatusError(null);
    setToggling(true);
    try {
      const res = await updateMemberStatusAction({
        memberId: pendingToggle.member.id,
        newStatus: pendingToggle.nextStatus,
      });
      if (!res.ok) {
        setStatusError(res.message);
      } else {
        setPendingToggle(null);
        router.refresh();
      }
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-emerald-700" />
            Invite New Member
          </CardTitle>
          <CardDescription>
            Public registration is disabled. Only invited users can join Barakat
            Welfare Society.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
                  onChange={(e) => setRole(e.target.value as MemberRole)}
                >
                  <option value="MEMBER">Member</option>
                  <option value="ADMIN">Admin</option>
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
                Send Invitation
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Directory & Membership Status</CardTitle>
          <CardDescription>
            {members.length} registered{" "}
            {members.length === 1 ? "member" : "members"} in Barakat Welfare
            Society.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {statusError ? (
            <div className="p-4">
              <Alert tone="error">{statusError}</Alert>
            </div>
          ) : null}
          <TableContainer>
            <thead>
              <tr>
                <Th>Member</Th>
                <Th>Phone</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Start Month</Th>
                <Th>Invited</Th>
                <Th className="text-right">Action</Th>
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
                    <div className="text-xs text-slate-500">{m.email}</div>
                  </Td>
                  <Td>{m.phone || "—"}</Td>
                  <Td>
                    <Badge tone={m.role === "ADMIN" ? "info" : "neutral"}>
                      {m.role}
                    </Badge>
                  </Td>
                  <Td>
                    <Badge
                      tone={
                        m.status === "ACTIVE"
                          ? "success"
                          : m.status === "INVITED"
                          ? "warning"
                          : "danger"
                      }
                    >
                      {m.status}
                    </Badge>
                  </Td>
                  <Td>{formatDhakaDate(m.joinedMonth)}</Td>
                  <Td>{formatDhakaDate(m.invitedAt)}</Td>
                  <Td className="text-right">
                    {m.status === "ACTIVE" ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={m.userId === currentUserId}
                        onClick={() => {
                          setStatusError(null);
                          setPendingToggle({
                            member: m,
                            nextStatus: "INACTIVE",
                          });
                        }}
                      >
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setStatusError(null);
                          setPendingToggle({
                            member: m,
                            nextStatus: "ACTIVE",
                          });
                        }}
                      >
                        Activate
                      </Button>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableContainer>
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
        isSubmitting={toggling}
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingToggle(null)}
      />
    </div>
  );
}
