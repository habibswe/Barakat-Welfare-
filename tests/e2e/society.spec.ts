import { expect, test, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const k = trimmed.slice(0, eqIdx).trim();
    const v = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, "");
    if (!(k in process.env)) {
      process.env[k] = v;
    }
  }
}

loadEnvLocal();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY!;

// Valid minimal 1x1 transparent PNG bytes
const VALID_PNG_BYTES = Buffer.from(
  "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
  "hex"
);

const TEST_PASSWORD = "TestPassword123!";
const RUN_TAG = `${Date.now()}`;

const USERS = {
  admin1: { email: `admin1.${RUN_TAG}@barakat-test.local`, name: "Admin One" },
  admin2: { email: `admin2.${RUN_TAG}@barakat-test.local`, name: "Admin Two" },
  member1: { email: `member1.${RUN_TAG}@barakat-test.local`, name: "Member One" },
  member2: { email: `member2.${RUN_TAG}@barakat-test.local`, name: "Member Two" },
};

let adminClient: SupabaseClient;
let groupId = "";
const userIds: Record<keyof typeof USERS, string> = {
  admin1: "",
  admin2: "",
  member1: "",
  member2: "",
};
const memberIds: Record<keyof typeof USERS, string> = {
  admin1: "",
  admin2: "",
  member1: "",
  member2: "",
};

async function createAuthedClient(email: string): Promise<SupabaseClient> {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await client.auth.signInWithPassword({
    email,
    password: TEST_PASSWORD,
  });
  if (error) {
    throw new Error(`Sign-in failed for ${email}: ${error.message}`);
  }
  return client;
}

async function loginInBrowser(page: Page, email: string) {
  await page.goto("/login");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', TEST_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), {
    timeout: 15_000,
  });
}

test.describe.serial("Barakat Welfare Society E2E & Security Suite", () => {
  test.beforeAll(async () => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SECRET_KEY) {
      throw new Error(
        "Local Supabase env vars missing in .env.local for Playwright E2E suite."
      );
    }

    adminClient = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: group, error: gErr } = await adminClient
      .from("groups")
      .select("id")
      .eq("slug", "barakat-welfare-society")
      .single();

    if (gErr || !group) {
      throw new Error(`Society group missing: ${gErr?.message}`);
    }
    groupId = group.id;

    // Reset financial data for isolated deterministic test run
    await adminClient.from("contribution_allocations").delete().eq("group_id", groupId);
    await adminClient.from("payment_proofs").delete().eq("group_id", groupId);
    await adminClient.from("ledger_entries").delete().eq("group_id", groupId);
    await adminClient.from("bank_reconciliations").delete().eq("group_id", groupId);
    await adminClient.from("audit_logs").delete().eq("group_id", groupId);
    await adminClient.from("deposits").delete().eq("group_id", groupId);
    await adminClient.from("expenses").delete().eq("group_id", groupId);
    await adminClient.from("contributions").delete().eq("group_id", groupId);

    // Provision 2 admins and 2 members
    const roleMap: Record<keyof typeof USERS, "ADMIN" | "MEMBER"> = {
      admin1: "ADMIN",
      admin2: "ADMIN",
      member1: "MEMBER",
      member2: "MEMBER",
    };

    for (const key of Object.keys(USERS) as Array<keyof typeof USERS>) {
      const { email, name } = USERS[key];
      const { data: created, error: uErr } = await adminClient.auth.admin.createUser({
        email,
        password: TEST_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: name },
      });
      if (uErr || !created.user) {
        throw new Error(`Failed creating test user ${email}: ${uErr?.message}`);
      }
      userIds[key] = created.user.id;

      const { data: gm, error: mErr } = await adminClient
        .from("group_members")
        .insert({
          group_id: groupId,
          user_id: created.user.id,
          role: roleMap[key],
          status: "ACTIVE",
          joined_month: "2026-01-01",
          activated_at: new Date().toISOString(),
        })
        .select("id")
        .single();

      if (mErr || !gm) {
        throw new Error(`Failed inserting group_member for ${email}: ${mErr?.message}`);
      }
      memberIds[key] = gm.id;
    }
  });

  test("1. Unauthenticated users are redirected from protected routes and public signup is disabled", async ({
    page,
  }) => {
    for (const route of [
      "/dashboard",
      "/contributions",
      "/submit-deposit",
      "/admin/dashboard",
      "/admin/deposits",
    ]) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/);
    }

    const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: signUpErr } = await anonClient.auth.signUp({
      email: `attacker.${RUN_TAG}@barakat-test.local`,
      password: TEST_PASSWORD,
    });
    expect(signUpErr).not.toBeNull();
  });

  test("2. Member cannot access admin pages, cannot create expenses, and cannot read payment proofs", async ({
    page,
  }) => {
    await loginInBrowser(page, USERS.member1.email);
    await expect(page).toHaveURL(/\/dashboard/);

    // Attempting admin routes redirects member back to /dashboard
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/admin/deposits");
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/admin/expenses");
    await expect(page).toHaveURL(/\/dashboard/);

    // Member cannot create expenses via API
    const expResp = await page.request.post("/api/expenses", {
      multipart: {
        amount: "500.00",
        category: "Administrative",
        description: "Unauthorized expense test",
        expenseDate: "2026-12-05",
      },
    });
    expect(expResp.status()).toBe(403);

    // Member cannot submit deposit for another user at DB level
    const member1Client = await createAuthedClient(USERS.member1.email);
    const { error: spoofErr } = await member1Client.from("deposits").insert({
      group_id: groupId,
      member_id: memberIds.member2,
      submitted_by: userIds.member2,
      amount: 5000,
      deposit_date: "2026-12-05",
      bank_reference: `SPOOF-${RUN_TAG}`,
    });
    expect(spoofErr).not.toBeNull();
  });

  test("3. Member submits deposit -> pending does not affect balance -> member blocked from proof -> admin views proof & approves", async ({
    page,
  }) => {
    await loginInBrowser(page, USERS.member1.email);
    await page.goto("/submit-deposit");

    const ref = `TXN-M1-${RUN_TAG}`;
    await page.fill("#deposit-amount", "5000.00");
    await page.fill("#deposit-date", "2026-12-05");
    await page.fill("#deposit-bank-ref", ref);
    await page.setInputFiles("#deposit-proof", {
      name: "slip.png",
      mimeType: "image/png",
      buffer: VALID_PNG_BYTES,
    });
    await page.click('button[type="submit"]');

    await expect(
      page.getByText(/Deposit submitted and marked as PENDING/i)
    ).toBeVisible({ timeout: 15_000 });

    // Verified balance on dashboard MUST still be ৳0 while deposit is PENDING
    await page.goto("/dashboard");
    await expect(page.getByText("Verified Group Balance")).toBeVisible();
    await expect(page.locator("text=৳0").first()).toBeVisible();

    // Find submitted deposit ID
    const { data: depositRow } = await adminClient
      .from("deposits")
      .select("id")
      .eq("bank_reference", ref)
      .single();
    expect(depositRow).not.toBeNull();
    const depositId = depositRow!.id;

    // Member CANNOT read payment_proofs API or DB table or Storage object (even their own!)
    const proofApiAsMember = await page.request.get(
      `/api/admin/deposits/${depositId}/proof`
    );
    expect(proofApiAsMember.status()).toBe(403);

    const member1Client = await createAuthedClient(USERS.member1.email);
    const { data: memberProofRows } = await member1Client
      .from("payment_proofs")
      .select("*");
    expect(memberProofRows ?? []).toHaveLength(0);

    const { data: proofMeta } = await adminClient
      .from("payment_proofs")
      .select("storage_path")
      .eq("deposit_id", depositId)
      .single();
    const { data: memberSigned, error: memberSignErr } = await member1Client.storage
      .from("payment-proofs")
      .createSignedUrl(proofMeta!.storage_path, 60);
    expect(memberSigned).toBeNull();
    expect(memberSignErr).not.toBeNull();

    // Sign in as Admin 1 -> view slip & approve
    await page.context().clearCookies();
    await loginInBrowser(page, USERS.admin1.email);
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await page.goto("/admin/deposits");

    await expect(page.getByText(ref)).toBeVisible();
    await page.getByRole("button", { name: /View Slip/i }).first().click();
    await expect(page.getByRole("dialog", { name: "Deposit Proof Viewer" })).toBeVisible();
    await page.getByRole("button", { name: "Close", exact: true }).click();

    await page.getByRole("button", { name: "Approve" }).first().click();
    await page.getByRole("button", { name: "Approve & Credit Ledger" }).click();

    await expect(page.getByText(/Deposit approved and credited/i)).toBeVisible({
      timeout: 15_000,
    });

    // Verified balance is now ৳5,000 and exactly 1 ledger entry exists
    const { data: ledgerRows } = await adminClient
      .from("ledger_entries")
      .select("*")
      .eq("deposit_id", depositId);
    expect(ledgerRows).toHaveLength(1);

    await page.goto("/admin/dashboard");
    await expect(page.getByText("৳5,000").first()).toBeVisible();
  });

  test("4. Self-approval blocked, rejection keeps balance unchanged, and concurrent double-approval creates only 1 ledger credit", async () => {
    const admin1Client = await createAuthedClient(USERS.admin1.email);
    const admin2Client = await createAuthedClient(USERS.admin2.email);
    const member2Client = await createAuthedClient(USERS.member2.email);

    // Admin 1 submits their own deposit
    const selfPath = `${groupId}/${userIds.admin1}/self-${RUN_TAG}.png`;
    await admin1Client.storage
      .from("payment-proofs")
      .upload(selfPath, VALID_PNG_BYTES, { contentType: "image/png" });

    const { data: selfDepId, error: selfSubErr } = await admin1Client.rpc(
      "submit_deposit",
      {
        p_group_id: groupId,
        p_amount: "5000.00",
        p_deposit_date: "2026-12-05",
        p_bank_reference: `SELF-${RUN_TAG}`,
        p_note: "Admin 1 monthly deposit",
        p_requested_allocations: [{ year: 2026, month: 12, amount: "5000.00" }],
        p_storage_path: selfPath,
        p_original_filename: "self.png",
        p_mime_type: "image/png",
        p_file_size_bytes: VALID_PNG_BYTES.length,
      }
    );
    expect(selfSubErr).toBeNull();

    // Admin 1 CANNOT approve their own deposit
    const { error: selfApproveErr } = await admin1Client.rpc("approve_deposit", {
      p_deposit_id: selfDepId,
      p_allocations: null,
    });
    expect(selfApproveErr?.message).toMatch(/cannot approve their own/i);

    // Admin 2 CAN approve Admin 1's deposit
    const { error: peerApproveErr } = await admin2Client.rpc("approve_deposit", {
      p_deposit_id: selfDepId,
      p_allocations: null,
    });
    expect(peerApproveErr).toBeNull();

    // Member 2 submits deposit for concurrent approval test + another for rejection
    const concPath = `${groupId}/${userIds.member2}/conc-${RUN_TAG}.png`;
    await member2Client.storage
      .from("payment-proofs")
      .upload(concPath, VALID_PNG_BYTES, { contentType: "image/png" });

    const { data: concDepId } = await member2Client.rpc("submit_deposit", {
      p_group_id: groupId,
      p_amount: "5000.00",
      p_deposit_date: "2026-12-05",
      p_bank_reference: `CONC-${RUN_TAG}`,
      p_note: "Concurrent test",
      p_requested_allocations: [{ year: 2026, month: 12, amount: "5000.00" }],
      p_storage_path: concPath,
      p_original_filename: "conc.png",
      p_mime_type: "image/png",
      p_file_size_bytes: VALID_PNG_BYTES.length,
    });

    // Fire concurrent approvals from Admin 1 and Admin 2 simultaneously
    const [r1, r2] = await Promise.all([
      admin1Client.rpc("approve_deposit", { p_deposit_id: concDepId, p_allocations: null }),
      admin2Client.rpc("approve_deposit", { p_deposit_id: concDepId, p_allocations: null }),
    ]);

    const successes = [r1, r2].filter((r) => !r.error);
    const failures = [r1, r2].filter((r) => Boolean(r.error));
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);

    const { data: concLedger } = await adminClient
      .from("ledger_entries")
      .select("id")
      .eq("deposit_id", concDepId);
    expect(concLedger).toHaveLength(1);

    // Rejection does not alter verified balance
    const rejPath = `${groupId}/${userIds.member2}/rej-${RUN_TAG}.png`;
    await member2Client.storage
      .from("payment-proofs")
      .upload(rejPath, VALID_PNG_BYTES, { contentType: "image/png" });

    const { data: rejDepId } = await member2Client.rpc("submit_deposit", {
      p_group_id: groupId,
      p_amount: "9000.00",
      p_deposit_date: "2026-12-05",
      p_bank_reference: `REJ-${RUN_TAG}`,
      p_note: null,
      p_requested_allocations: [],
      p_storage_path: rejPath,
      p_original_filename: "rej.png",
      p_mime_type: "image/png",
      p_file_size_bytes: VALID_PNG_BYTES.length,
    });

    const { data: beforeSummary } = await adminClient
      .from("group_financial_summary")
      .select("verified_balance")
      .eq("group_id", groupId)
      .single();

    const { error: rejErr } = await admin1Client.rpc("reject_deposit", {
      p_deposit_id: rejDepId,
      p_reason: "Unreadable bank reference",
    });
    expect(rejErr).toBeNull();

    const { data: afterSummary } = await adminClient
      .from("group_financial_summary")
      .select("verified_balance")
      .eq("group_id", groupId)
      .single();

    expect(afterSummary?.verified_balance).toBe(beforeSummary?.verified_balance);
  });

  test("5. Partial payments combine, extra deposits stay unallocated, over-allocation and cross-member allocation are blocked", async () => {
    const admin1Client = await createAuthedClient(USERS.admin1.email);
    const member1Client = await createAuthedClient(USERS.member1.email);

    // Partial deposit #1: ৳2,000 for Jan 2027 (year change!)
    const p1Path = `${groupId}/${userIds.member1}/p1-${RUN_TAG}.png`;
    await member1Client.storage
      .from("payment-proofs")
      .upload(p1Path, VALID_PNG_BYTES, { contentType: "image/png" });
    const { data: p1Id } = await member1Client.rpc("submit_deposit", {
      p_group_id: groupId,
      p_amount: "2000.00",
      p_deposit_date: "2026-12-05",
      p_bank_reference: `PART1-${RUN_TAG}`,
      p_note: null,
      p_requested_allocations: [{ year: 2027, month: 1, amount: "2000.00" }],
      p_storage_path: p1Path,
      p_original_filename: "p1.png",
      p_mime_type: "image/png",
      p_file_size_bytes: VALID_PNG_BYTES.length,
    });
    await admin1Client.rpc("approve_deposit", { p_deposit_id: p1Id, p_allocations: null });

    // Partial deposit #2: ৳3,000 for Jan 2027
    const p2Path = `${groupId}/${userIds.member1}/p2-${RUN_TAG}.png`;
    await member1Client.storage
      .from("payment-proofs")
      .upload(p2Path, VALID_PNG_BYTES, { contentType: "image/png" });
    const { data: p2Id } = await member1Client.rpc("submit_deposit", {
      p_group_id: groupId,
      p_amount: "3000.00",
      p_deposit_date: "2026-12-05",
      p_bank_reference: `PART2-${RUN_TAG}`,
      p_note: null,
      p_requested_allocations: [{ year: 2027, month: 1, amount: "3000.00" }],
      p_storage_path: p2Path,
      p_original_filename: "p2.png",
      p_mime_type: "image/png",
      p_file_size_bytes: VALID_PNG_BYTES.length,
    });
    await admin1Client.rpc("approve_deposit", { p_deposit_id: p2Id, p_allocations: null });

    // Combined Jan 2027 contribution must be PAID with 5000.00
    const { data: janSummary } = await adminClient
      .from("contribution_summaries")
      .select("approved_allocated_amount, derived_status, due_date")
      .eq("member_id", memberIds.member1)
      .eq("period_year", 2027)
      .eq("period_month", 1)
      .single();
    expect(Number(janSummary?.approved_allocated_amount)).toBe(5000);
    expect(janSummary?.derived_status).toBe("PAID");
    expect(janSummary?.due_date).toBe("2027-01-31");

    // Extra deposit: ৳12,000 with ৳5,000 allocated to Feb 2024 (leap year check!) -> ৳7,000 unallocated
    const extraPath = `${groupId}/${userIds.member1}/extra-${RUN_TAG}.png`;
    await member1Client.storage
      .from("payment-proofs")
      .upload(extraPath, VALID_PNG_BYTES, { contentType: "image/png" });
    const { data: extraId } = await member1Client.rpc("submit_deposit", {
      p_group_id: groupId,
      p_amount: "12000.00",
      p_deposit_date: "2026-12-05",
      p_bank_reference: `EXTRA-${RUN_TAG}`,
      p_note: null,
      p_requested_allocations: [{ year: 2024, month: 2, amount: "5000.00" }],
      p_storage_path: extraPath,
      p_original_filename: "extra.png",
      p_mime_type: "image/png",
      p_file_size_bytes: VALID_PNG_BYTES.length,
    });
    await admin1Client.rpc("approve_deposit", {
      p_deposit_id: extraId,
      p_allocations: null,
    });

    const { data: extraSummary } = await adminClient
      .from("deposit_summaries")
      .select("allocated_amount, unallocated_amount")
      .eq("id", extraId)
      .single();
    expect(Number(extraSummary?.allocated_amount)).toBe(5000);
    expect(Number(extraSummary?.unallocated_amount)).toBe(7000);

    // Leap year Feb 2024 due_date verification
    const { data: febLeap } = await adminClient
      .from("contribution_summaries")
      .select("due_date, derived_status")
      .eq("member_id", memberIds.member1)
      .eq("period_year", 2024)
      .eq("period_month", 2)
      .single();
    expect(febLeap?.due_date).toBe("2024-02-29");
    expect(febLeap?.derived_status).toBe("PAID");

    // Over-allocation (> remaining 7,000) MUST fail
    const { error: overAllocErr } = await member1Client.rpc(
      "allocate_approved_deposit",
      {
        p_deposit_id: extraId,
        p_year: 2027,
        p_month: 2,
        p_amount: "7001.00",
      }
    );
    expect(overAllocErr).not.toBeNull();

    // Cross-member allocation MUST fail at DB constraint/trigger level
    const { data: m2Contrib } = await adminClient
      .from("contributions")
      .select("id")
      .eq("member_id", memberIds.member2)
      .limit(1)
      .single();

    const { error: crossMemberErr } = await adminClient
      .from("contribution_allocations")
      .insert({
        group_id: groupId,
        deposit_id: extraId,
        contribution_id: m2Contrib!.id,
        member_id: memberIds.member1,
        allocated_amount: 1000,
        allocated_by: userIds.admin1,
      });
    expect(crossMemberErr).not.toBeNull();
  });

  test("6. Expenses, reversals, bank reconciliation, and audit logs work accurately", async () => {
    const admin1Client = await createAuthedClient(USERS.admin1.email);

    const { data: before } = await adminClient
      .from("group_financial_summary")
      .select("verified_balance")
      .eq("group_id", groupId)
      .single();
    const initialBalance = Number(before?.verified_balance ?? 0);

    // Post expense of ৳2,500
    const { data: expId, error: expErr } = await admin1Client.rpc("post_expense", {
      p_group_id: groupId,
      p_amount: "2500.00",
      p_category: "Bank Charges",
      p_description: "Annual bank maintenance fee",
      p_expense_date: "2026-12-05",
      p_receipt_path: null,
    });
    expect(expErr).toBeNull();

    const { data: afterExp } = await adminClient
      .from("group_financial_summary")
      .select("verified_balance")
      .eq("group_id", groupId)
      .single();
    expect(Number(afterExp?.verified_balance)).toBe(initialBalance - 2500);

    // Reverse expense -> restores balance
    const { error: revErr } = await admin1Client.rpc("reverse_expense", {
      p_expense_id: expId,
      p_reason: "Duplicate fee refunded by bank",
    });
    expect(revErr).toBeNull();

    const { data: afterRev } = await adminClient
      .from("group_financial_summary")
      .select("verified_balance")
      .eq("group_id", groupId)
      .single();
    expect(Number(afterRev?.verified_balance)).toBe(initialBalance);

    // Bank reconciliation computes difference accurately without altering ledger
    const bankStatementBalance = initialBalance + 1250.5;
    const { data: reconId, error: reconErr } = await admin1Client.rpc(
      "record_bank_reconciliation",
      {
        p_group_id: groupId,
        p_statement_date: "2026-12-05",
        p_bank_balance: bankStatementBalance.toFixed(2),
        p_notes: "Unrecorded bank profit",
      }
    );
    expect(reconErr).toBeNull();

    const { data: reconRow } = await adminClient
      .from("bank_reconciliations")
      .select("bank_balance, ledger_balance, difference")
      .eq("id", reconId)
      .single();
    expect(Number(reconRow?.ledger_balance)).toBe(initialBalance);
    expect(Number(reconRow?.difference)).toBe(1250.5);

    // Audit logs recorded critical events
    const { data: logs } = await adminClient
      .from("audit_logs")
      .select("action")
      .eq("group_id", groupId);
    const actions = new Set((logs ?? []).map((l) => l.action));
    expect(actions.has("DEPOSIT_SUBMITTED")).toBe(true);
    expect(actions.has("DEPOSIT_APPROVED")).toBe(true);
    expect(actions.has("DEPOSIT_REJECTED")).toBe(true);
    expect(actions.has("EXPENSE_POSTED")).toBe(true);
    expect(actions.has("EXPENSE_REVERSED")).toBe(true);
    expect(actions.has("BANK_RECONCILED")).toBe(true);
  });
});
