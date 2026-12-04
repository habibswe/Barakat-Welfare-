import { z } from "zod";

export const EXPENSE_CATEGORIES = [
  "Bank Charges",
  "Welfare Grant",
  "Administrative",
  "Meeting & Operations",
  "Legal & Compliance",
  "Other",
] as const;

export const createExpenseSchema = z.object({
  amount: z
    .string()
    .trim()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a valid BDT amount (up to 2 decimals)"),
  category: z
    .string()
    .trim()
    .min(2, "Category is required")
    .max(80, "Category is too long"),
  description: z
    .string()
    .trim()
    .min(3, "Description must be at least 3 characters")
    .max(500, "Description is too long"),
  expenseDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid expense date"),
});

export const reverseExpenseSchema = z.object({
  expenseId: z.string().uuid("Invalid expense ID"),
  reason: z
    .string()
    .trim()
    .min(3, "Reversal reason must be at least 3 characters")
    .max(500, "Reversal reason is too long"),
});
