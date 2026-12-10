"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  DatabaseBackup,
  FileBarChart,
  FileText,
  History,
  Home,
  Landmark,
  LogOut,
  Menu,
  Moon,
  Plus,
  Receipt,
  Settings,
  ShieldCheck,
  Sun,
  User,
  Users,
} from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { NotificationsDrawer } from "@/components/features/notifications/notifications-drawer";
import { usePreferences } from "@/components/providers/preferences-provider";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { translateRoleLabel } from "@/lib/i18n/labels";
import type { NotificationItem } from "@/lib/queries/notifications";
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
  {
    href: "/dashboard",
    labelEn: "Home",
    labelBn: "হোম",
    shortEn: "Home",
    shortBn: "হোম",
    icon: Home,
  },
  {
    href: "/contributions",
    labelEn: "Dues & Arrears",
    labelBn: "চাঁদা ও বকেয়া",
    shortEn: "Dues",
    shortBn: "চাঁদা",
    icon: CalendarCheck,
  },
  {
    href: "/transactions",
    labelEn: "Ledger",
    labelBn: "লেনদেন",
    shortEn: "Ledger",
    shortBn: "লেনদেন",
    icon: ArrowLeftRight,
  },
  {
    href: "/statement",
    labelEn: "Statement",
    labelBn: "স্টেটমেন্ট",
    shortEn: "Statement",
    shortBn: "স্টেটমেন্ট",
    icon: FileText,
  },
  {
    href: "/profile",
    labelEn: "Profile",
    labelBn: "প্রোফাইল",
    shortEn: "Profile",
    shortBn: "প্রোফাইল",
    icon: User,
  },
  {
    href: "/constitution",
    labelEn: "Policies",
    labelBn: "নীতিমালা",
    shortEn: "Policies",
    shortBn: "নীতিমালা",
    icon: BookOpen,
  },
];

const ADMIN_NAV_ITEMS: NavItem[] = [
  {
    href: "/admin/dashboard",
    labelEn: "Admin Overview",
    labelBn: "অ্যাডমিন ওভারভিউ",
    shortEn: "Overview",
    shortBn: "ওভারভিউ",
    icon: ShieldCheck,
  },
  {
    href: "/admin/deposits",
    labelEn: "Deposit Approval",
    labelBn: "জমা অনুমোদন",
    shortEn: "Approvals",
    shortBn: "অনুমোদন",
    icon: CheckSquare,
  },
  {
    href: "/admin/expenses",
    labelEn: "Expense Management",
    labelBn: "খরচ ব্যবস্থাপনা",
    shortEn: "Expenses",
    shortBn: "খরচ",
    icon: Receipt,
  },
  {
    href: "/admin/members",
    labelEn: "Member Directory",
    labelBn: "সদস্য তালিকা",
    shortEn: "Members",
    shortBn: "সদস্য",
    icon: Users,
  },
  {
    href: "/admin/reports",
    labelEn: "Reports",
    labelBn: "রিপোর্ট",
    shortEn: "Reports",
    shortBn: "রিপোর্ট",
    icon: FileBarChart,
  },
  {
    href: "/admin/reconciliation",
    labelEn: "Bank Reconciliation",
    labelBn: "ব্যাংক মিলানো",
    shortEn: "Bank",
    shortBn: "ব্যাংক",
    icon: Landmark,
  },
  {
    href: "/admin/audit-logs",
    labelEn: "Audit Log",
    labelBn: "অডিট লগ",
    shortEn: "Audit",
    shortBn: "অডিট",
    icon: History,
  },
  {
    href: "/admin/settings",
    labelEn: "Settings",
    labelBn: "সেটিংস",
    shortEn: "Settings",
    shortBn: "সেটিংস",
    icon: Settings,
    superAdminOnly: true,
  },
  {
    href: "/admin/backup",
    labelEn: "Backup & Restore",
    labelBn: "ব্যাকআপ ও রিস্টোর",
    shortEn: "Backup",
    shortBn: "ব্যাকআপ",
    icon: DatabaseBackup,
    superAdminOnly: true,
  },
];

function resolvePageTitle(
  pathname: string,
  lang: "bn" | "en",
  isAdminPortal: boolean
): string {
  if (pathname === "/submit-deposit") {
    return lang === "bn" ? "ডিপোজিট" : "Deposit";
  }
  const source = isAdminPortal ? ADMIN_NAV_ITEMS : MEMBER_NAV_ITEMS;
  const match = source.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  if (match) {
    return lang === "bn" ? match.labelBn : match.labelEn;
  }
  return isAdminPortal
    ? lang === "bn"
      ? "অ্যাডমিন পোর্টাল"
      : "Admin Portal"
    : lang === "bn"
      ? "বারাকাত পোর্টাল"
      : "Barakat Portal";
}

export function AppShell({
  groupName,
  userName,
  userEmail,
  role,
  committeeRole = "MEMBER",
  portal = "member",
  notifications = [],
  children,
}: {
  groupName: string;
  userName: string;
  userEmail: string;
  role: MemberRole;
  committeeRole?: CommitteeRole;
  portal?: "member" | "admin";
  notifications?: NotificationItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { lang, setLang, theme, toggleTheme } = usePreferences();
  const isBn = lang === "bn";
  const isDark = theme === "dark";

  const [moreSheetOpen, setMoreSheetOpen] = React.useState(false);
  const [notesOpen, setNotesOpen] = React.useState(false);
  const [readIds, setReadIds] = React.useState<Set<string>>(() => new Set());
  const [markedAllRead, setMarkedAllRead] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const effectiveNotifications = React.useMemo(
    () =>
      notifications.map((item) => ({
        ...item,
        isRead: item.isRead || markedAllRead || readIds.has(item.id),
      })),
    [notifications, markedAllRead, readIds]
  );

  const hasUnread = effectiveNotifications.some((n) => !n.isRead);

  const adminAccess = isAdminRole(role);
  const isAdminPortal = adminAccess && portal === "admin";
  const roleLabel = translateRoleLabel(role, lang);
  const displayRoleLabel =
    committeeRole !== "MEMBER"
      ? formatCommitteeRoleLabel(committeeRole, lang)
      : roleLabel;
  const displayGroupName =
    isBn && groupName === "Barakat Welfare Society"
      ? "বারাকাত ওয়েলফেয়ার সোসাইটি"
      : groupName;

  const pageTitle = resolvePageTitle(pathname, lang, isAdminPortal);

  const visibleNavItems = (isAdminPortal ? ADMIN_NAV_ITEMS : MEMBER_NAV_ITEMS).filter(
    (item) => !item.superAdminOnly || role === "SUPER_ADMIN"
  );

  // 5-slot mobile docked navigation matching prototype
  const memberPrimaryMobileTabs: NavItem[] = [
    MEMBER_NAV_ITEMS[0]!, // Home (/dashboard)
    MEMBER_NAV_ITEMS[1]!, // Dues (/contributions)
    {
      href: "/submit-deposit",
      labelEn: "Submit Deposit",
      labelBn: "জমা দিন",
      shortEn: "Deposit",
      shortBn: "জমা দিন",
      icon: Plus,
    },
    MEMBER_NAV_ITEMS[3]!, // Statement (/statement)
  ];

  const memberSecondaryItems: NavItem[] = [
    MEMBER_NAV_ITEMS[2]!, // Ledger (/transactions)
    MEMBER_NAV_ITEMS[4]!, // Profile (/profile)
    MEMBER_NAV_ITEMS[5]!, // Policies (/constitution)
    {
      href: "/user-guide",
      labelEn: "User Guide",
      labelBn: "ইউজার গাইড",
      shortEn: "Guide",
      shortBn: "গাইড",
      icon: BookOpen,
    },
  ];

  const isMemberSecondaryActive =
    !isAdminPortal &&
    memberSecondaryItems.some(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    );

  const adminPrimaryMobileTabs: NavItem[] = [
    ADMIN_NAV_ITEMS[0]!, // Overview
    ADMIN_NAV_ITEMS[1]!, // Approvals
    ADMIN_NAV_ITEMS[2]!, // Expenses
    ADMIN_NAV_ITEMS[3]!, // Members
  ];

  const adminSecondaryItems = visibleNavItems.slice(4);
  const isAdminSecondaryActive =
    isAdminPortal &&
    adminSecondaryItems.some(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    );

  const mobilePrimaryTabs = isAdminPortal
    ? adminPrimaryMobileTabs
    : memberPrimaryMobileTabs;
  const mobileSecondaryItems = isAdminPortal
    ? adminSecondaryItems
    : memberSecondaryItems;
  const isMobileSecondaryActive = isAdminPortal
    ? isAdminSecondaryActive
    : isMemberSecondaryActive;

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await signOutAction();
    } finally {
      setLoggingOut(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#2E2A85] to-[#1E1B4B] p-4 text-white dark:from-[#1E1B4B] dark:to-[#0F131C]">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-1 pt-1 pb-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 ring-2 ring-white/25">
          <Image
            src="/logo.png"
            alt={displayGroupName}
            width={40}
            height={40}
            className="h-full w-full rounded-full object-contain"
            priority
          />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[14px] font-bold leading-tight text-white">
            {isBn ? "বারাকাত" : "Barakat"}
          </p>
          <p className="truncate text-[11.5px] leading-tight text-indigo-100/75">
            {isBn ? "ওয়েলফেয়ার সোসাইটি" : "Welfare Society"}
          </p>
        </div>
      </div>

      {/* Prominent Top White Pill CTA */}
      <Link
        href={isAdminPortal ? "/admin/deposits" : "/submit-deposit"}
        className="mb-4 flex h-11 items-center justify-center gap-2 rounded-full bg-white text-[14px] font-bold text-[#2E2A85] shadow-lg transition hover:bg-indigo-50 active:scale-95"
      >
        <Plus className="h-4 w-4 stroke-[2.5]" />
        <span>
          {isAdminPortal
            ? isBn
              ? "জমা অনুমোদন"
              : "Review deposits"
            : isBn
              ? "জমা দিন"
              : "New deposit"}
        </span>
      </Link>

      {/* Navigation Links */}
      <nav className="no-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto" aria-label="Primary">
        {(isAdminPortal
          ? visibleNavItems.filter((item) => item.href !== "/admin/deposits")
          : visibleNavItems
        ).map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex h-11 w-full items-center gap-3 rounded-xl px-3.5 text-[14px] font-semibold transition ${
                isActive
                  ? "bg-white/15 text-white shadow-2xs"
                  : "text-indigo-100/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">
                {isBn ? item.labelBn : item.labelEn}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Footer Controls */}
      <div className="mt-4 space-y-3 pt-2">
        {adminAccess ? (
          <Link
            href={isAdminPortal ? "/dashboard" : "/admin"}
            className="flex h-10 items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <span className="truncate">
              {isAdminPortal
                ? isBn
                  ? "পোর্টাল পরিবর্তন (সদস্য)"
                  : "Switch to Member Portal"
                : isBn
                  ? "পোর্টাল পরিবর্তন (অ্যাডমিন)"
                  : "Switch to Admin Portal"}
            </span>
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        ) : null}

        {/* Member Card with Quick Logout */}
        <div className="flex items-center gap-2.5 rounded-2xl bg-white/10 p-2.5">
          <Link href="/profile" className="shrink-0">
            <MemberAvatar
              name={userName}
              seed={userEmail}
              sizeClass="h-9 w-9 text-[12px]"
            />
          </Link>
          <Link href="/profile" className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-bold text-white">
              {userName}
            </p>
            <p className="truncate text-[11px] text-indigo-100/70">
              {displayRoleLabel}
            </p>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label={isBn ? "লগআউট" : "Log out"}
            title={isBn ? "লগআউট" : "Log out"}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-indigo-100/80 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8F9FC] text-slate-900 dark:bg-[#0B0E14] dark:text-slate-100">
      {/* Mobile Indigo Curved Top Header (< 1024px) */}
      <header className="relative z-20 flex items-center gap-3 bg-[#2E2A85] px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-6 text-white lg:hidden print:hidden dark:bg-gradient-to-b dark:from-[#1A1747] dark:to-[#131137]">
        <Link
          href="/profile"
          className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 ring-2 ring-white/30 transition-transform active:scale-95"
          aria-label={displayGroupName}
        >
          <Image
            src="/logo.png"
            alt={displayGroupName}
            width={40}
            height={40}
            className="h-full w-full rounded-full object-contain"
            priority
          />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold text-white">
            {isBn ? `স্বাগতম, ${userName}` : `Welcome, ${userName}`}
          </p>
          <p className="truncate text-[11.5px] text-indigo-100/75">
            {displayGroupName} · {displayRoleLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNotesOpen(true)}
          aria-label={isBn ? "নোটিফিকেশন" : "Notifications"}
          className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        >
          <Bell className="h-[18px] w-[18px]" />
          {hasUnread ? (
            <span className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-[#2E2A85] dark:ring-[#16143E]" />
          ) : null}
        </button>
      </header>

      <div className="lg:flex">
        {/* Desktop / Tablet Fixed Left Sidebar (>= 1024px) */}
        <aside className="hidden lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-[248px] lg:flex-col print:hidden">
          {sidebarContent}
        </aside>

        {/* Main Content Column */}
        <div className="relative z-10 -mt-3 flex min-w-0 flex-1 flex-col rounded-t-[24px] bg-[#F8F9FC] lg:z-auto lg:mt-0 lg:ml-[248px] lg:min-h-screen lg:rounded-none dark:bg-[#0B0E14] print:mt-0 print:ml-0 print:rounded-none print:bg-white">
          {/* Desktop / Tablet Sticky Top Header (>= 1024px) */}
          <header className="sticky top-0 z-30 hidden h-16 shrink-0 items-center gap-3 border-b border-slate-200/70 bg-[#F8F9FC]/90 px-6 backdrop-blur-md lg:flex print:hidden dark:border-[#1F2937] dark:bg-[#0B0E14]/90">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[17px] font-bold leading-tight text-slate-900 dark:text-white">
                {pageTitle}
              </p>
              <p className="truncate text-[12px] text-slate-500 dark:text-slate-400">
                {isBn ? `স্বাগতম, ${userName}` : `Welcome, ${userName}`}
              </p>
            </div>

            {/* Language Toggle */}
            <div className="flex rounded-full bg-slate-100 p-1 dark:border dark:border-[#1F2937] dark:bg-[#0F131C]">
              {(
                [
                  ["bn", "বাংলা"],
                  ["en", "EN"],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`h-8 rounded-full px-3 text-xs font-semibold transition ${
                    lang === code
                      ? "bg-[#2E2A85] text-white shadow-2xs dark:bg-[#4F46E5]"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Notifications Bell */}
            <button
              type="button"
              onClick={() => setNotesOpen(true)}
              aria-label={isBn ? "নোটিফিকেশন" : "Notifications"}
              className="relative grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-500 transition hover:text-slate-900 dark:bg-[#1B2130] dark:text-slate-400 dark:hover:text-white"
            >
              <Bell className="h-[18px] w-[18px]" />
              {hasUnread ? (
                <span className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-slate-100 dark:ring-[#1B2130]" />
              ) : null}
            </button>
          </header>

          <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-6 lg:pb-10 animate-[bws-fadein_0.25s_ease-out] print:max-w-none print:p-0">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile 5-Item Docked Bottom Navigation (< 1024px) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md lg:hidden print:hidden dark:border-[#1F2937] dark:bg-[#121722]/95"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-2 pt-1.5 pb-[max(10px,env(safe-area-inset-bottom))]">
          {mobilePrimaryTabs.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const label = isBn
              ? item.shortBn ?? item.labelBn
              : item.shortEn ?? item.labelEn;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center gap-1 pb-0.5"
              >
                <span
                  className={`grid place-items-center rounded-full transition-all duration-300 ${
                    isActive
                      ? "-mt-6 h-12 w-12 bg-[#2E2A85] text-white shadow-[0_10px_20px_-8px_rgba(46,42,133,0.8)] ring-4 ring-white dark:bg-[#4F46E5] dark:shadow-[0_0_24px_-4px_rgba(79,70,229,0.9)] dark:ring-[#121722]"
                      : "h-8 w-8 text-slate-400 dark:text-slate-500"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span
                  className={`truncate text-[11px] font-semibold ${
                    isActive
                      ? "text-[#2E2A85] dark:text-[#A5B4FC]"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {label}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreSheetOpen(true)}
            aria-label={isBn ? "আরও মেনু" : "More menu"}
            className="flex flex-col items-center gap-1 pb-0.5"
          >
            <span
              className={`grid place-items-center rounded-full transition-all duration-300 ${
                isMobileSecondaryActive
                  ? "-mt-6 h-12 w-12 bg-[#2E2A85] text-white shadow-[0_10px_20px_-8px_rgba(46,42,133,0.8)] ring-4 ring-white dark:bg-[#4F46E5] dark:shadow-[0_0_24px_-4px_rgba(79,70,229,0.9)] dark:ring-[#121722]"
                  : "h-8 w-8 text-slate-400 dark:text-slate-500"
              }`}
            >
              <Menu className="h-5 w-5" />
            </span>
            <span
              className={`truncate text-[11px] font-semibold ${
                isMobileSecondaryActive
                  ? "text-[#2E2A85] dark:text-[#A5B4FC]"
                  : "text-slate-400 dark:text-slate-500"
              }`}
            >
              {isBn ? "আরও" : "More"}
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Bottom Sheet (Member & Admin Portals) */}
      <BottomSheet
        open={moreSheetOpen}
        onClose={() => setMoreSheetOpen(false)}
        title={
          isAdminPortal
            ? role === "SUPER_ADMIN"
              ? isBn
                ? "সুপার অ্যাডমিন মেনু"
                : "Super Admin Menu"
              : isBn
                ? "অ্যাডমিন মেনু"
                : "Admin Menu"
            : isBn
              ? "সদস্য মেনু"
              : "Member Menu"
        }
        subtitle={displayGroupName}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            {mobileSecondaryItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoreSheetOpen(false)}
                  className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-[13.5px] font-semibold transition ${
                    isActive
                      ? "border-[#2E2A85] bg-[#F1F0FB] text-[#2E2A85] dark:border-[#4F46E5] dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE]"
                      : "border-slate-200/80 bg-slate-50/70 text-slate-800 hover:bg-slate-100 dark:border-[#1F2937] dark:bg-[#0F131C] dark:text-slate-200"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {isBn ? item.labelBn : item.labelEn}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-[#1F2937]">
            {adminAccess ? (
              <Link
                href={isAdminPortal ? "/dashboard" : "/admin"}
                onClick={() => setMoreSheetOpen(false)}
                className="flex h-11 items-center justify-between rounded-2xl bg-[#EEEDFB] px-4 text-[13.5px] font-bold text-[#2E2A85] dark:bg-[#4F46E5]/15 dark:text-[#C7D2FE]"
              >
                <span>
                  {isAdminPortal
                    ? isBn
                      ? "পোর্টাল পরিবর্তন (আমার সদস্য পোর্টাল)"
                      : "Switch to Member Portal"
                    : isBn
                      ? "পোর্টাল পরিবর্তন (অ্যাডমিন পোর্টাল)"
                      : "Switch to Admin Portal"}
                </span>
                <ArrowLeftRight className="h-4 w-4" />
              </Link>
            ) : null}

            <div className="flex items-center justify-between rounded-2xl bg-slate-100/80 px-4 py-2.5 dark:bg-[#0F131C]">
              <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
                {isBn ? "ভাষা / Language" : "Language"}
              </span>
              <div className="flex rounded-full bg-white p-1 dark:bg-[#151A25]">
                {(
                  [
                    ["bn", "বাংলা"],
                    ["en", "EN"],
                  ] as const
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`h-7 rounded-full px-3 text-xs font-semibold transition ${
                      lang === code
                        ? "bg-[#2E2A85] text-white dark:bg-[#4F46E5]"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-slate-100/80 px-4 py-2.5 dark:bg-[#0F131C]">
              <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
                {isBn ? "থিম (ডার্ক / লাইট)" : "Theme (Dark / Light)"}
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isBn ? "থিম পরিবর্তন" : "Toggle theme"}
                className="inline-flex h-8 items-center gap-2 rounded-full bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 dark:bg-[#151A25] dark:text-slate-200"
              >
                {isDark ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-500" />
                    <span>{isBn ? "লাইট মোড" : "Light"}</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#2E2A85]" />
                    <span>{isBn ? "ডার্ক মোড" : "Dark"}</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex gap-2.5 pt-1">
              <Link
                href="/profile"
                onClick={() => setMoreSheetOpen(false)}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white text-[13.5px] font-semibold text-slate-700 dark:border-[#1F2937] dark:bg-[#0F131C] dark:text-slate-200"
              >
                <User className="h-4 w-4" />
                <span>{isBn ? "প্রোফাইল" : "Profile"}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-rose-500 text-[13.5px] font-bold text-white shadow-[0_10px_24px_-12px_rgba(244,63,94,0.85)] disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
                <span>{isBn ? "লগআউট" : "Log out"}</span>
              </button>
            </div>
          </div>
        </div>
      </BottomSheet>

      {/* Shared Notifications Drawer / Sheet */}
      <NotificationsDrawer
        open={notesOpen}
        onClose={() => setNotesOpen(false)}
        items={effectiveNotifications}
        onOptimisticRead={(id) =>
          setReadIds((prev) => {
            const next = new Set(prev);
            next.add(id);
            return next;
          })
        }
        onOptimisticReadAll={() => setMarkedAllRead(true)}
      />
    </div>
  );
}
