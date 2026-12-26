import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function assert(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exitCode = 1;
    throw new Error(msg);
  }
  console.log("PASS:", msg);
}

async function main() {
  loadEnvFile(path.join(process.cwd(), ".env.local"));
  loadEnvFile(path.join(process.cwd(), ".env"));

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (
    !url ||
    !anonKey ||
    !serviceRoleKey ||
    url.includes("your-project") ||
    anonKey.includes("your-anon-key") ||
    serviceRoleKey.includes("your-service-role")
  ) {
    console.log(
      "[test:rls] SKIPPED: Chưa cấu hình đủ NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY trong .env.local."
    );
    console.log(
      "[test:rls] Sau khi cấu hình Supabase và chạy migration supabase/migrations/20261226_learning_progress_and_rls.sql, chạy lại: npm run test:rls"
    );
    return;
  }

  const adminClient = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const anonClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const ts = Date.now();
  const emailA = `rls-user-a-${ts}@example.com`;
  const emailB = `rls-user-b-${ts}@example.com`;
  const emailAdmin = `rls-admin-${ts}@example.com`;
  const testPassword = `RlsTest#${ts}`;
  const createdIds = [];

  try {
    // Provision temporary users
    const { data: uA, error: eA } = await adminClient.auth.admin.createUser({
      email: emailA,
      password: testPassword,
      email_confirm: true,
      user_metadata: { name: "RLS User A" },
    });
    if (eA || !uA.user) throw new Error(`Create User A failed: ${eA?.message}`);
    createdIds.push(uA.user.id);

    const { data: uB, error: eB } = await adminClient.auth.admin.createUser({
      email: emailB,
      password: testPassword,
      email_confirm: true,
      user_metadata: { name: "RLS User B" },
    });
    if (eB || !uB.user) throw new Error(`Create User B failed: ${eB?.message}`);
    createdIds.push(uB.user.id);

    const { data: uAdm, error: eAdm } = await adminClient.auth.admin.createUser({
      email: emailAdmin,
      password: testPassword,
      email_confirm: true,
      user_metadata: { name: "RLS Admin" },
    });
    if (eAdm || !uAdm.user)
      throw new Error(`Create Admin failed: ${eAdm?.message}`);
    createdIds.push(uAdm.user.id);

    // Promote uAdm to admin via service_role
    await adminClient
      .from("profiles")
      .upsert({
        id: uAdm.user.id,
        email: emailAdmin,
        name: "RLS Admin",
        role: "admin",
      });

    // Sign in as User A, User B, Admin
    const { data: sA } = await anonClient.auth.signInWithPassword({
      email: emailA,
      password: testPassword,
    });
    const { data: sB } = await anonClient.auth.signInWithPassword({
      email: emailB,
      password: testPassword,
    });
    const { data: sAdm } = await anonClient.auth.signInWithPassword({
      email: emailAdmin,
      password: testPassword,
    });

    const clientA = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${sA.session.access_token}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const clientB = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${sB.session.access_token}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const clientAdmin = createClient(url, anonKey, {
      global: {
        headers: { Authorization: `Bearer ${sAdm.session.access_token}` },
      },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 1. Anonymous user sees 0 rows
    const { data: anonProfiles } = await anonClient
      .from("profiles")
      .select("id");
    assert(
      (anonProfiles ?? []).length === 0,
      "Anon client cannot read public.profiles (0 rows)"
    );

    // 2. User A inserts own progress & events
    const { error: progAErr } = await clientA
      .from("user_learning_progress")
      .upsert({
        user_id: uA.user.id,
        completed_slugs: ["animals-preschool"],
        total_stars: 3,
      });
    assert(!progAErr, `User A can upsert own user_learning_progress`);

    const { error: evtAErr } = await clientA.from("learning_events").insert([
      {
        user_id: uA.user.id,
        event_type: "lesson_completed",
        lesson_slug: "animals-preschool",
        stars: 3,
        score: 100,
      },
      {
        user_id: uA.user.id,
        event_type: "review_session_completed",
        score: 90,
      },
      {
        user_id: uA.user.id,
        event_type: "placement_completed",
        estimated_level: "A1",
        score: 80,
      },
    ]);
    assert(
      !evtAErr,
      `User A can insert own lesson/review/placement learning_events`
    );

    // 3. User B CANNOT read User A's progress or events
    const { data: bSeesAProg } = await clientB
      .from("user_learning_progress")
      .select("*")
      .eq("user_id", uA.user.id);
    assert(
      (bSeesAProg ?? []).length === 0,
      "User B cannot read User A's user_learning_progress (RLS isolation)"
    );

    const { data: bSeesAEvts } = await clientB
      .from("learning_events")
      .select("*")
      .eq("user_id", uA.user.id);
    assert(
      (bSeesAEvts ?? []).length === 0,
      "User B cannot read User A's learning_events (RLS isolation)"
    );

    // 4. User B CANNOT spoof User A's user_id on insert
    const { error: spoofErr } = await clientB.from("learning_events").insert({
      user_id: uA.user.id,
      event_type: "lesson_completed",
      lesson_slug: "spoof",
    });
    assert(
      Boolean(spoofErr),
      "User B blocked from inserting learning_events with User A's user_id"
    );

    // 5. User A CANNOT self-escalate role to 'admin'
    const { error: escErr } = await clientA
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", uA.user.id);
    assert(
      Boolean(escErr),
      "User A blocked from self-escalating profiles.role to 'admin'"
    );

    // 6. Admin CAN read User A & User B profiles and events
    const { data: admProfiles } = await clientAdmin
      .from("profiles")
      .select("id")
      .in("id", [uA.user.id, uB.user.id]);
    assert(
      (admProfiles ?? []).length === 2,
      "Admin JWT can read all users' profiles via is_admin() RLS policy"
    );

    const { data: admEvents } = await clientAdmin
      .from("learning_events")
      .select("id")
      .eq("user_id", uA.user.id);
    assert(
      (admEvents ?? []).length === 3,
      "Admin JWT can read users' learning_events for analytics"
    );

    console.log("\nALL SUPABASE RLS SECURITY CHECKS PASSED!");
  } finally {
    for (const id of createdIds) {
      await adminClient.auth.admin.deleteUser(id).catch(() => {});
    }
  }
}

main().catch((err) => {
  console.error("[test:rls] FAILED:", err.message || err);
  process.exit(1);
});
