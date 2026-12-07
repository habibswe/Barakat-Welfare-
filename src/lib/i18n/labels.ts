import { formatDhakaDate } from "@/lib/finance/dates";
import { formatBdt, formatLocalizedNumber, parseBdtToPoisha } from "@/lib/finance/money";
import type { AppLocale } from "./types";
import type {
  ContributionDerivedStatus,
  DepositStatus,
  ExpenseStatus,
  LedgerEntryType,
  MemberRole,
  MemberStatus,
} from "@/types/domain";

export function translateRoleLabel(role: MemberRole, locale: AppLocale): string {
  if (locale === "bn") {
    switch (role) {
      case "SUPER_ADMIN":
        return "সুপার অ্যাডমিন";
      case "ADMIN":
        return "অ্যাডমিনিস্ট্রেশন";
      case "MEMBER":
        return "সদস্য";
    }
  }
  switch (role) {
    case "SUPER_ADMIN":
      return "Super Admin";
    case "ADMIN":
      return "Administration";
    case "MEMBER":
      return "Member";
  }
}

export function translateContributionStatus(
  status: ContributionDerivedStatus,
  locale: AppLocale
): string {
  if (locale !== "bn") return status;
  switch (status) {
    case "PAID":
      return "পরিশোধিত";
    case "PARTIAL":
      return "আংশিক";
    case "PENDING":
      return "অপেক্ষমাণ";
    case "OVERDUE":
      return "বকেয়া";
  }
}

export function translateDepositStatus(
  status: DepositStatus,
  locale: AppLocale
): string {
  if (locale !== "bn") return status;
  switch (status) {
    case "PENDING":
      return "অপেক্ষমাণ";
    case "APPROVED":
      return "অনুমোদিত";
    case "REJECTED":
      return "বাতিল";
  }
}

export function translateMemberStatus(
  status: MemberStatus,
  locale: AppLocale
): string {
  if (locale !== "bn") return status;
  switch (status) {
    case "ACTIVE":
      return "সক্রিয়";
    case "INVITED":
      return "আমন্ত্রিত";
    case "INACTIVE":
      return "নিষ্ক্রিয়";
  }
}

export function translateExpenseStatus(
  status: ExpenseStatus,
  locale: AppLocale
): string {
  if (locale !== "bn") return status;
  return status === "POSTED" ? "পোস্টেড" : "রিভার্সড";
}

export function translateLedgerEntryType(
  entryType: LedgerEntryType,
  locale: AppLocale
): string {
  if (locale !== "bn") {
    return entryType.replace(/_/g, " ");
  }
  switch (entryType) {
    case "DEPOSIT_CREDIT":
      return "ডিপোজিট জমা";
    case "EXPENSE_DEBIT":
      return "খরচ";
    case "EXPENSE_REVERSAL":
      return "খরচ রিভার্সাল";
  }
}

const EXPENSE_CATEGORY_BN: Record<string, string> = {
  "Welfare Assistance": "কল্যাণ সহায়তা",
  "Bank Fee": "ব্যাংক চার্জ",
  "Administrative": "প্রশাসনিক খরচ",
  "Meeting / Event": "সভা / অনুষ্ঠান",
  "Medical Aid": "চিকিৎসা সহায়তা",
  "Education Support": "শিক্ষা সহায়তা",
  "Other": "অন্যান্য",
};

export function translateExpenseCategory(
  category: string,
  locale: AppLocale
): string {
  if (locale !== "bn") return category;
  return EXPENSE_CATEGORY_BN[category] ?? category;
}

const AUDIT_ACTION_BN: Record<string, string> = {
  DEPOSIT_SUBMITTED: "ডিপোজিট সাবমিট",
  DEPOSIT_SUBMITTED_ON_BEHALF: "সদস্যের পক্ষে জমা (সুপার অ্যাডমিন)",
  DEPOSIT_APPROVED: "ডিপোজিট অনুমোদিত",
  DEPOSIT_REJECTED: "ডিপোজিট বাতিল",
  DEPOSIT_CREDIT_ALLOCATED: "ক্রেডিট বরাদ্দ",
  EXPENSE_POSTED: "খরচ এন্ট্রি",
  EXPENSE_REVERSED: "খরচ রিভার্স",
  MEMBER_INVITED: "সদস্য আমন্ত্রণ",
  MEMBER_CREATED_DIRECT: "নতুন অ্যাকাউন্ট তৈরি",
  MEMBER_INVITE_RESENT: "পুনরায় আমন্ত্রণ",
  MEMBER_DETAILS_UPDATED: "সদস্যের তথ্য আপডেট",
  MEMBER_STATUS_UPDATED: "সদস্যের স্ট্যাটাস পরিবর্তন",
  MEMBER_ROLE_UPDATED: "সদস্যের রোল পরিবর্তন",
  COMMITTEE_ROLE_UPDATED: "কমিটির পদবী পরিবর্তন",
  MEMBER_PASSWORD_RESET: "পাসওয়ার্ড রিসেট",
  GROUP_SETTINGS_UPDATED: "সোসাইটি সেটিংস আপডেট",
  BANK_RECONCILIATION_RECORDED: "ব্যাংক রিকনসিলিয়েশন",
  BANK_RECONCILED: "ব্যাংক রিকনসিলিয়েশন",
  PAYMENT_PROOF_VIEWED: "পেমেন্ট স্লিপ দেখা হয়েছে",
  PROOF_VIEWED: "পেমেন্ট স্লিপ দেখা হয়েছে",
};

export function translateAuditAction(action: string, locale: AppLocale): string {
  if (locale !== "bn") return action.replace(/_/g, " ");
  return AUDIT_ACTION_BN[action] ?? action.replace(/_/g, " ");
}

const AUDIT_ENTITY_LABELS: Record<string, { en: string; bn: string }> = {
  deposits: { en: "Deposit", bn: "ডিপোজিট" },
  group_members: { en: "Member", bn: "সদস্য" },
  expenses: { en: "Expense", bn: "খরচ" },
  groups: { en: "Society Settings", bn: "সোসাইটি সেটিংস" },
  bank_reconciliations: { en: "Bank Reconciliation", bn: "ব্যাংক রিকনসিলিয়েশন" },
  payment_proofs: { en: "Payment Slip", bn: "পেমেন্ট স্লিপ" },
  contribution_allocations: { en: "Allocation", bn: "চাঁদা বরাদ্দ" },
};

export function translateAuditEntity(
  entityType: string,
  locale: AppLocale
): string {
  const found = AUDIT_ENTITY_LABELS[entityType];
  if (!found) return entityType.replace(/_/g, " ");
  return locale === "bn" ? found.bn : found.en;
}

const HIDDEN_AUDIT_KEYS = new Set([
  "ledger_entry_id",
  "target_member_id",
  "credit_ledger_entry_id",
  "reversal_ledger_id",
  "member_id",
  "user_id",
  "deposit_id",
]);

const MONEY_AUDIT_KEYS = new Set([
  "amount",
  "allocated_amount",
  "unallocated_credit",
  "monthly_contribution_amount",
  "bank_balance",
  "ledger_balance",
  "difference",
]);

const AUDIT_KEY_LABELS: Record<string, { en: string; bn: string }> = {
  amount: { en: "Amount", bn: "পরিমাণ" },
  bank_reference: { en: "Ref", bn: "রেফারেন্স" },
  allocated_amount: { en: "Allocated", bn: "বরাদ্দ" },
  unallocated_credit: { en: "Unallocated Credit", bn: "অবরাদ্দ ক্রেডিট" },
  deposit_date: { en: "Date", bn: "তারিখ" },
  expense_date: { en: "Date", bn: "তারিখ" },
  statement_date: { en: "Statement Date", bn: "তারিখ" },
  reason: { en: "Reason", bn: "কারণ" },
  category: { en: "Category", bn: "খাত" },
  full_name: { en: "Name", bn: "নাম" },
  name: { en: "Society Name", bn: "সোসাইটির নাম" },
  username: { en: "Username", bn: "ইউজারনেম" },
  email: { en: "Email", bn: "ইমেইল" },
  role: { en: "Role", bn: "রোল" },
  target_role: { en: "Role", bn: "রোল" },
  from: { en: "From", bn: "আগে" },
  to: { en: "To", bn: "পরে" },
  joined_month: { en: "Start Month", bn: "শুরুর মাস" },
  monthly_contribution_amount: { en: "Monthly Fee", bn: "মাসিক চাঁদা" },
  monthly_due_day: { en: "Due Day", bn: "শেষ দিন" },
  auto_approved: { en: "Auto-approved", bn: "স্বয়ংক্রিয় অনুমোদন" },
  has_proof: { en: "Slip attached", bn: "স্লিপ আছে" },
  has_real_email: { en: "Real email set", bn: "ইমেইল যুক্ত" },
  bank_balance: { en: "Bank Balance", bn: "ব্যাংক ব্যালেন্স" },
  ledger_balance: { en: "Ledger Balance", bn: "লেজার ব্যালেন্স" },
  difference: { en: "Difference", bn: "পার্থক্য" },
};

function safeFormatMoney(val: unknown, locale: AppLocale): string | null {
  if (typeof val !== "number" && typeof val !== "string") return null;
  try {
    return formatBdt(parseBdtToPoisha(val), { locale });
  } catch {
    return null;
  }
}

export function formatAuditDetails(
  _action: string,
  metadata: Record<string, unknown>,
  locale: AppLocale
): string {
  const isBn = locale === "bn";
  const parts: string[] = [];

  for (const [key, rawVal] of Object.entries(metadata)) {
    if (HIDDEN_AUDIT_KEYS.has(key) || rawVal === null || rawVal === undefined) {
      continue;
    }

    const labelObj = AUDIT_KEY_LABELS[key];
    const label = labelObj
      ? isBn
        ? labelObj.bn
        : labelObj.en
      : key.replace(/_/g, " ");

    let displayVal: string;
    if (MONEY_AUDIT_KEYS.has(key)) {
      displayVal = safeFormatMoney(rawVal, locale) ?? String(rawVal);
    } else if (
      (key.endsWith("_date") || key === "joined_month") &&
      typeof rawVal === "string"
    ) {
      displayVal = formatDhakaDate(rawVal, locale);
    } else if (typeof rawVal === "boolean") {
      displayVal = rawVal ? (isBn ? "হ্যাঁ" : "Yes") : isBn ? "না" : "No";
    } else if (key === "username" && typeof rawVal === "string") {
      displayVal = `@${rawVal}`;
    } else if (key === "category" && typeof rawVal === "string") {
      displayVal = translateExpenseCategory(rawVal, locale);
    } else if (typeof rawVal === "number") {
      displayVal = formatLocalizedNumber(rawVal, locale);
    } else {
      displayVal = String(rawVal);
    }

    parts.push(`${label}: ${displayVal}`);
  }

  if (parts.length === 0) {
    return isBn ? "কোনো অতিরিক্ত বিবরণ নেই" : "No additional details";
  }

  return parts.join(" · ");
}
