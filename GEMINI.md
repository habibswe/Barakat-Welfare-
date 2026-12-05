# Project Memory & Context Instructions

Before doing broad codebase searches or reading multiple files to understand this project, read [`PROJECT_PRD.md`](./PROJECT_PRD.md) first — it contains the full PRD, architecture, database schema, RPC inventory, route map, financial/security invariants, deployment setup, and recent customizations.

## Rules for Maintaining Project Context

1. **Read First:** In any new session or after compaction, read `PROJECT_PRD.md` before exploring `src/` or `supabase/` unless you already know the exact file to edit.
2. **Keep It Updated:** Whenever you add or modify database migrations, RPCs, routes, environment variables, auth rules, or major features, update the relevant section of `PROJECT_PRD.md` so it never goes stale.
3. **Follow Next.js Rules:** Respect `AGENTS.md` (read relevant docs in `node_modules/next/dist/docs/` before writing Next.js code, and never delete the Next.js-managed marker block in `AGENTS.md`).
4. **Protect Financial Invariants:** Never use floating-point math for BDT (always use integer poisha helpers in `src/lib/finance/money.ts`), never allow deposit self-approval, never bypass RLS/RPC atomic checks, and never expose `SUPABASE_SECRET_KEY` or `payment-proofs` access to non-admin users.
