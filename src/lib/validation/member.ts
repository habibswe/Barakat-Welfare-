import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_.-]{3,32}$/,
    "Username must be 3-32 characters using letters, numbers, '.', '_' or '-'"
  );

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

export const createDirectMemberSchema = z.object({
  username: usernameSchema,
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128, "Password is too long"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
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
  address: z
    .string()
    .trim()
    .max(250, "Address is too long")
    .optional()
    .or(z.literal("")),
});

export const updateMemberDetailsSchema = z
  .object({
    memberId: z.string().uuid("Invalid member ID"),
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name is too long"),
    username: usernameSchema.optional().or(z.literal("")),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Enter a valid email address")
      .optional()
      .or(z.literal("")),
    phone: z
      .string()
      .trim()
      .max(30, "Phone number is too long")
      .optional()
      .or(z.literal("")),
    address: z
      .string()
      .trim()
      .max(250, "Address is too long")
      .optional()
      .or(z.literal("")),
  })
  .refine(
    (data) =>
      Boolean(data.username && data.username.length > 0) ||
      Boolean(data.email && data.email.length > 0),
    {
      message: "Provide at least a username or a valid email address",
      path: ["email"],
    }
  );

export const updateMemberStatusSchema = z.object({
  memberId: z.string().uuid("Invalid member ID"),
  newStatus: z.enum(["ACTIVE", "INACTIVE"]),
});

export const updateMemberRoleSchema = z.object({
  memberId: z.string().uuid("Invalid member ID"),
  newRole: z.enum(["ADMIN", "MEMBER"]),
});

export const updateCommitteeRoleSchema = z.object({
  memberId: z.string().uuid("Invalid member ID"),
  committeeRole: z.enum([
    "PRESIDENT",
    "VICE_PRESIDENT",
    "GENERAL_SECRETARY",
    "JOINT_SECRETARY",
    "TREASURER",
    "AUDIT_SECRETARY",
    "RELIGIOUS_SECRETARY",
    "MEMBER",
  ]),
});

export const adminResetPasswordSchema = z.object({
  memberId: z.string().uuid("Invalid member ID"),
  newPassword: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128, "Password is too long"),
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
  monthlyDueDay: z.coerce
    .number()
    .int()
    .min(1, "Due day must be between 1 and 28")
    .max(28, "Due day must be between 1 and 28")
    .default(20),
});
