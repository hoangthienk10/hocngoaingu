import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const SCRYPT_KEYLEN = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 };

interface LocalUserRecord {
  id: string;
  username: string | null;
  email: string;
  phone?: string | null;
  contactType: "email" | "phone";
  verified: boolean;
  verifiedAt: string | null;
  name: string;
  role: "user" | "admin";
  estimatedLevel: string | null;
  createdAt: string;
  lastActiveAt: string;
  completedLessonsCount: number;
  stage: "preschool" | "primary_1_2" | "primary_3_5";
  mascot: "bear" | "bunny" | "cat" | "fox" | "dino" | "panda";
  passwordHash: string;
  salt: string;
}

function loadEnvFile(filePath: string): void {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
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

function hashScrypt(password: string, salt: string): string {
  const derived = crypto
    .scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_OPTIONS)
    .toString("hex");
  return `scrypt:${derived}`;
}

async function seedSupabaseAdmin(config: {
  supabaseUrl: string;
  serviceRoleKey: string;
  username: string;
  email: string;
  password: string;
  resetPassword: boolean;
}): Promise<void> {
  const baseUrl = config.supabaseUrl.replace(/\/+$/, "");
  const headers = {
    apikey: config.serviceRoleKey,
    Authorization: `Bearer ${config.serviceRoleKey}`,
    "Content-Type": "application/json",
  };

  console.log("[seed-admin] Supabase service role detected. Checking auth user...");

  const listRes = await fetch(
    `${baseUrl}/auth/v1/admin/users?page=1&per_page=200`,
    { headers }
  );
  if (!listRes.ok) {
    throw new Error(
      `Failed to query Supabase Auth users (${listRes.status}): ${await listRes.text()}`
    );
  }
  const listData = (await listRes.json()) as {
    users?: { id: string; email?: string }[];
  };
  let targetUser = (listData.users ?? []).find(
    (u) => u.email?.toLowerCase() === config.email
  );

  if (!targetUser) {
    const createRes = await fetch(`${baseUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        email: config.email,
        password: config.password,
        email_confirm: true,
        user_metadata: {
          name: "Quản trị viên Hệ thống",
          username: config.username,
        },
      }),
    });
    if (!createRes.ok) {
      throw new Error(
        `Failed to create Supabase Auth admin (${createRes.status}): ${await createRes.text()}`
      );
    }
    targetUser = (await createRes.json()) as { id: string; email?: string };
    console.log(
      `[seed-admin] Created Supabase Auth user (${targetUser.id}) for ${config.email}`
    );
  } else if (config.resetPassword) {
    const updateRes = await fetch(
      `${baseUrl}/auth/v1/admin/users/${targetUser.id}`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({ password: config.password }),
      }
    );
    if (!updateRes.ok) {
      throw new Error(
        `Failed to reset Supabase password (${updateRes.status}): ${await updateRes.text()}`
      );
    }
    console.log(
      `[seed-admin] Reset password for existing Supabase Auth user (${targetUser.id})`
    );
  } else {
    console.log(
      `[seed-admin] Existing Supabase Auth user found (${targetUser.id}). Keeping existing password (pass --reset-password to overwrite).`
    );
  }

  const profileRes = await fetch(`${baseUrl}/rest/v1/profiles`, {
    method: "POST",
    headers: {
      ...headers,
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify({
      id: targetUser.id,
      email: config.email,
      username: config.username,
      name: "Quản trị viên Hệ thống",
      role: "admin",
    }),
  });
  if (!profileRes.ok) {
    throw new Error(
      `Failed to upsert Supabase profile (${profileRes.status}): ${await profileRes.text()}`
    );
  }

  console.log(
    `[seed-admin] Upserted Supabase profile role="admin", username="${config.username}" successfully.`
  );
}

function seedLocalServerDb(config: {
  username: string;
  email: string;
  password: string;
  resetPassword: boolean;
}): void {
  const dbDir = path.join(process.cwd(), ".data");
  const dbFile = path.join(dbDir, "users-db.json");

  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  let users: LocalUserRecord[] = [];
  if (fs.existsSync(dbFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(dbFile, "utf8"));
      if (Array.isArray(parsed)) {
        users = parsed as LocalUserRecord[];
      }
    } catch {
      users = [];
    }
  }

  const existingIdx = users.findIndex(
    (u) =>
      u.username?.toLowerCase() === config.username ||
      u.email.toLowerCase() === config.email
  );

  const nowIso = new Date().toISOString();

  if (existingIdx === -1) {
    const salt = crypto.randomBytes(16).toString("hex");
    const newAdmin: LocalUserRecord = {
      id: `usr_admin_${crypto.randomBytes(4).toString("hex")}`,
      username: config.username,
      email: config.email,
      phone: null,
      contactType: "email",
      verified: true,
      verifiedAt: nowIso,
      name: "Quản trị viên Hệ thống",
      role: "admin",
      estimatedLevel: "C1",
      createdAt: nowIso,
      lastActiveAt: nowIso,
      completedLessonsCount: 0,
      stage: "primary_3_5",
      mascot: "panda",
      passwordHash: hashScrypt(config.password, salt),
      salt,
    };

    users.unshift(newAdmin);
    fs.writeFileSync(dbFile, JSON.stringify(users, null, 2), "utf8");
    console.log(
      `[seed-admin] Created admin account in .data/users-db.json: username="${config.username}", email="${config.email}", id="${newAdmin.id}" (scrypt hashed).`
    );
    return;
  }

  const existing = users[existingIdx];
  const updated: LocalUserRecord = {
    ...existing,
    username: config.username,
    email: config.email,
    role: "admin",
    verified: true,
    lastActiveAt: nowIso,
  };

  if (config.resetPassword) {
    const freshSalt = crypto.randomBytes(16).toString("hex");
    updated.salt = freshSalt;
    updated.passwordHash = hashScrypt(config.password, freshSalt);
    console.log(
      `[seed-admin] Updated existing user "${existing.id}" -> role="admin", username="${config.username}" and reset password hash (scrypt).`
    );
  } else {
    console.log(
      `[seed-admin] Existing user "${existing.id}" ensured role="admin", username="${config.username}". Password unchanged (pass --reset-password to overwrite).`
    );
  }

  users[existingIdx] = updated;
  fs.writeFileSync(dbFile, JSON.stringify(users, null, 2), "utf8");
}

async function main() {
  const cwd = process.cwd();
  loadEnvFile(path.join(cwd, ".env.local"));
  loadEnvFile(path.join(cwd, ".env"));

  const args = process.argv.slice(2);
  const resetPassword = args.includes("--reset-password");

  const username = (process.env.ADMIN_USERNAME || "admin")
    .trim()
    .toLowerCase();
  const email = (process.env.ADMIN_EMAIL || "admin@example.com")
    .trim()
    .toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();

  if (!password) {
    console.error(
      "[seed-admin] ERROR: Missing ADMIN_PASSWORD environment variable."
    );
    console.error(
      "Set ADMIN_PASSWORD in .env.local (gitignored) or pass it via shell env before running this script."
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error(
      "[seed-admin] ERROR: ADMIN_PASSWORD must be at least 8 characters."
    );
    process.exit(1);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (supabaseUrl && serviceRoleKey) {
    await seedSupabaseAdmin({
      supabaseUrl,
      serviceRoleKey,
      username,
      email,
      password,
      resetPassword,
    });
  } else {
    console.log(
      "[seed-admin] INFO: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not configured -> seeding local server DB (.data/users-db.json)."
    );
    seedLocalServerDb({
      username,
      email,
      password,
      resetPassword,
    });
  }
}

main().catch((err) => {
  console.error("[seed-admin] FAILED:", err);
  process.exit(1);
});
