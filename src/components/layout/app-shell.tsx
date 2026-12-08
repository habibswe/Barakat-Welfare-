"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  CalendarCheck,
  CheckSquare,
  DatabaseBackup,
  FileBarChart,
  FileText,
  History,
  Landmark,
  LayoutDashboard,
  Menu,
  PlusCircle,
  Receipt,
  Settings,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { translateRoleLabel } from "@/lib/i18n/labels";
import {
  formatCommitteeRoleLabel,
  isAdminRole,
  type CommitteeRole,
  type MemberRole,
} from "@/types/domain";

interface NavItem {
  href: string;
  labelEn: string;
  labelBn: string;
  shortEn?: string;
  shortBn?: string;
  icon: React.ComponentType<{ className?: string }>;
  superAdminOnly?: boolean;
}

const MEMBER_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", labelEn: "Dashboard", labelBn: "ড্যাশবোর্ড", shortEn: "Home", shortBn: "হোম", icon: LayoutDashboard },
  { href: "/contributions", labelEn: "Contributions", labelBn: "চাঁদা ও বকেয়া", shortEn: "Dues", shortBn: "চাঁদা", icon: CalendarCheck },
  { href: "/transactions", labelEn: "Transactions", labelBn: "লেনদেন", shortEn: "Ledger", shortBn: "লেনদেন", icon: ArrowLeftRight },
  { href: "/statement", labelEn: "Statement", labelBn: "মাসিক হিসাব", shortEn: "Statement", shortBn: "হিসাব", icon: FileText },
  { href: "/submit-deposit", labelEn: "Submit Deposit", labelBn: "জমা দিন", shortEn: "Deposit", shortBn: "জমা", icon: PlusCircle },
  { href: "/profile", labelEn: "Profile", labelBn: "প্রোফাইল", shortEn: "Profile", shortBn: "প্রোফাইল", icon: User },
];

const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/admin/dashboard", labelEn: "Admin Overview", labelBn: "অ্যাডমিন ওভারভিউ", shortEn: "Admin", shortBn: "অ্যাডমিন", icon: ShieldCheck },
  { href: "/admin/deposits", labelEn: "Deposit Approvals", labelBn: "জমা অনুমোদন", shortEn: "Approvals", shortBn: "অনুমোদন", icon: CheckSquare },
  { href: "/admin/expenses", labelEn: "Expenses", labelBn: "খরচ ব্যবস্থাপনা", shortEn: "Expenses", shortBn: "খরচ", icon: Receipt },
  { href: "/admin/members", labelEn: "Members", labelBn: "সদস্য তালিকা", shortEn: "Members", shortBn: "সদস্য", icon: Users },
  { href: "/admin/reports", labelEn: "Reports", labelBn: "রিপোর্ট", icon: FileBarChart },
  { href: "/admin/reconciliation", labelEn: "Reconciliation", labelBn: "ব্যাংক মিলানো", icon: Landmark },
  { href: "/admin/audit-logs", labelEn: "Audit Logs", labelBn: "অডিট লগ", icon: History },
  { href: "/admin/settings", labelEn: "Settings", labelBn: "সেটিংস", icon: Settings },
  { href: "/admin/backup", labelEn: "Backup & Restore", labelBn: "ব্যাকআপ ও রিস্টোর", icon: DatabaseBackup, superAdminOnly: true },
];

export function AppShell({
  groupName,
  userName,
  userEmail,
  role,
  committeeRole = "MEMBER",
  portal = "member",
  children,
}: {
  groupName: string;
  userName: string;
  userEmail: string;
  role: MemberRole;
  committeeRole?: CommitteeRole;
  portal?: "member" | "admin";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { lang } = usePreferences();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const adminAccess = isAdminRole(role);
  const isAdminPortal = adminAccess && portal === "admin";
  const roleLabel = translateRoleLabel(role, lang);
  const displayRoleLabel =
    committeeRole !== "MEMBER"
      ? formatCommitteeRoleLabel(committeeRole, lang)
      : roleLabel;
  const displayGroupName =
    lang === "bn" && groupName === "Barakat Welfare Society"
      ? "বারাকাত ওয়েলফেয়ার সোসাইটি"
      : groupName;

  const mobileBottomItems: NavItem[] = isAdminPortal
    ? [
        ADMIN_NAV_ITEMS[0]!,
        ADMIN_NAV_ITEMS[1]!,
        ADMIN_NAV_ITEMS[2]!,
        ADMIN_NAV_ITEMS[3]!,
      ]
    : [
        MEMBER_NAV_ITEMS[0]!,
        MEMBER_NAV_ITEMS[1]!,
        MEMBER_NAV_ITEMS[2]!,
        MEMBER_NAV_ITEMS[5]!,
      ];

  function renderNavLinks(items: NavItem[]) {
    return items
      .filter((item) => !item.superAdminOnly || role === "SUPER_ADMIN")
      .map((item) => {
      const Icon = item.icon;
      const isActive =
        pathname === item.href || pathname.startsWith(`${item.href}/`);
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setMobileMenuOpen(false)}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
            isActive
              ? "bg-white text-[#332A92] font-semibold shadow-sm dark:bg-indigo-600 dark:text-white"
              : "text-indigo-100/90 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Icon
            className={`h-4 w-4 shrink-0 ${
              isActive
                ? "text-[#332A92] dark:text-white"
                : "text-indigo-200/80"
            }`}
          />
          <span>{lang === "bn" ? item.labelBn : item.labelEn}</span>
        </Link>
      );
    });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#0A3288] via-[#232B8D] to-[#332A92] text-white dark:from-slate-950 dark:via-indigo-950 dark:to-slate-900">
      <div className="flex items-center gap-2.5 border-b border-white/15 px-4 py-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 ring-2 ring-white/25">
          <Image
            src="/logo.png"
            alt={displayGroupName}
            width={40}
            height={40}
            className="h-full w-full object-contain"
            priority
          />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">
            {displayGroupName}
          </p>
          <p className="text-xs font-medium text-indigo-200">
            {displayRoleLabel}
          </p>
        </div>
      </div>

      <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Primary">
        {isAdminPortal ? (
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-indigo-200/75">
              {role === "SUPER_ADMIN"
                ? lang === "bn"
                  ? "সুপার অ্যাডমিন কন্ট্রোল"
                  : "Super Admin Controls"
                : lang === "bn"
                ? "অ্যাডমিনিস্ট্রেশন"
                : "Administration"}
            </p>
            <div className="space-y-1">{renderNavLinks(ADMIN_NAV_ITEMS)}</div>
          </div>
        ) : (
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-indigo-200/75">
              {lang === "bn" ? "সোসাইটি খাতা" : "Society Ledger"}
            </p>
            <div className="space-y-1">{renderNavLinks(MEMBER_NAV_ITEMS)}</div>
          </div>
        )}
      </nav>

      <div className="space-y-2 border-t border-white/15 p-3">
        {adminAccess ? (
          <Link
            href={isAdminPortal ? "/dashboard" : "/admin/dashboard"}
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/15 px-3 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/25"
          >
            <span>
              {isAdminPortal
                ? lang === "bn"
                  ? "আমার পোর্টালে ফিরুন"
                  : "Switch to Member Portal"
                : lang === "bn"
                ? "অ্যাডমিন পোর্টালে যান"
                : "Switch to Admin Portal"}
            </span>
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        ) : null}
        <Link
          href="/profile"
          onClick={() => setMobileMenuOpen(false)}
          className="block rounded-xl bg-white/10 px-3 py-2.5 transition-colors hover:bg-white/20"
        >
          <p className="truncate text-xs font-semibold text-white">
            {userName}
          </p>
          <p className="truncate text-xs text-indigo-200">
            {userEmail.endsWith("@member.barakat.local") ? displayRoleLabel : userEmail}
          </p>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8F9FE] dark:bg-slate-950">
      {/* iBank Royal Indigo Mobile App Header */}
      <header className="relative z-20 flex items-center justify-between bg-[#332A92] px-4 pt-3.5 pb-8 text-white lg:hidden print:hidden dark:bg-indigo-950">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/profile"
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 ring-2 ring-white/35 transition-transform active:scale-95"
            aria-label={displayGroupName}
          >
            <Image
              src="/logo.png"
              alt={displayGroupName}
              width={44}
              height={44}
              className="h-full w-full rounded-full object-contain"
              priority
            />
          </Link>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {lang === "bn" ? `স্বাগতম, ${userName}` : `Hi, ${userName}`}
            </p>
            <p className="truncate text-[11px] font-medium text-indigo-100/90">
              {displayGroupName} · {displayRoleLabel}
            </p>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 h-full w-72 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="lg:flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-64 lg:flex-col lg:shadow-lg lg:shadow-[#332A92]/15 print:hidden">
          {sidebarContent}
        </aside>

        {/* Main Content Sheet */}
        <div className="relative z-30 -mt-5 flex-1 rounded-t-[28px] bg-[#F8F9FE] lg:z-auto lg:mt-0 lg:ml-64 lg:rounded-none lg:bg-transparent print:mt-0 print:ml-0 print:rounded-none print:bg-white dark:bg-slate-950">
          <main className="mx-auto max-w-7xl px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-6 lg:pb-8 print:max-w-none print:p-0">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Native Pill Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-100 bg-white/95 px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_-4px_rgba(54,41,183,0.08)] backdrop-blur-md lg:hidden print:hidden dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-none"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-1">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const shortText =
              lang === "bn"
                ? item.shortBn ?? item.labelBn
                : item.shortEn ?? item.labelEn;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                  isActive
                    ? "bg-[#332A92] text-white shadow-sm shadow-[#332A92]/25 dark:bg-indigo-600"
                    : "text-slate-500 hover:bg-[#F2F1F9] hover:text-[#332A92] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {isActive ? (
                  <span className="truncate">{shortText}</span>
                ) : (
                  <span className="sr-only sm:not-sr-only truncate">{shortText}</span>
                )}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label={lang === "bn" ? "আরও মেনু" : "More menu"}
            className="flex min-h-10 items-center justify-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-slate-500 transition-all hover:bg-[#F2F1F9] hover:text-[#332A92] active:scale-95 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <Menu className="h-4 w-4 shrink-0" />
            <span className="sr-only">{lang === "bn" ? "আরও" : "More"}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
