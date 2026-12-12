import { formatMonthLabel } from "@/lib/finance/dates";
import type { AppLocale } from "./types";

export function pickMsg(locale: AppLocale, bn: string, en: string): string {
  return locale === "bn" ? bn : en;
}

const EXACT_FEEDBACK_BN: Record<string, string> = {
  // Auth & Profile
  "Invalid login credentials": "ভুল ইউজারনেম/ইমেইল অথবা পাসওয়ার্ড।",
  "Email not confirmed": "আপনার ইমেইল এখনো যাচাই করা হয়নি।",
  "Profile updated successfully.": "প্রোফাইল সফলভাবে আপডেট হয়েছে।",
  "Password updated successfully.": "পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।",
  "Password must be at least 6 characters.": "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।",
  "Passwords do not match.": "পাসওয়ার্ড দুটি মিলছে না।",
  "Invalid profile input": "প্রোফাইলের তথ্য সঠিক নয়।",
  "Enter a valid email address": "একটি সঠিক ইমেইল ঠিকানা লিখুন।",
  "Password reset link sent. Check your inbox (and spam folder).":
    "পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে। আপনার ইনবক্স (ও স্প্যাম ফোল্ডার) চেক করুন।",

  // Deposits
  "Deposit submitted and marked as PENDING. An administrator will verify and approve it.":
    "ডিপোজিট সাবমিট হয়েছে এবং PENDING হিসেবে চিহ্নিত হয়েছে। একজন অ্যাডমিন যাচাই করে অনুমোদন করবেন।",
  "Deposit approved and credited.": "ডিপোজিট অনুমোদিত হয়েছে এবং ব্যালেন্সে যোগ হয়েছে।",
  "Member deposit recorded and auto-approved in ledger.":
    "সদস্যের জমা রেকর্ড হয়েছে এবং স্বয়ংক্রিয়ভাবে অনুমোদিত হয়ে লেজারে যুক্ত হয়েছে।",
  "Your deposit was recorded as PENDING for another admin to approve.":
    "আপনার নিজের জমাটি PENDING হিসেবে রেকর্ড হয়েছে; অন্য একজন অ্যাডমিন অনুমোদন করবেন।",
  "Deposit rejected.": "ডিপোজিট বাতিল (Reject) করা হয়েছে।",
  "Credit allocated to contribution month.": "ক্রেডিট নির্দিষ্ট মাসের চাঁদায় বরাদ্দ করা হয়েছে।",
  "Failed to submit deposit.": "ডিপোজিট সাবমিট করতে ব্যর্থ হয়েছে।",
  "Network error while submitting deposit. Please try again.":
    "ডিপোজিট সাবমিট করার সময় নেটওয়ার্ক ত্রুটি হয়েছে। আবার চেষ্টা করুন।",
  "This bank transaction reference has already been submitted.":
    "এই ট্রানজেকশন রেফারেন্সটি আগে থেকেই জমা দেওয়া আছে।",
  "Deposit amount must be greater than ৳0": "ডিপোজিটের পরিমাণ ৳০-এর বেশি হতে হবে।",
  "Invalid BDT amount": "সঠিক টাকার পরিমাণ লিখুন।",
  "Invalid deposit request": "ডিপোজিট অনুরোধটি সঠিক নয়।",
  "Invalid rejection request": "বাতিল করার অনুরোধটি সঠিক নয়।",
  "Invalid credit allocation request": "ক্রেডিট বরাদ্দের অনুরোধটি সঠিক নয়।",
  "Enter a valid BDT amount": "সঠিক টাকার পরিমাণ লিখুন।",

  // Expenses
  "Expense posted and debited from verified balance.":
    "খরচ এন্ট্রি হয়েছে এবং যাচাইকৃত ব্যালেন্স থেকে সমন্বয় করা হয়েছে।",
  "Expense reversed and restored to verified balance.":
    "খরচ রিভার্স করা হয়েছে এবং যাচাইকৃত ব্যালেন্সে ফেরত আনা হয়েছে।",
  "Failed to record expense.": "খরচ সংরক্ষণ করতে ব্যর্থ হয়েছে।",
  "Network error while recording expense.": "খরচ সংরক্ষণের সময় নেটওয়ার্ক ত্রুটি হয়েছে।",
  "Invalid expense reversal request": "খরচ রিভার্স অনুরোধটি সঠিক নয়।",
  "Provide a reversal reason (at least 3 characters)":
    "রিভার্স করার কারণ লিখুন (কমপক্ষে ৩ অক্ষর)।",

  // Members & Settings
  "Society settings saved.": "সোসাইটির সেটিংস সংরক্ষণ করা হয়েছে।",
  "Committee position updated.": "কমিটির পদবী আপডেট করা হয়েছে।",
  "Member password updated. Share the new password with them securely.":
    "সদস্যের পাসওয়ার্ড আপডেট হয়েছে। নতুন পাসওয়ার্ডটি নিরাপদে তাঁর সাথে শেয়ার করুন।",
  "Only INVITED members can receive an invite resend.":
    "শুধুমাত্র INVITED সদস্যদের পুনরায় আমন্ত্রণ পাঠানো যাবে।",
  "This account has no real email address. Use Reset Password instead.":
    "এই অ্যাকাউন্টে ইমেইল নেই। এর পরিবর্তে পাসওয়ার্ড রিসেট ব্যবহার করুন।",
  "Member not found.": "সদস্য খুঁজে পাওয়া যায়নি।",
  "Invalid member ID": "সদস্যের আইডি সঠিক নয়।",
  "Invalid status change request": "স্ট্যাটাস পরিবর্তনের অনুরোধ সঠিক নয়।",
  "Invalid role change request": "রোল পরিবর্তনের অনুরোধ সঠিক নয়।",
  "Invalid committee position request": "কমিটির পদবী পরিবর্তনের অনুরোধ সঠিক নয়।",
  "Invalid password reset request": "পাসওয়ার্ড রিসেট অনুরোধটি সঠিক নয়।",
  "Invalid group settings": "সোসাইটির সেটিংস সঠিক নয়।",
  "Monthly contribution must be greater than ৳0":
    "মাসিক চাঁদার পরিমাণ ৳০-এর বেশি হতে হবে।",
  "Email is required when no username is set.":
    "ইউজারনেম না থাকলে ইমেইল দেওয়া বাধ্যতামূলক।",

  // Reconciliation
  "Bank reconciliation snapshot recorded.":
    "ব্যাংক রিকনসিলিয়েশন স্ন্যাপশট সংরক্ষণ করা হয়েছে।",
  "Invalid reconciliation request": "রিকনসিলিয়েশন অনুরোধটি সঠিক নয়।",
};

const PATTERN_FEEDBACK_BN: Array<[RegExp, (...args: string[]) => string]> = [
  [
    /^Account created and activated for @(.+)\. They can sign in immediately\.$/,
    (_, u) => `@${u} অ্যাকাউন্ট তৈরি ও সক্রিয় করা হয়েছে। তিনি এখনই লগইন করতে পারবেন।`,
  ],
  [
    /^Invitation sent to (.+)\.$/,
    (_, email) => `${email} ঠিকানায় আমন্ত্রণ পাঠানো হয়েছে।`,
  ],
  [
    /^Invitation link sent again to (.+)\.$/,
    (_, email) => `${email} ঠিকানায় পুনরায় আমন্ত্রণ লিংক পাঠানো হয়েছে।`,
  ],
  [
    /^Updated details for (.+)\.$/,
    (_, name) => `${name}-এর তথ্য সফলভাবে আপডেট হয়েছে।`,
  ],
  [
    /^Member status updated to ACTIVE\.$/,
    () => "সদস্যের স্ট্যাটাস ACTIVE করা হয়েছে।",
  ],
  [
    /^Member status updated to INACTIVE\.$/,
    () => "সদস্যের স্ট্যাটাস INACTIVE করা হয়েছে।",
  ],
  [
    /^Member role updated to (.+)\.$/,
    (_, role) => `সদস্যের অ্যাক্সেস রোল ${role} করা হয়েছে।`,
  ],
  [
    /^Username "(.+)" is already taken\.$/,
    (_, u) => `"${u}" ইউজারনেমটি আগে থেকেই ব্যবহৃত হচ্ছে।`,
  ],
  [
    /^Email "(.+)" is already registered.*$/,
    (_, e) => `"${e}" ইমেইলটি আগে থেকেই নিবন্ধিত আছে।`,
  ],
  [
    /^No account found with that username\.$/,
    () => "এই ইউজারনেমে কোনো অ্যাকাউন্ট পাওয়া যায়নি।",
  ],
  [
    /^Enter your username or email address\.$/,
    () => "আপনার ইউজারনেম বা ইমেইল ঠিকানা লিখুন।",
  ],
  [
    /^Enter your password\.$/,
    () => "আপনার পাসওয়ার্ড লিখুন।",
  ],
  [
    /ALREADY_DEPOSITED_FOR_MONTH:(\d{4})-(\d{2})/,
    (_, y, m) =>
      `আপনার ${formatMonthLabel(Number(y), Number(m), "bn")} মাসের টাকা ইতিমধ্যে জমা হয়েছে।`,
  ],
  [
    /PENDING_DEPOSIT_FOR_MONTH:(\d{4})-(\d{2})/,
    (_, y, m) =>
      `আপনার ${formatMonthLabel(Number(y), Number(m), "bn")} মাসের একটি জমা ইতিমধ্যে অনুমোদনের অপেক্ষায় আছে।`,
  ],
  [
    /^Your deposit for (.+) has already been approved\.$/,
    (_, label) => `আপনার ${label} মাসের টাকা ইতিমধ্যে জমা হয়েছে।`,
  ],
  [
    /^You already have a pending deposit for (.+)\.$/,
    (_, label) => `আপনার ${label} মাসের একটি জমা ইতিমধ্যে অনুমোদনের অপেক্ষায় আছে।`,
  ],
];

export function formatDepositMonthDuplicateMessage(
  yearMonth: string,
  existingStatus: "APPROVED" | "PENDING",
  locale: AppLocale,
  memberName?: string
): string {
  const [yStr, mStr] = yearMonth.split("-");
  const y = Number.parseInt(yStr ?? "0", 10);
  const m = Number.parseInt(mStr ?? "0", 10);
  const monthLabel =
    y > 0 && m >= 1 && m <= 12 ? formatMonthLabel(y, m, locale) : yearMonth;

  if (memberName) {
    if (locale === "bn") {
      return existingStatus === "APPROVED"
        ? `${memberName}-এর ${monthLabel} মাসের টাকা ইতিমধ্যে জমা হয়েছে।`
        : `${memberName}-এর ${monthLabel} মাসের একটি জমা ইতিমধ্যে অনুমোদনের অপেক্ষায় আছে।`;
    }
    return existingStatus === "APPROVED"
      ? `${memberName} already has an approved deposit for ${monthLabel}.`
      : `${memberName} already has a pending deposit for ${monthLabel}.`;
  }

  if (locale === "bn") {
    return existingStatus === "APPROVED"
      ? `আপনার ${monthLabel} মাসের টাকা ইতিমধ্যে জমা হয়েছে।`
      : `আপনার ${monthLabel} মাসের একটি জমা ইতিমধ্যে অনুমোদনের অপেক্ষায় আছে।`;
  }
  return existingStatus === "APPROVED"
    ? `Your deposit for ${monthLabel} has already been approved.`
    : `You already have a pending deposit for ${monthLabel}.`;
}

export function translateFeedback(message: string, locale: AppLocale): string {
  if (!message) return message;
  const trimmed = message.trim();

  // Always normalize raw RPC codes into readable English when locale === "en"
  if (locale === "en") {
    const approvedMatch = trimmed.match(/ALREADY_DEPOSITED_FOR_MONTH:(\d{4})-(\d{2})/);
    if (approvedMatch) {
      return formatDepositMonthDuplicateMessage(
        `${approvedMatch[1]}-${approvedMatch[2]}`,
        "APPROVED",
        "en"
      );
    }
    const pendingMatch = trimmed.match(/PENDING_DEPOSIT_FOR_MONTH:(\d{4})-(\d{2})/);
    if (pendingMatch) {
      return formatDepositMonthDuplicateMessage(
        `${pendingMatch[1]}-${pendingMatch[2]}`,
        "PENDING",
        "en"
      );
    }
    return message;
  }

  if (EXACT_FEEDBACK_BN[trimmed]) {
    return EXACT_FEEDBACK_BN[trimmed];
  }
  for (const [pattern, formatter] of PATTERN_FEEDBACK_BN) {
    const match = trimmed.match(pattern);
    if (match) {
      return formatter(...match);
    }
  }
  return message;
}
