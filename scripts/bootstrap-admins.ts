/**
 * One-time bootstrap script for Barakat Welfare Society.
 * Provisions the initial two administrator accounts using environment variables.
 * Never hardcode credentials or commit .env.local.
 *
 * Usage:
 *   npx tsx scripts/bootstrap-admins.ts
 */

import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

function loadDotEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const rawVal = trimmed.slice(eqIndex + 1).trim();
    const val = rawVal.replace(/^['"]|['"]$/g, "");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadDotEnvLocal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

  if (!url || !secretKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local or environment."
    );
  }

  const adminInputs = [
    {
      email: process.env.ADMIN_1_EMAIL?.trim(),
      name: process.env.ADMIN_1_NAME?.trim() || "Primary Administrator",
      password: process.env.ADMIN_1_PASSWORD,
    },
    {
      email: process.env.ADMIN_2_EMAIL?.trim(),
      name: process.env.ADMIN_2_NAME?.trim() || "Secondary Administrator",
      password: process.env.ADMIN_2_PASSWORD,
    },
  ];

  if (!adminInputs[0]?.email || !adminInputs[1]?.email) {
    throw new Error(
      "ADMIN_1_EMAIL and ADMIN_2_EMAIL must be configured to bootstrap the two initial administrators."
    );
  }

  if (adminInputs[0].email.toLowerCase() === adminInputs[1].email.toLowerCase()) {
    throw new Error("ADMIN_1_EMAIL and ADMIN_2_EMAIL must be distinct email addresses.");
  }

  const supabase = createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: group, error: groupError } = await supabase
    .from("groups")
    .select("id, name")
    .eq("slug", "barakat-welfare-society")
    .single();

  if (groupError || !group) {
    throw new Error(`Society group not found. Run database migrations first. (${groupError?.message})`);
  }

  const { count: existingAdmins, error: countError } = await supabase
    .from("group_members")
    .select("id", { count: "exact", head: true })
    .eq("group_id", group.id)
    .in("role", ["SUPER_ADMIN", "ADMIN"]);

  if (countError) {
    throw new Error(`Failed to check existing admins: ${countError.message}`);
  }

  if ((existingAdmins ?? 0) >= 2) {
    console.log("Two administrators already exist for Barakat Welfare Society. Skipping bootstrap.");
    return;
  }

  const nowDhakaMonth = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
  const joinedMonth = `${nowDhakaMonth}-01`;

  for (const [index, admin] of adminInputs.entries()) {
    const email = admin.email!;
    const assignedRole = index === 0 ? "SUPER_ADMIN" : "ADMIN";
    let userId: string | null = null;
    let status: "ACTIVE" | "INVITED" = "INVITED";

    if (admin.password) {
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email,
        password: admin.password,
        email_confirm: true,
        user_metadata: { full_name: admin.name },
      });
      if (createErr) {
        throw new Error(`Failed creating admin ${email}: ${createErr.message}`);
      }
      userId = created.user.id;
      status = "ACTIVE";
    } else {
      const { data: invited, error: inviteErr } = await supabase.auth.admin.inviteUserByEmail(
        email,
        {
          data: { full_name: admin.name },
          redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
        }
      );
      if (inviteErr) {
        throw new Error(`Failed inviting admin ${email}: ${inviteErr.message}`);
      }
      userId = invited.user.id;
      status = "INVITED";
    }

    const { data: memberRow, error: memberErr } = await supabase
      .from("group_members")
      .upsert(
        {
          group_id: group.id,
          user_id: userId,
          role: assignedRole,
          status,
          joined_month: joinedMonth,
          activated_at: status === "ACTIVE" ? new Date().toISOString() : null,
        },
        { onConflict: "group_id,user_id" }
      )
      .select("id")
      .single();

    if (memberErr || !memberRow) {
      throw new Error(`Failed assigning ${assignedRole} role to ${email}: ${memberErr?.message}`);
    }

    await supabase.from("audit_logs").insert({
      group_id: group.id,
      actor_user_id: userId,
      action: "ADMIN_BOOTSTRAPPED",
      entity_type: "group_members",
      entity_id: memberRow.id,
      metadata: { role: assignedRole, mode: admin.password ? "password" : "invite" },
    });

    console.log(`Provisioned admin (${status}): ${email}`);
  }

  console.log("Initial two administrators provisioned successfully.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
