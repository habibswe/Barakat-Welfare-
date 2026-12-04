export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type MemberRole = "ADMIN" | "MEMBER";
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
