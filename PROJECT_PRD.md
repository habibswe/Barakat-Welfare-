# Barakat Welfare Society — PRD, Architecture & Project Context

> **Purpose:** Single source of truth for AI agents and developers working on this repository. Read this document first before scanning the codebase so you immediately understand the product requirements, financial invariants, database schema, routes, and deployed customizations. Update this file whenever schemas, routes, auth rules, or core workflows change.

---

## 1. Product Overview & Scope

- **Product Name:** Barakat Welfare Society
- **Core Purpose:** Invitation-only / admin-provisioned, auditable financial record-keeping ledger for managing monthly member contributions/savings, member deposit submissions & proof verification, shared society expenses, bank statement reconciliations, and financial reporting.
- **Currency & Timezone:** `BDT (৳)` formatted with Bangladeshi grouping (`৳1,00,000.50`) and `Asia/Dhaka` (`UTC+06:00`, no DST).
- **Default Group Seed:** `Barakat Welfare Society` (`slug: barakat-welfare-society`, default monthly contribution: `5000.00` BDT).
- **Explicit Non-Goals:**
  - Not a payment gateway or banking app; does not transfer, withdraw, or move real money.
  - No public user registration / sign-up.

---

## 2. Tech Stack & PWA Support

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js `16.5.0` (App Router, Turbopack, Server Actions, Route Handlers) |
| UI & Icons | React `19.3.1`, TypeScript (`strict: true`), Tailwind CSS `4`, `lucide-react`, `recharts` |
| Forms & Validation | `react-hook-form`, `@hookform/resolvers`, `zod` |
| Backend / DB / Auth / Storage | Supabase PostgreSQL, Supabase Auth, Supabase Private Storage (`@supabase/ssr`, `@supabase/supabase-js`) |
| PWA & Mobile-First | Next.js `src/app/manifest.ts`, no-cache static-only `public/sw.js`, sticky mobile bottom nav (`AppShell`), mobile card views |
| Testing & CI/CD | Vitest (`test:unit`), Playwright (`test:e2e`), GitHub Actions (`ci.yml` & `supabase-keepalive.yml`), Vercel |

---

## 3. Role Hierarchy (3-Tier RBAC)

1. **`SUPER_ADMIN` (Strictly 1 per group — enforced by `uq_single_super_admin_per_group`):**
   - Primary owner account (`habibxswe@gmail.com`).
   - Has all Admin operational powers **plus** exclusive control over:
     - Direct user account creation (`username + password` with optional email) and email invitation
     - Resending invitations and resetting member passwords
     - Activating / deactivating members (`update_member_status`)
     - Assigning / revoking `ADMIN` role (`update_member_role`)
     - Modifying society settings (`update_group_settings` / `/admin/settings`)
2. **`ADMIN` / Administration (Multiple allowed):**
   - Can view Admin Dashboard, Deposits Queue, Expenses, Members Directory (read-only), Settings (read-only), Reports, Reconciliation, Audit Logs, and payment proofs.
   - Can approve/reject deposits (except their own), allocate credits, post/reverse expenses, and record bank reconciliations.
   - **Cannot** create/invite users, activate/deactivate users, change roles, reset passwords, edit settings, or delete records.
3. **`MEMBER`:**
   - Member Portal access (`/dashboard`, `/contributions`, `/transactions`, `/submit-deposit`, `/profile`).
   - Pending deposits remain strictly invisible to other members and excluded from `verified_balance` until approved by an eligible Admin/Super Admin.

---

## 4. Core Financial & Security Invariants (Never Violate)

1. **Exact Money Math (No Floating Point):**
   - PostgreSQL uses `NUMERIC(14, 2)`.
   - TypeScript converts strings/numbers to exact integer **poisha** (`1 BDT = 100 poisha`) via [`src/lib/finance/money.ts`](src/lib/finance/money.ts). Never use floating-point math for money.
2. **Derived Contribution Status (Never Stored):**
   - `contributions` rows never store a `status` column.
   - Status (`PAID`, `PARTIAL`, `PENDING`, `OVERDUE`) is derived in [`src/lib/finance/contributions.ts`](src/lib/finance/contributions.ts) and SQL views from approved `contribution_allocations` vs. `expected_amount` and `last_day_of_month(period_year, period_month)` in `Asia/Dhaka` ([`src/lib/finance/dates.ts`](src/lib/finance/dates.ts)).
3. **Role-Aware Deposit Approval Rules:**
   - Trigger `trg_deposits_role_aware_self_review` (`enforce_deposit_role_aware_self_review`) + `approve_deposit`/`reject_deposit` RPCs enforce:
     - `SUPER_ADMIN` can auto-approve their own proxy deposits (`submit_deposit_for_member`) and approve/reject their own pending deposits.
     - `ADMIN` cannot approve or reject their own deposits (another `ADMIN` or `SUPER_ADMIN` must review).
     - `MEMBER` deposits require `ADMIN` or `SUPER_ADMIN` approval.
4. **Immutable Ledger, Audit Trail & Reconciliations:**
   - `ledger_entries`, `audit_logs`, and `bank_reconciliations` have `BEFORE UPDATE OR DELETE` trigger `prevent_mutation()`.
   - Posted `expenses` cannot be deleted or financially edited (`protect_posted_expenses`); corrections must use the reversal workflow (`POSTED` → `REVERSED` + `EXPENSE_REVERSAL` ledger entry).
5. **Private Payment Proofs & Receipts:**
   - `payment-proofs` bucket (`public = false`, max 5 MB, JPEG/PNG/WEBP/PDF): members upload only to `{group_id}/{auth.uid()}/...`, and **only active admins/super admin** can read `payment_proofs` or generate 60s signed URLs (audit-logged).
   - `expense-receipts` bucket (`public = false`, max 5 MB): admins upload, all group members can view via authorized route.
6. **Atomic Financial RPCs & RLS:**
   - All 11 tables enforce Row-Level Security.
   - All state-changing financial operations execute inside `SECURITY DEFINER` RPCs with `FOR UPDATE` row locking in [`supabase/migrations/0003_financial_rpcs.sql`](supabase/migrations/0003_financial_rpcs.sql) and [`supabase/migrations/0006_super_admin_and_usernames.sql`](supabase/migrations/0006_super_admin_and_usernames.sql).
   - Explicit Postgres role privileges are granted in [`supabase/migrations/0005_schema_grants.sql`](supabase/migrations/0005_schema_grants.sql).

---

## 5. Application Routes & API Endpoints

### A. Middleware / Proxy & Auth Flow
- [`src/proxy.ts`](src/proxy.ts) → delegates to `updateSession()` in [`src/lib/supabase/middleware.ts`](src/lib/supabase/middleware.ts).
- **Public / Bypass paths:** `/`, `/user-guide`, `/api/health`, `/manifest.webmanifest`, `/sw.js`, `/login`, `/forgot-password`, `/auth/callback`, `/_next*`, `/favicon*`, `/icon*`, `/apple-icon*`, `/logo.png`.
- **Loop protection:** Authenticated users visiting `/login?error=...` are **not** redirected back to `/` (`!hasLoginError`), preventing `/` ↔ `/login` 307 redirect loops. [`src/app/page.tsx`](src/app/page.tsx) calls `requireMemberContext()` and routes `isAdminRole(ctx.role)` to `/admin/dashboard`.
- **Role/Context guards:** [`src/lib/auth/guards.ts`](src/lib/auth/guards.ts) provides `getAuthContext()`, `requireMemberContext()`, `requireAdminContext()`, `requireSuperAdminContext()`, and API guards (`requireMemberApiContext`, `requireAdminApiContext`, `requireSuperAdminApiContext`).

### B. Auth Routes (`src/app/(auth)/` & `src/app/auth/`)
- `/login` — **Username or Email** + password login via `signInWithIdentifierAction` (`window.location.assign(safeTarget)` on success)
- `/forgot-password` — Sends reset link to `/auth/callback?next=/reset-password`
- `/reset-password` — Sets/resets password
- `/auth/callback` — Exchanges Supabase auth code/OTP and calls `activate_my_membership()` RPC

### C. Member Portal (`src/app/(member)/`)
- `/dashboard` — Society overview + personal pending/overdue/rejected banners + mobile card views
- `/contributions` — Personal summary strip, "All Members / My Contributions" filter, month/year filter, unallocated credit allocator
- `/transactions` — Server-paginated (`25/page`) & searchable verified ledger entries & society expenses (responsive cards on mobile)
- `/statement` — Official print-ready A4 Monthly Statement (Previous, This Month, Total, Deposit Date, In Words, President/Secretary/Treasurer signature block) accessible to all members & admins
- `/constitution` — Bilingual (Bangla / English) printable Society Constitution & Policies page covering Articles 1–11, member-proposed bylaws (principal-only refund on cancellation, bKash/Nagad fee rule), and live Executive Committee roster
- `/submit-deposit` — Submit deposit + Payment Method selector (`Bank Transfer`, `Cash`, `bKash`, `Nagad` with mobile banking fee notice) + 1-click "Fill unpaid" month prefill (`POST /api/deposits`)
- `/profile` — Display username/email/role/status badge, update name/phone & change password
- `error.tsx` — Graceful connection/query error boundary

### D. Admin Portal (`src/app/(admin)/admin/`)
- `/admin` — Redirects to `/admin/dashboard`
- `/admin/dashboard` — Society-wide KPIs, pending queue, financial overview
- `/admin/deposits` — Review pending deposits, view proof via admin-only signed URL, approve or reject; `SUPER_ADMIN` can also record deposits on behalf of any active member (`submitDepositForMemberAction`, auto-approved when entered for another member or self)
- `/admin/expenses` — Post society expenses (`POST /api/expenses` with optional receipt) and reverse erroneous expenses
- `/admin/members` — `SUPER_ADMIN`: Dual onboarding tabs (**Username & Password** direct creation + **Email Invite**), side-by-side Access & Committee selector, Three-Dot (`⋮`) actions menu (`Edit Details` for name/username/email/phone/address, `Resend Invitation`, `Reset Password`, `Make Admin / Make Member`, `Activate / Deactivate`), 6+ months due review badge, verified principal column; `ADMIN`: Read-only member directory (all `SUPER_ADMIN` controls hidden)
- `/admin/reports` — Financial reporting, cashflow chart (`recharts`), CSV export
- `/admin/reconciliation` — Record immutable bank statement balance vs. ledger balance snapshots with optional statement upload (`bank-statements` private bucket)
- `/admin/audit-logs` — Server-paginated (`25/page`) & filterable immutable audit log viewer
- `/admin/settings` — `SUPER_ADMIN` only (redirects `ADMIN` to `/admin/dashboard`): Edit society name, monthly target & monthly due day (`default: 20`) + `/api/health` keepalive status card
- `/admin/backup` — `SUPER_ADMIN` only (redirects `ADMIN` to `/admin/dashboard`): Full `.json` snapshot export and validated restore
- `error.tsx` — Graceful error boundary

### E. API Route Handlers (`src/app/api/`)
- `GET /api/health` — Public/cron keepalive endpoint (optional `CRON_SECRET` Bearer guard) running a lightweight `groups` head/count check to prevent hosted Supabase free-tier auto-pausing
- `POST /api/deposits` — Validates deposit form (+ optional payment proof upload to `payment-proofs` and `payment_method`) and calls `submit_deposit` RPC
- `GET /api/admin/deposits/[depositId]/proof` — Admin/Super Admin signed URL (60s, audit logged)
- `POST /api/expenses` — Admin/Super Admin expense creation + `post_expense` RPC
- `GET /api/expenses/[expenseId]/receipt` — Member-accessible receipt download/redirect
- `POST /api/admin/reconciliation` — Admin/Super Admin bank reconciliation with optional statement upload to `bank-statements` + `record_bank_reconciliation` RPC
- `GET /api/admin/reconciliation/[reconciliationId]/statement` — Admin/Super Admin signed URL for bank statement download
- `GET /api/admin/backup` & `POST /api/admin/restore` — `SUPER_ADMIN`-only full JSON backup & restore endpoints

### F. Server Actions (`src/actions/`)
- `auth.ts`: `signInWithIdentifierAction`, `signOutAction`
- `deposits.ts`: `approveDepositAction`, `rejectDepositAction`, `allocateCreditAction`, `submitDepositForMemberAction` (`SUPER_ADMIN`)
- `expenses.ts`: `reverseExpenseAction`
- `members.ts`: `updateProfileAction`, `inviteMemberAction` (`SUPER_ADMIN`), `createDirectMemberAction` (`SUPER_ADMIN`), `resendInviteAction` (`SUPER_ADMIN`), `updateMemberDetailsAction` (`SUPER_ADMIN`), `updateMemberStatusAction` (`SUPER_ADMIN`), `updateMemberRoleAction` (`SUPER_ADMIN`), `updateCommitteeRoleAction` (`SUPER_ADMIN`), `resetMemberPasswordAction` (`SUPER_ADMIN`), `updateGroupSettingsAction` (`SUPER_ADMIN`)
- `notifications.ts`: `markNotificationReadAction`, `markAllNotificationsReadAction`
- `reconciliation.ts`: `recordReconciliationAction`

---

## 6. Database Schema, Views & RPCs (`supabase/migrations/`)

### Migrations
1. [`0001_core_schema.sql`](supabase/migrations/0001_core_schema.sql) — 11 tables, triggers, constraints, seed group
2. [`0002_views_and_rls.sql`](supabase/migrations/0002_views_and_rls.sql) — RLS policies + 3 `security_invoker` views
3. [`0003_financial_rpcs.sql`](supabase/migrations/0003_financial_rpcs.sql) — Atomic `SECURITY DEFINER` financial RPCs
4. [`0004_storage_policies.sql`](supabase/migrations/0004_storage_policies.sql) — `payment-proofs` & `expense-receipts` buckets + RLS
5. [`0005_schema_grants.sql`](supabase/migrations/0005_schema_grants.sql) — Role `GRANT`s for `anon`, `authenticated`, `service_role`
6. [`0006_super_admin_and_usernames.sql`](supabase/migrations/0006_super_admin_and_usernames.sql) — 3-tier `SUPER_ADMIN`/`ADMIN`/`MEMBER` roles, single-Super-Admin unique index, `profiles.username`, updated admin helpers, Super Admin-only `update_member_status`/`update_group_settings`/`update_member_role`
7. [`0007_optional_deposit_proof.sql`](supabase/migrations/0007_optional_deposit_proof.sql) — Makes payment proof upload optional in `submit_deposit` RPC
8. [`0008_committee_and_policy_metadata.sql`](supabase/migrations/0008_committee_and_policy_metadata.sql) — Adds `groups.monthly_due_day` (default `20`), `group_members.committee_role`, `group_members.committee_term_end`, and `update_committee_role` RPC
9. [`0009_profile_address.sql`](supabase/migrations/0009_profile_address.sql) — Adds optional `profiles.address` column
10. [`0010_super_admin_proxy_deposit.sql`](supabase/migrations/0010_super_admin_proxy_deposit.sql) — Adds `submit_deposit_for_member` RPC for `SUPER_ADMIN` proxy deposit entry
11. [`0011_super_admin_self_deposit_rule.sql`](supabase/migrations/0011_super_admin_self_deposit_rule.sql) — Replaces `chk_deposits_no_self_review` with role-aware trigger `trg_deposits_role_aware_self_review` and updates `approve_deposit`, `reject_deposit`, and `submit_deposit_for_member` so `SUPER_ADMIN` can self-submit/auto-approve and self-review while `ADMIN` self-approval remains blocked
12. [`0012_super_admin_backup_restore.sql`](supabase/migrations/0012_super_admin_backup_restore.sql) — Adds transaction-local `barakat.restore_mode` guard to immutability triggers and `restore_group_backup` RPC for `SUPER_ADMIN` full backup/restore (`/admin/backup`, `/api/admin/backup`, `/api/admin/restore`)
13. [`0013_notifications_and_reconciliation_upgrades.sql`](supabase/migrations/0013_notifications_and_reconciliation_upgrades.sql) — Adds `notifications` table + RLS + `trg_notify_deposit_events`, `deposits.payment_method`, `bank_reconciliations.statement_path` + `bank-statements` private bucket, and updates `deposit_summaries`, `submit_deposit`, `submit_deposit_for_member`, `record_bank_reconciliation`, and `restore_group_backup`
14. [`0014_one_deposit_per_month.sql`](supabase/migrations/0014_one_deposit_per_month.sql) — Enforces at most one active (`PENDING` or `APPROVED`) deposit per member per calendar month (`deposit_date` month) in `submit_deposit`, `submit_deposit_for_member`, and `approve_deposit` (rejected deposits do not block retry)

### 12 Tables & 3 Views
- **Tables:** `profiles` (with `username`), `groups`, `group_members`, `contributions`, `deposits` (with `payment_method`), `payment_proofs`, `contribution_allocations`, `expenses`, `ledger_entries`, `audit_logs`, `bank_reconciliations` (with `statement_path`), `notifications`
- **Views:** `contribution_summaries`, `deposit_summaries`, `group_financial_summary`

### Key RPC Functions
- Membership & Governance: `is_group_admin`, `is_super_admin`, `require_active_member_id`, `require_admin_member_id`, `require_super_admin_member_id`, `activate_my_membership`, `update_member_status` (`SUPER_ADMIN`), `update_member_role` (`SUPER_ADMIN`), `update_group_settings` (`SUPER_ADMIN`), `log_admin_audit_event`
- Contributions & Deposits: `ensure_contributions_for_period`, `ensure_member_contribution_row`, `submit_deposit`, `approve_deposit`, `reject_deposit`, `allocate_approved_deposit`
- Expenses & Reconciliation: `post_expense`, `reverse_expense`, `record_bank_reconciliation`

---

## 7. Implemented Customizations & Current Project State

- **Hydration Fix:** `suppressHydrationWarning` on `<body>` in [`src/app/layout.tsx`](src/app/layout.tsx).
- **Branding & Icons:** Circular logo at [`public/logo.png`](public/logo.png); circular transparent icons at [`src/app/icon.png`](src/app/icon.png), [`src/app/favicon.ico`](src/app/favicon.ico), [`src/app/apple-icon.png`](src/app/apple-icon.png).
- **Password UX & Rules:** [`PasswordInput`](src/components/ui/input.tsx) with eye toggle; minimum password length simplified to **6 characters** in [`supabase/config.jsonc`](supabase/config.jsonc) and forms.
- **Keepalive Without Vercel Cron:** `GET /api/health` + [`.github/workflows/supabase-keepalive.yml`](.github/workflows/supabase-keepalive.yml) running every 3 days (compatible with external free monitors like `cron-job.org`).
- **PWA & Mobile-First:** Installable [`src/app/manifest.ts`](src/app/manifest.ts), static-only [`public/sw.js`](public/sw.js), mobile sticky bottom nav, mobile card lists across key tables.
- **Theme & Bilingual Localization:** App-wide **Light / Dark Mode** (`@custom-variant dark` + `barakat_theme` cookie, light A4 `@media print` override) and **Bangla / English (`bn` / `en`)** localization defaulting to **Bangla + Light Mode** (`barakat_lang` cookie, `PreferencesProvider`, Bangla numerals `৳৫,০০০`, Bangla words `poishaToBanglaWords`, and `translateFeedback` for all toasts/alerts).
- **Hosted Supabase Project:** Linked to `rdhjkvvknrhwyrdypkfl` (`rdhjkvvknrhwyrdypkfl.supabase.co`) with all 10 migrations (`0001`–`0010`) pushed; `habibxswe@gmail.com` is `SUPER_ADMIN`.

---

## 8. Environment Variables & Deployment (Vercel + Supabase + Keepalive)

### Required in `.env.local` & Vercel Project Settings
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` (server-only; never `NEXT_PUBLIC_`)
- `NEXT_PUBLIC_APP_URL` (`http://localhost:3000` locally, or `https://<your-domain>.vercel.app` in Vercel)
- `CRON_SECRET` *(Optional)* — if set, `GET /api/health` requires `Authorization: Bearer <CRON_SECRET>`

### GitHub Actions Keepalive Secrets (Repo Settings → Secrets and variables → Actions)
- `KEEPALIVE_URL` = `https://<your-domain>.vercel.app/api/health` (plus `CRON_SECRET` if enabled)

### Hosted Supabase Dashboard Checklist
- Disable public sign-ups (**Authentication → Sign In / Providers**).
- Set **Site URL** to your Vercel domain and add `https://<your-domain>.vercel.app/auth/callback` (or `/**`) under **Redirect URLs**.

---

## 9. Verification Commands

```bash
npm run typecheck      # TypeScript strict check
npm run lint           # ESLint
npm run test:unit      # Vitest unit tests
npm run test:e2e       # Playwright E2E suite (run against local/test Supabase only)
npm run build          # Production build
```
