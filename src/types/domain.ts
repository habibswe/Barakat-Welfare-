export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type MemberRole = "SUPER_ADMIN" | "ADMIN" | "MEMBER";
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
