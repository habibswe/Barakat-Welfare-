export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type MemberRole = "SUPER_ADMIN" | "ADMIN" | "MEMBER";
export type CommitteeRole =
  | "PRESIDENT"
  | "VICE_PRESIDENT"
  | "GENERAL_SECRETARY"
  | "JOINT_SECRETARY"
  | "TREASURER"
  | "AUDIT_SECRETARY"
  | "RELIGIOUS_SECRETARY"
  | "MEMBER";
export type MemberStatus = "INVITED" | "ACTIVE" | "INACTIVE";
export type DepositStatus = "PENDING" | "APPROVED" | "REJECTED";
export type ExpenseStatus = "POSTED" | "REVERSED";
export type ContributionDerivedStatus = "PAID" | "PARTIAL" | "PENDING" | "OVERDUE";
export type LedgerEntryType = "DEPOSIT_CREDIT" | "EXPENSE_DEBIT" | "EXPENSE_REVERSAL";
export type LedgerDirection = "CREDIT" | "DEBIT";

export interface RequestedAllocation {
  year: number;
  month: number;
  amount: number;
}

export function isAdminRole(role: MemberRole): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export function formatMemberRoleLabel(role: MemberRole): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "Super Admin";
    case "ADMIN":
      return "Administration";
    case "MEMBER":
      return "Member";
  }
}

export const COMMITTEE_ROLE_OPTIONS: Array<{
  value: CommitteeRole;
  en: string;
  bn: string;
}> = [
  { value: "MEMBER", en: "General Member", bn: "সাধারণ সদস্য" },
  { value: "PRESIDENT", en: "President", bn: "সভাপতি" },
  { value: "VICE_PRESIDENT", en: "Vice President", bn: "সহ-সভাপতি" },
  { value: "GENERAL_SECRETARY", en: "General Secretary", bn: "সাধারণ সম্পাদক" },
  { value: "JOINT_SECRETARY", en: "Joint Secretary", bn: "সহ-সম্পাদক" },
  { value: "TREASURER", en: "Treasurer", bn: "কোষাধ্যক্ষ" },
  { value: "AUDIT_SECRETARY", en: "Audit Secretary", bn: "অডিট সম্পাদক" },
  { value: "RELIGIOUS_SECRETARY", en: "Religious Affairs Secretary", bn: "ধর্ম বিষয়ক সম্পাদক" },
];

export function formatCommitteeRoleLabel(
  role: CommitteeRole,
  lang: "en" | "bn" = "en"
): string {
  const found = COMMITTEE_ROLE_OPTIONS.find((item) => item.value === role);
  if (!found) return lang === "bn" ? "সাধারণ সদস্য" : "General Member";
  return lang === "bn" ? found.bn : found.en;
}
