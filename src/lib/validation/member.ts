import { z } from "zod";

export const inviteMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name is too long"),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long")
    .optional()
    .or(z.literal("")),
  role: z.enum(["MEMBER", "ADMIN"]),
  joinedMonth: z
    .string()
    .regex(/^\d{4}-\d{2}-01$/, "Select a valid starting month"),
});

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name is too long"),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long")
    .optional()
    .or(z.literal("")),
});

export const updateMemberStatusSchema = z.object({
  memberId: z.string().uuid("Invalid member ID"),
  newStatus: z.enum(["ACTIVE", "INACTIVE"]),
});

export const updateGroupSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Society name must be at least 3 characters")
    .max(120, "Society name is too long"),
  monthlyContributionAmount: z
    .string()
    .trim()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a valid BDT amount (up to 2 decimals)"),
});
