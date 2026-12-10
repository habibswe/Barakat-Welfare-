"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LayoutList,
  Layers,
  Shield,
  ShieldCheck,
  User,
} from "lucide-react";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type RoleKey = "member" | "admin" | "superadmin";

interface GuideStep {
  badge: string;
  titleBn: string;
  titleEn: string;
  shortBn: string;
  shortEn: string;
  route: string;
  pointsBn: string[];
  pointsEn: string[];
  calloutTone: "info" | "warning" | "danger";
  calloutBn: string;
  calloutEn: string;
}

const GUIDES: Record<
  RoleKey,
  {
    labelBn: string;
    labelEn: string;
    icon: React.ComponentType<{ className?: string }>;
    steps: GuideStep[];
  }
> = {
  member: {
    labelBn: "সদস্য গাইড",
    labelEn: "Member Guide",
    icon: User,
    steps: [
      {
        badge: "Step 1 · Login",
        titleBn: "লগইন ও পাসওয়ার্ড ব্যবহার (Username বা Email)",
        titleEn: "Sign In with Username or Email",
        shortBn: "ইউজারনেম / ইমেইল + পাসওয়ার্ড",
        shortEn: "Username / Email + 6-char Password",
        route: "/login",
        pointsBn: [
          "এই অ্যাপে নিজে থেকে Sign-up করা যায় না — Super Admin আপনার অ্যাকাউন্ট খুলে দিলে বা Email Invite পাঠালে তবেই ঢুকতে পারবেন।",
          "লগইন পেজে আপনার Username (যেমন: karim_01) অথবা Email যেকোনোটি লিখতে পারবেন।",
          "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হয়। ডানপাশের চোখ (Eye) আইকনে ক্লিক করে আপনি কী টাইপ করছেন তা দেখে নিতে পারবেন।",
          "ইমেইল দেওয়া থাকলে পাসওয়ার্ড ভুলে গেলে Forgot password? থেকে রিসেট করতে পারবেন; আর শুধু Username দিয়ে খোলা অ্যাকাউন্ট হলে Super Admin পাসওয়ার্ড রিসেট করে দেবেন।",
        ],
        pointsEn: [
          "Self sign-up is disabled for security — you can sign in once the Super Admin creates your account or sends an email invite.",
          "Enter either your Username (e.g., karim_01) or your Email address on the login screen.",
          "Passwords are at least 6 characters. Tap the eye icon to verify what you typed.",
          "If your account has an email, use Forgot password? to reset it; username-only accounts can be reset by the Super Admin.",
        ],
        calloutTone: "info",
        calloutBn:
          "টিপস: প্রথমবার লগইন করার পর Profile পেজ থেকে নিজের পছন্দমতো নতুন পাসওয়ার্ড সেট করে নিতে পারেন।",
        calloutEn:
          "Tip: After your first login, you can update your password anytime from the Profile page.",
      },
      {
        badge: "Step 2 · Dashboard",
        titleBn: "ড্যাশবোর্ড ও বকেয়া / পেন্ডিং সতর্কতা",
        titleEn: "Dashboard, Verified Balance & Alerts",
        shortBn: "ব্যালেন্স, কুইক অ্যাকশন ও অ্যালার্ট",
        shortEn: "Verified Balance & Personal Alerts",
        route: "/dashboard",
        pointsBn: [
          "উপরে Royal Indigo কার্ডে পুরো সোসাইটির Verified Group Balance, মোট জমা এবং মোট খরচ দেখা যায়।",
          "আপনার কোনো মাসের চাঁদা বাকি পড়লে লাল রঙে Overdue Alert দেখাবে এবং সরাসরি টাকা জমার লিংক থাকবে।",
          "আপনি কোনো ডিপোজিট জমা দিলে নীল ব্যানারে দেখাবে Awaiting Admin Approval।",
          "সবচেয়ে জরুরি নিয়ম: অ্যাডমিন Approve না করা পর্যন্ত আপনার জমা দেওয়া টাকা সোসাইটির ব্যালেন্সে যোগ হবে না।",
        ],
        pointsEn: [
          "The top Royal Indigo card displays the society's Verified Group Balance along with quick-action tiles.",
          "If any monthly contribution is past due, an Overdue Alert appears with a direct link to submit a deposit.",
          "Pending deposits show an Awaiting Admin Approval banner until verified.",
          "Key rule: Funds only count toward the verified society balance after administrator approval.",
        ],
        calloutTone: "warning",
        calloutBn:
          "স্বচ্ছতা: ড্যাশবোর্ডে চলতি মাসের কতজন সদস্য চাঁদা দিয়েছেন তার শতাংশ (%) ও সবার স্ট্যাটাস একসাথে দেখা যায়।",
        calloutEn:
          "Transparency: Everyone can see the current month's collection progress (%) and member payment status.",
      },
      {
        badge: "Step 3 · Submit Deposit",
        titleBn: "মাসিক চাঁদা জমা দেওয়া",
        titleEn: "Submitting a Monthly Deposit",
        shortBn: "টাকা ও পেমেন্ট মাধ্যম নির্বাচন",
        shortEn: "Amount, Date & Payment Method",
        route: "/submit-deposit",
        pointsBn: [
          "টাকা পাঠানোর পর জমা দিন (Submit Deposit) পেজে গিয়ে Amount, Deposit Date এবং Payment Method (Bank Transfer, Cash, bKash, বা Nagad) নির্বাচন করুন।",
          "বিকাশ বা নগদে টাকা পাঠালে অবশ্যই ক্যাশ-আউট / ট্রান্সফার খরচসহ পাঠাতে হবে, যাতে সমিতির নিট জমা পূর্ণ থাকে।",
          "প্রয়োজনে নোটের ঘরে ব্যাংক শাখার নাম বা প্রেরকের নম্বর লিখে Submit Deposit for Approval চাপুন।",
        ],
        pointsEn: [
          "Open Submit Deposit and enter your Amount, Deposit Date, and Payment Method (Bank Transfer, Cash, bKash, or Nagad).",
          "When sending via bKash or Nagad, include the cash-out / transfer fee so the net society deposit remains full.",
          "Optionally add branch or sender details in the note field and tap Submit Deposit for Approval.",
        ],
        calloutTone: "danger",
        calloutBn:
          "সতর্কতা: অ্যাডমিন অনুমোদন করার পরেই জমাটি ভেরিফাইড ব্যালেন্সে যোগ হবে এবং আপনার মাসিক চাঁদা পরিশোধিত হিসেবে গণ্য হবে।",
        calloutEn:
          "Important: Deposits are only credited to the verified balance and monthly dues once approved.",
      },
      {
        badge: "Step 4 · Dues & Ledger",
        titleBn: "মাসিক চাঁদার হিসাব ও পূর্ণাঙ্গ লেজার দেখা",
        titleEn: "Contributions & Immutable Ledger",
        shortBn: "আমার চাঁদা ও লেনদেন ইতিহাস",
        shortEn: "My Contributions & Verified Ledger",
        route: "/contributions · /transactions",
        pointsBn: [
          "চাঁদা ও বকেয়া (Contributions) পেজে উপরে নিজের মোট পরিশোধিত, বাকি চাঁদা এবং বকেয়া মাস দেখতে পাবেন।",
          "আমার চাঁদা (My Contributions) পিল টগলে ক্লিক করে শুধু নিজের মাসিক রেকর্ড আলাদা করে দেখতে পারবেন।",
          "নির্দিষ্ট মাস ছাড়া অতিরিক্ত টাকা (Unallocated Credit) অনুমোদিত হয়ে থাকলে এখান থেকেই পছন্দের মাসে প্রয়োগ করতে পারবেন।",
          "লেনদেন (Transactions) পেজে তারিখ-ভিত্তিক সব জমা ও খরচের তালিকা দেখা যায় এবং যেকোনো লেনদেনে ট্যাপ করলে বিস্তারিত বিবরণ আসে।",
        ],
        pointsEn: [
          "Contributions shows your total paid, remaining due, and overdue months at the top.",
          "Use the My Contributions pill toggle to filter your own monthly obligation rows.",
          "If you have approved unallocated credit, you can apply it to any target month right from Contributions.",
          "Transactions lists all verified ledger inflows and expenses grouped by date — tap any row to open its detail sheet.",
        ],
        calloutTone: "info",
        calloutBn:
          "স্ট্যাটাস মানে: PAID = পরিশোধিত, PARTIAL = আংশিক জমা, PENDING = মাসের শেষ দিন বাকি আছে, OVERDUE = সময় পার হয়ে গেছে।",
        calloutEn:
          "Status guide: PAID = fully covered, PARTIAL = partially paid, PENDING = before month-end, OVERDUE = past due.",
      },
      {
        badge: "Step 5 · Profile & Mobile App",
        titleBn: "প্রোফাইল, থিম/ভাষা, লগআউট ও মোবাইল অ্যাপ (PWA)",
        titleEn: "Profile, Theme/Language & Mobile App (PWA)",
        shortBn: "প্রোফাইল সেটিংস ও হোম স্ক্রিন অ্যাপ",
        shortEn: "Preferences, Sign Out & Home Screen Install",
        route: "/profile",
        pointsBn: [
          "প্রোফাইল (Profile) পেজে নিজের নাম, ফোন নম্বর, ঠিকানা ও পাসওয়ার্ড পরিবর্তন করতে পারবেন।",
          "প্রোফাইল পেজের নিচের অ্যাপ সেটিংস ও অ্যাকাউন্ট কার্ড থেকে বাংলা/English ভাষা, লাইট/ডার্ক থিম এবং লগআউট পরিচালনা করা যায়।",
          "অ্যাপ ইনস্টল: Android Chrome-এ Install app / Add to Home Screen অথবা iPhone Safari-তে Share → Add to Home Screen দিলে Barakat লোগোসহ সরাসরি অ্যাপের মতো ওপেন হবে।",
        ],
        pointsEn: [
          "Update your full name, phone number, address, and password on the Profile page.",
          "Switch Bangla/English language, toggle Light/Dark mode, and sign out from the App Preferences & Account card on Profile.",
          "Install on phone: Use Add to Home Screen in Chrome (Android) or Safari Share menu (iOS) for a native app-like launch.",
        ],
        calloutTone: "info",
        calloutBn:
          "নিরাপদ PWA: নিরাপত্তার জন্য অ্যাপ কখনো আপনার ব্যালেন্স বা সেশন অফলাইনে ক্যাশ করে না — প্রতিবার লাইভ হিসাব দেখায়।",
        calloutEn:
          "Secure PWA: Live financial balances are never cached offline so figures are always accurate and verified.",
      },
    ],
  },

  admin: {
    labelBn: "অ্যাডমিন গাইড",
    labelEn: "Admin Guide",
    icon: Shield,
    steps: [
      {
        badge: "Step 1 · Admin Role",
        titleBn: "অ্যাডমিনিস্ট্রেশন রোলের ক্ষমতা ও সীমাবদ্ধতা",
        titleEn: "Administration Permissions & Boundaries",
        shortBn: "যাচাই, অনুমোদন ও খরচ — ডিলিট নিষিদ্ধ",
        shortEn: "Verify, Approve & Record — No Delete",
        route: "/admin/dashboard",
        pointsBn: [
          "অ্যাডমিন (ADMIN) সোসাইটির দৈনন্দিন আর্থিক যাচাই ও হিসাব পরিচালনার দায়িত্বে থাকেন (একাধিক অ্যাডমিন থাকতে পারেন)।",
          "যা পারবেন: মেম্বারদের জমা দেওয়া স্লিপ দেখা ও অনুমোদন/বাতিল করা, খরচ এন্ট্রি ও রিভার্স করা, ব্যাংক মিলানো, রিপোর্ট ডাউনলোড এবং মেম্বার তালিকা দেখা।",
          "যা পারবেন না: নতুন ইউজার তৈরি, মেম্বার Active/Inactive করা, কারও রোল বদলানো, সেটিংস এডিট করা বা কোনো রেকর্ড Delete করা।",
        ],
        pointsEn: [
          "Admins (ADMIN) oversee daily deposit verification and financial bookkeeping (multiple admins are supported).",
          "Allowed: View deposit proofs, approve/reject member deposits, post/reverse expenses, reconcile bank balances, and export reports.",
          "Restricted: Creating users, toggling member status/roles, editing society settings, or deleting any financial record.",
        ],
        calloutTone: "warning",
        calloutBn:
          "নিয়ম: অ্যাডমিন নিজে টাকা জমা দিলে সেই ডিপোজিট নিজে Approve বা Reject করতে পারবেন না — অন্য অ্যাডমিন বা Super Admin অনুমোদন করবেন।",
        calloutEn:
          "No Self-Approval: Admins cannot approve or reject their own deposits; another Admin or Super Admin must review them.",
      },
      {
        badge: "Step 2 · Deposit Approvals",
        titleBn: "ডিপোজিট স্লিপ যাচাই, অনুমোদন ও বাতিল",
        titleEn: "Verifying, Approving & Rejecting Deposits",
        shortBn: "স্লিপ যাচাই → অনুমোদন / বাতিল",
        shortEn: "Inspect Proof → Approve / Reject",
        route: "/admin/deposits",
        pointsBn: [
          "জমা অনুমোদন (Deposit Approvals) পেজে গেলে অপেক্ষমাণ সব জমার তালিকা দেখা যাবে।",
          "প্রথমে স্লিপ দেখুন (View Slip) বাটনে ক্লিক করে রসিদ যাচাই করুন (প্রতিটি স্লিপ দেখা অডিট লগে রেকর্ড হয়)।",
          "সব তথ্য ঠিক থাকলে অনুমোদন (Approve) চাপুন — সাথে সাথে মেম্বারের মাসিক চাঁদা PAID হবে ও সোসাইটির ব্যালেন্স বাড়বে।",
          "ভুল তথ্য বা অমিল থাকলে বাতিল (Reject) চাপুন এবং পরিষ্কার কারণ লিখে দিন।",
        ],
        pointsEn: [
          "Open Deposit Approvals to see all pending member submissions.",
          "Tap View Slip to inspect uploaded proof (every proof view is audit-logged).",
          "Tap Approve to credit the ledger and allocate to the member's contributions atomically.",
          "Tap Reject with a clear reason if the reference or amount does not match.",
        ],
        calloutTone: "info",
        calloutBn:
          "Atomic Security: দুই অ্যাডমিন একসাথে একই ডিপোজিটে Approve চাপলেও ডাটাবেজ রো-লক থাকার কারণে ডাবল ক্রেডিট কখনোই হবে না।",
        calloutEn:
          "Atomic Security: Row-level database locks prevent duplicate credits even if two admins click Approve simultaneously.",
      },
      {
        badge: "Step 3 · Expenses",
        titleBn: "সোসাইটির খরচ এন্ট্রি ও ভুল হলে Reverse করা",
        titleEn: "Recording & Reversing Society Expenses",
        shortBn: "খরচ পোস্ট ও রিভার্সাল",
        shortEn: "Post Expense with Receipt / Reversal",
        route: "/admin/expenses",
        pointsBn: [
          "খরচ ব্যবস্থাপনা (Expenses) পেজে Amount, Category, Date, বিবরণ এবং ঐচ্ছিক রসিদ আপলোড করে খরচ পোস্ট করুন।",
          "পোস্ট করা মাত্রই খরচটি ভেরিফাইড লেজার থেকে মাইনাস হবে এবং সকল মেম্বার স্বচ্ছতার জন্য দেখতে পাবে।",
          "কোনো খরচ ভুল এন্ট্রি হলে Delete করা যাবে না — ওই খরচের পাশে Reverse বাটনে ক্লিক করে কারণ লিখলে লেজারে একটি offsetting ক্রেডিট যোগ হয়ে হিসাব ঠিক হয়ে যাবে।",
        ],
        pointsEn: [
          "Enter Amount, Category, Date, Description, and optional receipt on Expenses to post an expense.",
          "Posted expenses immediately deduct from the verified balance and appear on the public ledger.",
          "Errors cannot be deleted — use Reverse with a reason to post an offsetting credit entry.",
        ],
        calloutTone: "warning",
        calloutBn:
          "অডিট নিয়ম: Reversal করলে পুরোনো এন্ট্রি মুছে যায় না; ভুল ও সংশোধন দুটোই রেকর্ডে থাকে।",
        calloutEn:
          "Audit Rule: Reversals preserve the original record alongside the correction for full auditability.",
      },
      {
        badge: "Step 4 · Reports & Audit",
        titleBn: "রিপোর্ট, ব্যাংক রিকনসিলিয়েশন ও অডিট লগ",
        titleEn: "Reports, Bank Reconciliation & Audit Logs",
        shortBn: "ক্যাশফ্লো, ব্যাংক মিলানো ও অডিট",
        shortEn: "Cashflow, Bank Match & Audit Logs",
        route: "/admin/reports · /admin/reconciliation · /admin/audit-logs",
        pointsBn: [
          "রিপোর্ট (Reports): প্রতি মাসের জমা বনাম খরচের গ্রাফ দেখুন এবং এক ক্লিকে CSV ডাউনলোড করুন।",
          "ব্যাংক মিলানো (Reconciliation): ব্যাংকের আসল স্টেটমেন্ট ব্যালেন্স বসিয়ে অ্যাপের Ledger Balance-এর সাথে পার্থক্য শূন্য (৳0) আছে কি না মিলিয়ে স্ন্যাপশট সেভ করুন।",
          "অডিট লগ (Audit Logs): কে কখন কী অনুমোদন, বাতিল, খরচ বা স্লিপ ভিউ করেছে তা সহজ বাংলা/ইংরেজি বিবরণসহ দেখুন।",
        ],
        pointsEn: [
          "Reports: View monthly deposits vs. expenses charts and export member compliance as CSV.",
          "Reconciliation: Compare your real bank statement balance against the ledger balance and save immutable snapshots.",
          "Audit Logs: Review human-readable activity logs for every approval, rejection, expense, and member change.",
        ],
        calloutTone: "info",
        calloutBn:
          "নিয়মিত অভ্যাস: প্রতি মাসের শেষে একবার Bank Reconciliation করলে ব্যাংকের টাকার সাথে অ্যাপের হিসাব ১০০% মিল থাকবে।",
        calloutEn:
          "Best Practice: Record a Bank Reconciliation snapshot at month-end to keep bank and ledger figures 100% aligned.",
      },
    ],
  },

  superadmin: {
    labelBn: "সুপার অ্যাডমিন গাইড",
    labelEn: "Super Admin Guide",
    icon: ShieldCheck,
    steps: [
      {
        badge: "Step 1 · Exclusive Control",
        titleBn: "একক সুপার অ্যাডমিন ক্ষমতা ও নিজের জমা অনুমোদন",
        titleEn: "Super Admin Governance & Self-Deposit Rule",
        shortBn: "একক সুপার অ্যাডমিন + অটো-অ্যাপ্রুভ",
        shortEn: "Single Super Admin + Self-Approval",
        route: "/admin/members · /admin/deposits",
        pointsBn: [
          "পুরো সোসাইটিতে ডাটাবেজ লেভেলে কঠোরভাবে একজনই SUPER_ADMIN থাকতে পারেন।",
          "অ্যাডমিনের সব কাজের পাশাপাশি শুধুমাত্র আপনিই নতুন ইউজার তৈরি, ইনভাইট, অ্যাক্টিভ/ডিঅ্যাক্টিভ, ADMIN নিয়োগ, কমিটি পদবি নির্ধারণ, পাসওয়ার্ড রিসেট এবং সেটিংস পরিবর্তন করতে পারবেন।",
          "সদস্যের পক্ষে জমা এন্ট্রি: ইন্টারনেট বা স্মার্টফোন না থাকা যেকোনো সক্রিয় সদস্যের (নিজেরসহ) পক্ষে জমা এন্ট্রি দিলে তা সাথে সাথেই অনুমোদিত হয়ে লেজারে যুক্ত হয়।",
        ],
        pointsEn: [
          "Enforced at the database level, there is strictly one SUPER_ADMIN per society.",
          "Only the Super Admin can create/invite users, toggle active status, promote/demote ADMINs, assign committee roles, reset passwords, and edit settings.",
          "Proxy Deposit Entry: Super Admin can record deposits on behalf of any active member (including themselves) with instant approval.",
        ],
        calloutTone: "info",
        calloutBn:
          "গুরুত্বপূর্ণ: অ্যাডমিনদের নিজের জমা নিজে অনুমোদন করা নিষিদ্ধ থাকলেও, একমাত্র Super Admin নিজের জমা এন্ট্রি ও অনুমোদন করতে পারেন।",
        calloutEn:
          "Note: While regular Admins cannot self-approve, the Super Admin is authorized to record and approve their own deposits.",
      },
      {
        badge: "Step 2 · Member Creation",
        titleBn: "নতুন মেম্বার/অ্যাডমিন তৈরি ও তথ্য এডিট",
        titleEn: "Dual Member Onboarding & Management",
        shortBn: "ইউজারনেম/ইনভাইট ও সদস্য এডিট",
        shortEn: "Username+Password / Invite + Edit",
        route: "/admin/members",
        pointsBn: [
          "ট্যাব ১ — ইউজারনেম ও পাসওয়ার্ড: নাম, ইউজারনেম (যেমন karim_01) এবং কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিয়ে সাথে সাথে Active অ্যাকাউন্ট বানিয়ে দিন (ইমেইল ঐচ্ছিক)।",
          "ট্যাব ২ — ইমেইল আমন্ত্রণ: ইমেইল দিলে সিস্টেম ইনভাইট লিংক পাঠাবে; মেম্বার লিংকে ক্লিক করে পাসওয়ার্ড সেট করলে অ্যাক্টিভ হবে।",
          "প্রতিটি সদস্যের ডান পাশের ⋮ মেনু থেকে তথ্য এডিট (নাম, ফোন, ঠিকানা), পাসওয়ার্ড রিসেট, রোল পরিবর্তন এবং অ্যাক্টিভ/ডিঅ্যাক্টিভ করতে পারবেন।",
        ],
        pointsEn: [
          "Tab 1 — Username & Password: Create an immediately active account with a username and 6+ char password (email optional).",
          "Tab 2 — Email Invite: Send an invitation link so the member sets their own password.",
          "Use the ⋮ menu on any member row to edit details (name, phone, address), reset password, change role, or toggle status.",
        ],
        calloutTone: "info",
        calloutBn:
          "ইউজারনেম লগইন সুবিধা: যেসব সদস্যের ইমেইল নেই, তাদের সরাসরি Username + Password দিয়ে দিলেই মুহূর্তে লগইন করতে পারবে।",
        calloutEn:
          "Username Login: Members without email addresses can sign in immediately using their assigned username and password.",
      },
      {
        badge: "Step 3 · Settings & Keepalive",
        titleBn: "সোসাইটি সেটিংস ও সিস্টেম সচল রাখা",
        titleEn: "Society Settings & Health Keepalive",
        shortBn: "মাসিক চাঁদা, শেষ দিন ও হেলথ এন্ডপয়েন্ট",
        shortEn: "Monthly Rule, Due Day & Keepalive",
        route: "/admin/settings · /api/health",
        pointsBn: [
          "সেটিংস (Settings): শুধুমাত্র Super Admin সোসাইটির নাম, মাসিক চাঁদার পরিমাণ (ডিফল্ট ৳5,000) এবং মাসিক জমার শেষ দিন (ডিফল্ট ২০ তারিখ) পরিবর্তন করতে পারবেন।",
          "হেলথ এন্ডপয়েন্ট: /api/health এন্ডপয়েন্ট ও GitHub Actions Keepalive নিয়মিত ডাটাবেজ সচল রাখে।",
        ],
        pointsEn: [
          "Settings: Only Super Admin can update the society name, monthly contribution amount (default ৳5,000), and monthly due day (default 20th).",
          "Health Endpoint: /api/health and scheduled keepalive pings keep the Supabase database active.",
        ],
        calloutTone: "info",
        calloutBn:
          "অডিট সুরক্ষা: সেটিংসের প্রতিটি পরিবর্তন স্বয়ংক্রিয়ভাবে অডিট লগে সংরক্ষিত হয়।",
        calloutEn:
          "Audit Protection: Every settings update is automatically recorded in the immutable audit log.",
      },
    ],
  },
};

export function UserGuideView() {
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const [role, setRole] = React.useState<RoleKey>("member");
  const [stepIndex, setStepIndex] = React.useState(0);
  const [showAll, setShowAll] = React.useState(false);
  const stepRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  React.useEffect(() => {
    if (showAll) return;
    const activeEl = stepRefs.current[stepIndex];
    if (activeEl) {
      activeEl.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [stepIndex, role, showAll]);

  const activeGuide = GUIDES[role];
  const steps = activeGuide.steps;
  const activeStep = steps[stepIndex] ?? steps[0]!;
  const progressPercent = Math.round(((stepIndex + 1) / steps.length) * 100);

  function handleRoleChange(nextRole: RoleKey) {
    setRole(nextRole);
    setStepIndex(0);
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8F9FC] dark:bg-[#0B0E14]">
      {/* Desktop Landing-Style Navbar */}
      <PublicNavbar activePath="/user-guide" className="hidden md:block" />

      {/* Mobile Royal Indigo Top Header */}
      <header className="relative bg-[#2E2A85] px-4 pt-4 pb-12 text-white sm:px-6 md:hidden dark:bg-gradient-to-b dark:from-[#1A1747] dark:to-[#131137]">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{isBn ? "হোম পেজ" : "Back to Home"}</span>
            </Link>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 ring-2 ring-white/30">
                <Image
                  src="/logo.png"
                  alt="Barakat Welfare Society"
                  width={48}
                  height={48}
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-100">
                  <BookOpen className="h-3 w-3" />
                  <span>{isBn ? "ব্যবহারবিধি ও ইউজার ম্যানুয়াল" : "Interactive User Manual"}</span>
                </div>
                <h1 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
                  {isBn
                    ? "বারাকাত ওয়েলফেয়ার সোসাইটি গাইড"
                    : "Barakat Welfare Society Guide"}
                </h1>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Curved Sheet Content (mobile) / Clean Container (desktop) */}
      <main className="relative z-10 -mt-6 rounded-t-[28px] bg-[#F8F9FC] px-4 pt-6 pb-14 sm:px-6 md:mt-0 md:rounded-none md:pt-8 lg:px-8 dark:bg-[#0B0E14]">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="hidden md:block">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEEDFB] px-3 py-1 text-xs font-semibold text-[#2E2A85] ring-1 ring-[#2E2A85]/10 dark:bg-[#4F46E5]/15 dark:text-[#A5B4FC] dark:ring-[#4F46E5]/30">
              <BookOpen className="h-3.5 w-3.5" />
              <span>{isBn ? "ব্যবহারবিধি ও ইউজার ম্যানুয়াল" : "Interactive User Manual"}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {isBn
                ? "বারাকাত ওয়েলফেয়ার সোসাইটি গাইড"
                : "Barakat Welfare Society Guide"}
            </h1>
          </div>
          {/* Role Switcher & View Toggle */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid w-full grid-cols-3 gap-1 rounded-full bg-slate-100 p-1 sm:inline-flex sm:w-auto dark:border dark:border-[#1F2937] dark:bg-[#0F131C]">
              {(["member", "admin", "superadmin"] as const).map((key) => {
                const info = GUIDES[key];
                const Icon = info.icon;
                const isActive = role === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleRoleChange(key)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2 py-2 text-[11.5px] font-semibold transition-all sm:px-4 sm:text-[12.5px] ${
                      isActive
                        ? "bg-[#2E2A85] text-white shadow-sm dark:bg-[#4F46E5] dark:shadow-[0_0_18px_-4px_rgba(79,70,229,0.8)]"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{isBn ? info.labelBn : info.labelEn}</span>
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="soft"
              size="sm"
              pill
              onClick={() => setShowAll((prev) => !prev)}
            >
              {showAll ? (
                <>
                  <Layers className="h-3.5 w-3.5" />
                  <span>{isBn ? "ধাপে ধাপে দেখুন" : "Step-by-Step View"}</span>
                </>
              ) : (
                <>
                  <LayoutList className="h-3.5 w-3.5" />
                  <span>{isBn ? "সব ধাপ একসাথে" : "View All Steps"}</span>
                </>
              )}
            </Button>
          </div>

          {showAll ? (
            <div className="space-y-4">
              {steps.map((step, idx) => (
                <Card key={step.badge}>
                  <CardContent className="space-y-4 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="brand">{step.badge}</Badge>
                      <span className="max-w-full break-all rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 dark:bg-[#0F131C] dark:text-slate-300">
                        {step.route}
                      </span>
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                        {idx + 1}. {isBn ? step.titleBn : step.titleEn}
                      </h2>
                    </div>
                    <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                      {(isBn ? step.pointsBn : step.pointsEn).map((pt) => (
                        <li key={pt} className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E2A85] dark:text-[#A5B4FC]" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                    <div
                      className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                        step.calloutTone === "danger"
                          ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
                          : step.calloutTone === "warning"
                          ? "border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
                          : "border-[#2E2A85]/15 bg-[#F1F0FB] text-[#2E2A85] dark:border-[#4F46E5]/30 dark:bg-[#4F46E5]/10 dark:text-[#C7D2FE]"
                      }`}
                    >
                      {isBn ? step.calloutBn : step.calloutEn}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Step List Sidebar */}
              <div className="min-w-0 lg:col-span-4">
                <Card>
                  <CardContent className="p-3">
                    <p className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {isBn ? activeGuide.labelBn : activeGuide.labelEn}
                    </p>
                    <div className="flex w-full gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
                      {steps.map((step, idx) => {
                        const isCurrent = idx === stepIndex;
                        return (
                          <button
                            key={step.badge}
                            ref={(el) => {
                              stepRefs.current[idx] = el;
                            }}
                            type="button"
                            onClick={() => setStepIndex(idx)}
                            className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left transition-all lg:w-full ${
                              isCurrent
                                ? "bg-[#2E2A85] text-white shadow-sm dark:bg-[#4F46E5]"
                                : "bg-transparent text-slate-700 hover:bg-[#F1F0FB] dark:text-slate-300 dark:hover:bg-[#1B2130]"
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                isCurrent
                                  ? "bg-white/20 text-white"
                                  : "bg-[#EEEDFB] text-[#2E2A85] dark:bg-[#1B2130] dark:text-[#A5B4FC]"
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold">
                                {isBn ? step.shortBn : step.shortEn}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Active Step Card */}
              <div className="min-w-0 space-y-4 lg:col-span-8">
                <Card>
                  <CardContent className="space-y-5 p-4 sm:p-6">
                    {/* Progress bar */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#2E2A85] dark:text-[#A5B4FC]">
                          {isBn ? activeGuide.labelBn : activeGuide.labelEn} ·{" "}
                          {isBn
                            ? `ধাপ ${stepIndex + 1}/${steps.length}`
                            : `Step ${stepIndex + 1} of ${steps.length}`}
                        </span>
                        <span className="max-w-full break-all rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] text-slate-600 dark:bg-[#0F131C] dark:text-slate-300">
                          {activeStep.route}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#1F2937]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <Badge tone="brand">{activeStep.badge}</Badge>
                      <h2 className="mt-2.5 text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
                        {isBn ? activeStep.titleBn : activeStep.titleEn}
                      </h2>
                    </div>

                    <ul className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {(isBn ? activeStep.pointsBn : activeStep.pointsEn).map(
                        (pt) => (
                          <li key={pt} className="flex items-start gap-2.5">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E2A85] dark:text-[#A5B4FC]" />
                            <span>{pt}</span>
                          </li>
                        )
                      )}
                    </ul>

                    <div
                      className={`rounded-2xl border p-4 text-xs leading-relaxed sm:text-sm ${
                        activeStep.calloutTone === "danger"
                          ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
                          : activeStep.calloutTone === "warning"
                          ? "border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
                          : "border-[#2E2A85]/15 bg-[#F1F0FB] text-[#2E2A85] dark:border-[#4F46E5]/30 dark:bg-[#4F46E5]/10 dark:text-[#C7D2FE]"
                      }`}
                    >
                      {isBn ? activeStep.calloutBn : activeStep.calloutEn}
                    </div>

                    {/* Step Navigation */}
                    <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-[#1F2937]">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        pill
                        disabled={stepIndex === 0}
                        onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        <span>{isBn ? "পূর্ববর্তী" : "Previous"}</span>
                      </Button>

                      {stepIndex < steps.length - 1 ? (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          pill
                          onClick={() =>
                            setStepIndex((i) => Math.min(steps.length - 1, i + 1))
                          }
                        >
                          <span>{isBn ? "পরবর্তী ধাপ" : "Next Step"}</span>
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Link
                          href="/login"
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#2E2A85] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#25217A] dark:bg-[#4F46E5] dark:hover:bg-[#5B53F0]"
                        >
                          <span>{isBn ? "পোর্টালে লগইন করুন" : "Go to Login"}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
