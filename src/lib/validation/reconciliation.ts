import { z } from "zod";

export const reconciliationSchema = z.object({
  statementDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid statement date"),
  bankBalance: z
    .string()
    .trim()
    .regex(/^-?\d+(?:\.\d{1,2})?$/, "Enter a valid BDT bank statement balance"),
  notes: z.string().trim().max(1000, "Notes cannot exceed 1000 characters").optional(),
});
