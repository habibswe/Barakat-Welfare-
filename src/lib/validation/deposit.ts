import { z } from "zod";

export const paymentMethodEnum = z.enum(["BANK", "CASH", "BKASH", "NAGAD"]);

export const allocationItemSchema = z.object({
  year: z.number().int().min(2020).max(2100),
  month: z.number().int().min(1).max(12),
  amount: z
    .string()
    .trim()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Invalid allocation amount"),
});

export const submitDepositSchema = z.object({
  amount: z
    .string()
    .trim()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a valid BDT amount (up to 2 decimals)"),
  depositDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid deposit date"),
  paymentMethod: paymentMethodEnum.default("BANK"),
  bankReference: z
    .string()
    .trim()
    .max(120, "Bank reference is too long")
    .optional()
    .or(z.literal("")),
  note: z.string().trim().max(500, "Note cannot exceed 500 characters").optional(),
  requestedAllocations: z.array(allocationItemSchema).default([]),
});

export const submitDepositForMemberSchema = z.object({
  targetMemberId: z.string().uuid("Select a valid member"),
  amount: z
    .string()
    .trim()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a valid BDT amount (up to 2 decimals)"),
  depositDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid deposit date"),
  paymentMethod: paymentMethodEnum.default("BANK"),
  bankReference: z
    .string()
    .trim()
    .max(120, "Bank reference is too long")
    .optional()
    .or(z.literal("")),
  note: z.string().trim().max(500, "Note cannot exceed 500 characters").optional(),
});

export const rejectDepositSchema = z.object({
  depositId: z.string().uuid("Invalid deposit ID"),
  reason: z
    .string()
    .trim()
    .min(3, "Provide a rejection reason (at least 3 characters)")
    .max(500, "Rejection reason is too long"),
});

export const approveDepositSchema = z.object({
  depositId: z.string().uuid("Invalid deposit ID"),
  allocations: z.array(allocationItemSchema).optional(),
});

export const allocateCreditSchema = z.object({
  depositId: z.string().uuid("Invalid deposit ID"),
  year: z.number().int().min(2020).max(2100),
  month: z.number().int().min(1).max(12),
  amount: z
    .string()
    .trim()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a valid BDT amount"),
});

export const ALLOWED_PROOF_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const MAX_PROOF_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
