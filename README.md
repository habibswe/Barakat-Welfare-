# Barakat Welfare Society

A lightweight, secure, auditable web application for managing the monthly savings, deposit verification, shared expenses, and bank reconciliations of **Barakat Welfare Society** (`BDT ৳`, `Asia/Dhaka`).

> **Scope notice:** This application is a financial record-keeping ledger. It does not transfer, withdraw, or control funds in any bank account.

---

## Tech Stack

- **Framework:** Next.js (App Router), React, TypeScript (`strict: true`)
- **Styling & UI:** Tailwind CSS, Lucide Icons, Recharts (reports cashflow chart)
- **Database, Auth & Private Storage:** Supabase PostgreSQL, Supabase Auth, Supabase Storage
- **Validation & Forms:** Zod, React Hook Form (where needed)
- **Testing:** Vitest (unit tests), Playwright (end-to-end & security tests)
- **CI/CD & Hosting:** GitHub Actions, Vercel

---

## Core Financial & Security Design

- **Invitation-Only Access:** No public sign-up page; public signups are disabled in Supabase Auth. Members join solely via admin invitation, and two initial admins are provisioned via `scripts/bootstrap-admins.ts`.
- **PostgreSQL RLS & Atomic RPCs:** All 11 tables enforce Row-Level Security (`default deny`). Deposit approvals, rejections, allocations, expense postings, expense reversals, and bank reconciliations execute inside row-locked (`FOR UPDATE`) atomic PostgreSQL transactions.
- **No Self-Approval:** An administrator cannot approve or reject their own deposit; the second administrator must review it.
- **Private Payment Proofs:** Deposit slips are stored in a private bucket (`payment-proofs`). Members can upload proofs for their own pending deposits but can **never** read `payment_proofs` or storage objects (including their own). Admins view proofs via server-authorized, audit-logged, 60-second signed URLs.
- **Immutable Ledger & Derived Contribution Statuses:** Verified balance = approved deposit credits minus net posted expenses. Contribution statuses (`PAID`, `PARTIAL`, `PENDING`, `OVERDUE`) are derived from approved allocations and last-calendar-day deadlines in `Asia/Dhaka` (including February leap years and year boundaries).
- **Exact Money Math:** Monetary values use `NUMERIC(14, 2)` in PostgreSQL and integer-poisha (`1 BDT = 100 poisha`) arithmetic in TypeScript—never floating-point numbers.

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js 22+ and npm
- Docker Desktop (for local Supabase)
- Supabase CLI (`supabase`)

### 2. Install Dependencies
```bash
npm install
```

### 3. Start Local Supabase & Apply Migrations
```bash
supabase start
```
All migrations in `supabase/migrations/` (`0001_core_schema.sql` through `0004_storage_policies.sql`) are automatically applied on startup.

To reset the local database and re-run migrations cleanly:
```bash
supabase db reset
```

### 4. Configure Environment Variables
Copy `.env.example` to `.env.local` (never commit `.env.local`):
```bash
cp .env.example .env.local
```
Retrieve local keys with:
```bash
supabase status
```
Set:
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase API URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Publishable / anon key (safe for browser)
- `SUPABASE_SECRET_KEY` — Server-only secret / service role key (isolated to `src/lib/supabase/admin.ts` for member invitations and bootstrap only)
- `NEXT_PUBLIC_APP_URL` — `http://localhost:3000` locally, or your production Vercel URL

### 5. Provision the First Two Administrators
Set `ADMIN_1_EMAIL`, `ADMIN_1_NAME`, `ADMIN_2_EMAIL`, and `ADMIN_2_NAME` (and optionally `ADMIN_1_PASSWORD` / `ADMIN_2_PASSWORD` for local dev without SMTP; omit passwords in production so Supabase sends secure invite links) in `.env.local`, then run once:
```bash
npx tsx scripts/bootstrap-admins.ts
```
After bootstrapping in production, remove `ADMIN_*` credentials from `.env.local`.

### 6. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Hosted Supabase Project Setup

1. Create a new Supabase project in your target region.
2. In **Authentication → Sign In / Providers**, **disable "Allow new users to sign up"** so only admin invitations can create accounts.
3. Configure **Site URL** (`https://your-domain.vercel.app`) and **Redirect URLs** (`https://your-domain.vercel.app/auth/callback**`).
4. Link and push SQL migrations using the Supabase CLI:
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push
   ```
5. Verify the private buckets `payment-proofs` and `expense-receipts` exist (`public = false`) and all `storage.objects` policies from `0004_storage_policies.sql` are active.
6. Run `npx tsx scripts/bootstrap-admins.ts` once against the hosted project to send invite links to the two initial administrators.

---

## Development & Testing Commands

```bash
npm run typecheck      # TypeScript strict check
npm run lint           # ESLint
npm run test:unit      # Vitest unit tests (money precision & Asia/Dhaka dates)
npm run test:e2e       # Playwright E2E security & financial test suite
npm run build          # Production Next.js build
```

> **Note:** Always run Playwright tests against a local or dedicated test Supabase project—never against production financial data.

---

## GitHub Workflow & Vercel Deployment

### GitHub Actions
`.github/workflows/ci.yml` runs on every push/PR to `main`:
- TypeScript check, ESLint, unit tests, and production build.
- Playwright E2E tests against an isolated local Supabase instance in CI.
- No production secrets are stored in workflow files.

### Vercel Deployment
1. Push your repository to GitHub and import it in Vercel.
2. Configure Environment Variables in Vercel Project Settings (**Production & Preview**):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY` (mark as sensitive / server-only)
   - `NEXT_PUBLIC_APP_URL` (your Vercel domain)
3. Deploy. Vercel runs `npm run build` automatically.

---

## Backup & Recovery Notes

- **Database Backups:** Enable Supabase Point-in-Time Recovery (PITR) or scheduled daily `pg_dump` backups stored in encrypted off-site storage. Because `ledger_entries` and `audit_logs` are immutable, every approved transaction can be audited chronologically.
- **Storage Backups:** Periodically mirror the private `payment-proofs` and `expense-receipts` buckets via Supabase Storage API or S3-compatible sync to encrypted backup storage.
- **Disaster Recovery Drill:** Restore SQL dump into a staging Supabase project, verify `group_financial_summary.verified_balance` matches the sum of `ledger_entries`, and confirm latest `bank_reconciliations` snapshot matches.
