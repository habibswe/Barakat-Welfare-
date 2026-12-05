"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  CalendarCheck,
  CheckSquare,
  FileBarChart,
  FileText,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Receipt,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { signOutAction } from "@/actions/auth";
import {
  formatMemberRoleLabel,
  isAdminRole,
  type MemberRole,
} from "@/types/domain";

interface NavItem {
  href: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MEMBER_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
  { href: "/contributions", label: "Contributions", shortLabel: "Dues", icon: CalendarCheck },
  { href: "/transactions", label: "Transactions", shortLabel: "Ledger", icon: ArrowLeftRight },
  { href: "/statement", label: "Statement", shortLabel: "Statement", icon: FileText },
  { href: "/submit-deposit", label: "Submit Deposit", shortLabel: "Deposit", icon: PlusCircle },
  { href: "/profile", label: "Profile", shortLabel: "Profile", icon: User },
];

const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/admin/dashboard", label: "Admin Overview", shortLabel: "Admin", icon: ShieldCheck },
  { href: "/admin/deposits", label: "Deposit Approvals", shortLabel: "Approvals", icon: CheckSquare },
  { href: "/admin/expenses", label: "Expenses", shortLabel: "Expenses", icon: Receipt },
  { href: "/admin/members", label: "Members", shortLabel: "Members", icon: Users },
  { href: "/admin/reports", label: "Reports", icon: FileBarChart },
  { href: "/admin/reconciliation", label: "Reconciliation", icon: Landmark },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: History },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  groupName,
  userName,
  userEmail,
  role,
  children,
}: {
  groupName: string;
  userName: string;
  userEmail: string;
  role: MemberRole;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const adminAccess = isAdminRole(role);

  const mobileBottomItems: NavItem[] = adminAccess
    ? [
        ADMIN_NAV_ITEMS[0]!,
        ADMIN_NAV_ITEMS[1]!,
        MEMBER_NAV_ITEMS[4]!,
        MEMBER_NAV_ITEMS[3]!,
      ]
    : [
        MEMBER_NAV_ITEMS[0]!,
        MEMBER_NAV_ITEMS[1]!,
        MEMBER_NAV_ITEMS[4]!,
        MEMBER_NAV_ITEMS[3]!,
      ];

  function renderNavLinks(items: NavItem[]) {
    return items.map((item) => {
      const Icon = item.icon;
      const isActive =
        pathname === item.href || pathname.startsWith(`${item.href}/`);
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setMobileMenuOpen(false)}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
            isActive
              ? "bg-emerald-50 text-emerald-800"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Icon
            className={`h-4 w-4 shrink-0 ${
              isActive ? "text-emerald-700" : "text-slate-400"
            }`}
          />
          <span>{item.label}</span>
        </Link>
      );
    });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-slate-200">
          <Image
            src="/logo.png"
            alt={groupName}
            width={40}
            height={40}
            className="h-full w-full object-contain"
            priority
          />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {groupName}
          </p>
          <p className="text-xs font-medium text-emerald-700">
            {formatMemberRoleLabel(role)}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Primary">
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Society Ledger
          </p>
          <div className="space-y-1">{renderNavLinks(MEMBER_NAV_ITEMS)}</div>
        </div>

        {adminAccess ? (
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {role === "SUPER_ADMIN" ? "Super Admin Controls" : "Administration"}
            </p>
            <div className="space-y-1">{renderNavLinks(ADMIN_NAV_ITEMS)}</div>
          </div>
        ) : null}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className="mb-2 rounded-lg bg-slate-50 px-3 py-2">
          <p className="truncate text-xs font-semibold text-slate-800">
            {userName}
          </p>
          <p className="truncate text-xs text-slate-500">
            {userEmail.endsWith("@member.barakat.local")
              ? formatMemberRoleLabel(role)
              : userEmail}
          </p>
        </div>
        <form action={signOutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden print:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-slate-200">
            <Image
              src="/logo.png"
              alt={groupName}
              width={36}
              height={36}
              className="h-full w-full object-contain"
              priority
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {groupName}
            </p>
            <p className="text-[11px] font-medium text-emerald-700">
              {formatMemberRoleLabel(role)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileMenuOpen}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 h-full w-72 border-r border-slate-200 bg-white">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="lg:flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white print:hidden">
          {sidebarContent}
        </aside>

        {/* Main Content */}
        <div className="flex-1 lg:pl-64 print:pl-0">
          <main className="mx-auto max-w-7xl px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-6 lg:pb-8 print:max-w-none print:p-0">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Sticky Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden"
      >
        <div className="grid grid-cols-5">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "text-emerald-700"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{item.shortLabel ?? item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium text-slate-500 hover:text-slate-900"
          >
            <Menu className="h-4 w-4" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
