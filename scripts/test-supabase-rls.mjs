import dns from "node:dns";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // Ignore
}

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

async function runWithExistingAccounts(url, anonKey) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (!adminEmail || !adminPassword) {
    console.log(
      "[test:rls] SKIPPED: Thiếu ADMIN_EMAIL/ADMIN_PASSWORD hoặc SUPABASE_SERVICE_ROLE_KEY để chạy test RLS."
    );
    return;
  }

  const anonClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Anon client cannot read public.profiles or learning tables
  const { data: anonProfiles, error: anonErr } = await anonClient
    .from("profiles")
    .select("id");
  assert(
    Boolean(anonErr) || (anonProfiles ?? []).length === 0,
    "Anon client blocked from reading public.profiles"
  );

  // 2. Sign in as Admin & Regular Learner (Bé Bông)
  const { data: sAdm, error: eAdm } = await anonClient.auth.signInWithPassword({
    email: adminEmail,
    password: adminPassword,
  });
  assert(
    !eAdm && Boolean(sAdm.session),
    `Admin login via Supabase Auth succeeds (${adminEmail})`
  );

  const { data: sUser, error: eUser } =
    await anonClient.auth.signInWithPassword({
      email: "phone.0912345678@tienganhchobe.vn",
      password: "123456",
    });
  assert(
    !eUser && Boolean(sUser.session),
    "Demo learner login via Supabase Auth succeeds (0912345678)"
  );

  const adminId = sAdm.user.id;
  const userId = sUser.user.id;

  const clientAdmin = createClient(url, anonKey, {
    global: {
      headers: { Authorization: `Bearer ${sAdm.session.access_token}` },
    },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const clientUser = createClient(url, anonKey, {
    global: {
      headers: { Authorization: `Bearer ${sUser.session.access_token}` },
    },
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 3. Learner sees ONLY own profile (cannot see Admin's profile)
  const { data: userVisibleProfiles } = await clientUser
    .from("profiles")
    .select("id, role");
  assert(
    (userVisibleProfiles ?? []).length === 1 &&
      userVisibleProfiles[0].id === userId,
    "Learner RLS isolation: sees ONLY own profile (0 other users visible)"
  );

  // 4. Learner CANNOT escalate own role to 'admin'
  const { error: escErr } = await clientUser
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", userId);
  assert(
    Boolean(escErr),
    `Learner blocked from self-escalating role to 'admin' (${escErr?.message})`
  );

  // 5. Learner CANNOT spoof Admin's user_id when inserting learning_events
  const { error: spoofErr } = await clientUser.from("learning_events").insert({
    user_id: adminId,
    event_type: "lesson_completed",
    lesson_slug: "rls-spoof-attempt",
  });
  assert(
    Boolean(spoofErr),
    `Learner blocked from inserting learning_events for another user_id (${spoofErr?.message})`
  );

  // 6. Learner CAN upsert own progress & insert own learning_events
  const { error: ownProgErr } = await clientUser
    .from("user_learning_progress")
    .upsert({
      user_id: userId,
      stars_by_lesson: { "animals-preschool": 3 },
      completed_slugs: ["animals-preschool"],
      total_stars: 3,
      streak_days: 1,
    });
  assert(!ownProgErr, "Learner can upsert own user_learning_progress under RLS");

  const { error: ownEvtErr } = await clientUser.from("learning_events").insert([
    {
      user_id: userId,
      event_type: "lesson_completed",
      lesson_slug: "animals-preschool",
      stars: 3,
      score: 100,
    },
    {
      user_id: userId,
      event_type: "review_session_completed",
      score: 90,
    },
    {
      user_id: userId,
      event_type: "placement_completed",
      estimated_level: "A1",
      score: 85,
    },
  ]);
  assert(
    !ownEvtErr,
    "Learner can insert own lesson/review/placement learning_events under RLS"
  );

  // 7. Admin CAN read all profiles & learner's learning_events via private.is_admin()
  const { data: admProfiles } = await clientAdmin
    .from("profiles")
    .select("id, role");
  assert(
    (admProfiles ?? []).length >= 2,
    `Admin JWT reads all profiles via private.is_admin() RLS (count=${admProfiles?.length})`
  );

  const { data: admEvents } = await clientAdmin
    .from("learning_events")
    .select("id, event_type")
    .eq("user_id", userId);
  assert(
    (admEvents ?? []).length >= 3,
    `Admin JWT reads learner's learning_events via RLS (count=${admEvents?.length})`
  );

  // 8. Admin CANNOT demote the last admin (enforced by Postgres trigger)
  const { error: demoteLastErr } = await clientAdmin
    .from("profiles")
    .update({ role: "user" })
    .eq("id", adminId);
  assert(
    Boolean(demoteLastErr),
    `Postgres trigger blocks demoting the last admin (${demoteLastErr?.message})`
  );

  console.log("\nALL 8 LIVE SUPABASE RLS SECURITY CHECKS PASSED!");
}

async function main() {
  loadEnvFile(path.join(process.cwd(), ".env.local"));
  loadEnvFile(path.join(process.cwd(), ".env"));

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey || url.includes("your-project")) {
    console.log(
      "[test:rls] SKIPPED: Chưa cấu hình NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_ANON_KEY trong .env.local."
    );
    return;
  }

  await runWithExistingAccounts(url, anonKey);
}

main().catch((err) => {
  console.error("[test:rls] FAILED:", err.message || err);
  process.exit(1);
});
