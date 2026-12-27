import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  EstimatedCefrLevel,
  PublicUserProfile,
  UserPlan,
  UserProfileRecord,
  UserRole,
  UserStatus,
} from "@/types/admin";
import type { ContactType, KidStage, MascotId } from "@/types/kids";

const DB_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DB_DIR, "users-db.json");

const SCRYPT_KEYLEN = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 };

export function generateSaltServer(): string {
  return crypto.randomBytes(16).toString("hex");
}

/**
 * Memory-hard password hashing using Node.js built-in scrypt.
 * Format: "scrypt:<hex>"
 */
export function hashPasswordServer(password: string, salt: string): string {
  const derived = crypto
    .scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_OPTIONS)
    .toString("hex");
  return `scrypt:${derived}`;
}

/**
 * Constant-time password verification supporting scrypt hashes (and legacy sha256 hashes if present).
 */
export function verifyPasswordServer(
  password: string,
  salt: string,
  storedHash: string
): boolean {
  if (!storedHash || !salt) return false;

  if (storedHash.startsWith("scrypt:")) {
    const expectedHex = storedHash.slice("scrypt:".length);
    const derivedBuf = crypto.scryptSync(
      password,
      salt,
      SCRYPT_KEYLEN,
      SCRYPT_OPTIONS
    );
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  }

  // Legacy sha256 fallback for existing records created before scrypt upgrade
  const legacyHash = crypto
    .createHash("sha256")
    .update(`${salt}:${password}`)
    .digest("hex");
  const a = Buffer.from(legacyHash, "utf8");
  const b = Buffer.from(storedHash, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function toPublicProfile(user: UserProfileRecord): PublicUserProfile {
  const { passwordHash: _ph, salt: _s, ...pub } = user;
  return pub;
}

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

/**
 * Initial demo learner records (regular users only — admin accounts must be provisioned
 * explicitly via `scripts/seed-admin.ts` and environment variables, never hardcoded).
 */
function buildInitialDemoLearners(): UserProfileRecord[] {
  const makeLearner = (spec: {
    id: string;
    username?: string | null;
    email: string;
    phone?: string | null;
    contactType: ContactType;
    name: string;
    password: string;
    estimatedLevel: EstimatedCefrLevel;
    stage: KidStage;
    mascot: MascotId;
    createdDaysAgo: number;
    activeDaysAgo: number;
    completedLessonsCount: number;
  }): UserProfileRecord => {
    const salt = generateSaltServer();
    return {
      id: spec.id,
      username: spec.username ?? null,
      email: spec.email.toLowerCase(),
      phone: spec.phone ?? null,
      contactType: spec.contactType,
      verified: true,
      verifiedAt: daysAgoIso(spec.createdDaysAgo),
      name: spec.name,
      role: "user",
      plan: "free",
      status: "active",
      estimatedLevel: spec.estimatedLevel,
      createdAt: daysAgoIso(spec.createdDaysAgo),
      lastActiveAt: daysAgoIso(spec.activeDaysAgo),
      completedLessonsCount: spec.completedLessonsCount,
      stage: spec.stage,
      mascot: spec.mascot,
      passwordHash: hashPasswordServer(spec.password, salt),
      salt,
    };
  };

  return [
    makeLearner({
      id: "kid_demo_bong",
      username: "bebong",
      email: "bong.parent@tienganhchobe.vn",
      phone: "0912345678",
      contactType: "phone",
      name: "Bé Bông",
      password: "123456",
      estimatedLevel: "A1",
      stage: "primary_1_2",
      mascot: "bunny",
      createdDaysAgo: 2,
      activeDaysAgo: 0,
      completedLessonsCount: 3,
    }),
    makeLearner({
      id: "usr_seed_minhkhoi",
      username: null,
      email: "minhkhoi.mom@gmail.com",
      phone: "0987654321",
      contactType: "email",
      name: "Bé Minh Khôi",
      password: "user123",
      estimatedLevel: "Pre-A1",
      stage: "preschool",
      mascot: "dino",
      createdDaysAgo: 4,
      activeDaysAgo: 1,
      completedLessonsCount: 2,
    }),
    makeLearner({
      id: "usr_seed_giahan",
      username: null,
      email: "giahan.dad@gmail.com",
      phone: "0934567890",
      contactType: "phone",
      name: "Bé Gia Hân",
      password: "user123",
      estimatedLevel: "A2",
      stage: "primary_3_5",
      mascot: "cat",
      createdDaysAgo: 6,
      activeDaysAgo: 2,
      completedLessonsCount: 5,
    }),
    makeLearner({
      id: "usr_seed_tuananh",
      username: null,
      email: "tuananh.family@gmail.com",
      phone: null,
      contactType: "email",
      name: "Bé Tuấn Anh",
      password: "user123",
      estimatedLevel: null,
      stage: "preschool",
      mascot: "bear",
      createdDaysAgo: 12,
      activeDaysAgo: 9,
      completedLessonsCount: 0,
    }),
    makeLearner({
      id: "usr_seed_khanhvy",
      username: null,
      email: "khanhvy.hocsinh@gmail.com",
      phone: "0971122334",
      contactType: "email",
      name: "Bé Khánh Vy",
      password: "user123",
      estimatedLevel: "B1",
      stage: "primary_3_5",
      mascot: "fox",
      createdDaysAgo: 1,
      activeDaysAgo: 0,
      completedLessonsCount: 4,
    }),
  ];
}

function ensureDbInitialized(): UserProfileRecord[] {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const seeded = buildInitialDemoLearners();
      fs.writeFileSync(DB_FILE, JSON.stringify(seeded, null, 2), "utf8");
      return seeded;
    }
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const normalized = (parsed as Partial<UserProfileRecord>[]).map((u) => ({
        ...u,
        username: u.username ?? null,
        plan: u.plan ?? "free",
        status: u.status ?? "active",
      })) as UserProfileRecord[];

      // If seed:admin was executed before first app boot, also populate demo learners once
      if (!normalized.some((u) => u.role === "user")) {
        const existingEmails = new Set(
          normalized.map((u) => u.email.toLowerCase())
        );
        const demos = buildInitialDemoLearners().filter(
          (d) => !existingEmails.has(d.email.toLowerCase())
        );
        const merged = [...normalized, ...demos];
        fs.writeFileSync(DB_FILE, JSON.stringify(merged, null, 2), "utf8");
        return merged;
      }

      return normalized;
    }
  } catch {
    // Fallback to in-memory seed if filesystem is read-only
  }
  return buildInitialDemoLearners();
}

export function persistUsersServer(users: UserProfileRecord[]): void {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(users, null, 2), "utf8");
  } catch {
    // Ignore write error in read-only environments
  }
}

export function listAllUsersServer(): UserProfileRecord[] {
  return ensureDbInitialized();
}

export function findUserByIdServer(id: string): UserProfileRecord | null {
  return listAllUsersServer().find((u) => u.id === id) ?? null;
}

export function findUserByIdentifierServer(
  identifier: string
): UserProfileRecord | null {
  const cleaned = identifier.trim().toLowerCase();
  const digits = cleaned.replace(/[\s.-]/g, "");
  const normalizedPhone = digits.startsWith("+84")
    ? "0" + digits.slice(3)
    : digits.startsWith("84") && digits.length >= 11
    ? "0" + digits.slice(2)
    : digits;

  // Map username "admin" directly to configured ADMIN_EMAIL if matched
  const configuredAdminUsername = (
    process.env.ADMIN_USERNAME || "admin"
  ).toLowerCase();
  const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  return (
    listAllUsersServer().find(
      (u) =>
        (u.username && u.username.toLowerCase() === cleaned) ||
        u.email.toLowerCase() === cleaned ||
        (u.phone && u.phone === normalizedPhone) ||
        (cleaned === configuredAdminUsername &&
          Boolean(configuredAdminEmail) &&
          u.email.toLowerCase() === configuredAdminEmail)
    ) ?? null
  );
}

export function createUserServer(input: {
  name: string;
  username?: string | null;
  contact: string;
  contactType: ContactType;
  password: string;
  stage: KidStage;
  mascot: MascotId;
  verifiedAt?: string | null;
}): { ok: true; user: UserProfileRecord } | { ok: false; error: string } {
  const users = listAllUsersServer();
  const existing = findUserByIdentifierServer(input.contact);
  if (existing) {
    return {
      ok: false,
      error:
        input.contactType === "phone"
          ? "Số điện thoại này đã được đăng ký."
          : "Email này đã được đăng ký.",
    };
  }

  const normalizedUsername = input.username?.trim().toLowerCase() || null;
  if (
    normalizedUsername &&
    users.some((u) => u.username?.toLowerCase() === normalizedUsername)
  ) {
    return { ok: false, error: "Tên đăng nhập (username) đã tồn tại." };
  }

  const nowIso = new Date().toISOString();
  const salt = generateSaltServer();
  const email =
    input.contactType === "email"
      ? input.contact.trim().toLowerCase()
      : `${input.contact.replace(/\D/g, "")}@phone.tienganhchobe.vn`;
  const phone = input.contactType === "phone" ? input.contact.trim() : null;

  // SECURITY: Self-registration ALWAYS enforces role = "user".
  const created: UserProfileRecord = {
    id: `usr_${crypto.randomBytes(6).toString("hex")}`,
    username: normalizedUsername,
    email,
    phone,
    contactType: input.contactType,
    verified: true,
    verifiedAt: input.verifiedAt ?? nowIso,
    name: input.name.trim(),
    role: "user",
    plan: "free",
    status: "active",
    estimatedLevel:
      input.stage === "preschool"
        ? "Pre-A1"
        : input.stage === "primary_1_2"
        ? "A1"
        : "A2",
    createdAt: nowIso,
    lastActiveAt: nowIso,
    completedLessonsCount: 0,
    stage: input.stage,
    mascot: input.mascot,
    passwordHash: hashPasswordServer(input.password, salt),
    salt,
  };

  persistUsersServer([created, ...users]);
  return { ok: true, user: created };
}

export function updateUserRoleServer(
  targetUserId: string,
  nextRole: UserRole,
  actingAdminId: string
):
  | { ok: true; user: UserProfileRecord }
  | { ok: false; status: number; error: string } {
  const users = listAllUsersServer();
  const idx = users.findIndex((u) => u.id === targetUserId);
  if (idx === -1) {
    return { ok: false, status: 404, error: "Không tìm thấy người dùng." };
  }

  const target = users[idx];
  const adminCount = users.filter((u) => u.role === "admin").length;

  if (target.role === "admin" && nextRole === "user" && adminCount <= 1) {
    return {
      ok: false,
      status: 400,
      error:
        target.id === actingAdminId
          ? "Không thể tự hạ quyền tài khoản admin cuối cùng của hệ thống."
          : "Không thể hạ quyền tài khoản admin cuối cùng của hệ thống.",
    };
  }

  const updated: UserProfileRecord = { ...target, role: nextRole };
  const nextUsers = [...users];
  nextUsers[idx] = updated;
  persistUsersServer(nextUsers);
  return { ok: true, user: updated };
}

export function changeUserPasswordServer(
  userId: string,
  currentPassword: string,
  newPassword: string
): { ok: true } | { ok: false; status: number; error: string } {
  if (newPassword.length < 8) {
    return {
      ok: false,
      status: 400,
      error: "Mật khẩu mới cần có tối thiểu 8 ký tự.",
    };
  }

  const users = listAllUsersServer();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    return { ok: false, status: 404, error: "Không tìm thấy tài khoản." };
  }

  const target = users[idx];
  if (!verifyPasswordServer(currentPassword, target.salt, target.passwordHash)) {
    return {
      ok: false,
      status: 401,
      error: "Mật khẩu hiện tại chưa chính xác.",
    };
  }

  const freshSalt = generateSaltServer();
  const updated: UserProfileRecord = {
    ...target,
    salt: freshSalt,
    passwordHash: hashPasswordServer(newPassword, freshSalt),
    lastActiveAt: new Date().toISOString(),
  };

  const nextUsers = [...users];
  nextUsers[idx] = updated;
  persistUsersServer(nextUsers);
  return { ok: true };
}

export function updateUserProfileServer(
  userId: string,
  patch: {
    name?: string;
    stage?: KidStage;
    mascot?: MascotId;
    estimatedLevel?: EstimatedCefrLevel;
    completedLessonsCount?: number;
    touchActive?: boolean;
  }
): UserProfileRecord | null {
  const users = listAllUsersServer();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;

  const current = users[idx];
  const updated: UserProfileRecord = {
    ...current,
    name: patch.name !== undefined ? patch.name.trim() : current.name,
    stage: patch.stage ?? current.stage,
    mascot: patch.mascot ?? current.mascot,
    estimatedLevel:
      patch.estimatedLevel !== undefined
        ? patch.estimatedLevel
        : current.estimatedLevel,
    completedLessonsCount:
      patch.completedLessonsCount !== undefined
        ? Math.max(current.completedLessonsCount, patch.completedLessonsCount)
        : current.completedLessonsCount,
    lastActiveAt:
      patch.touchActive !== false
        ? new Date().toISOString()
        : current.lastActiveAt,
  };

  const nextUsers = [...users];
  nextUsers[idx] = updated;
  persistUsersServer(nextUsers);
  return updated;
}

export function adminUpdateUserServer(
  targetUserId: string,
  patch: {
    role?: UserRole;
    plan?: UserPlan;
    status?: UserStatus;
    name?: string;
    estimatedLevel?: EstimatedCefrLevel;
  },
  actingAdminId: string
):
  | { ok: true; user: UserProfileRecord }
  | { ok: false; status: number; error: string } {
  const users = listAllUsersServer();
  const idx = users.findIndex((u) => u.id === targetUserId);
  if (idx === -1) {
    return { ok: false, status: 404, error: "Không tìm thấy người dùng." };
  }

  const target = users[idx];
  const activeAdmins = users.filter(
    (u) => u.role === "admin" && (u.status ?? "active") === "active"
  ).length;

  const nextRole = patch.role ?? target.role;
  const nextStatus = patch.status ?? target.status ?? "active";

  if (
    target.role === "admin" &&
    (nextRole === "user" || nextStatus === "suspended") &&
    activeAdmins <= 1
  ) {
    return {
      ok: false,
      status: 400,
      error:
        target.id === actingAdminId
          ? "Không thể tự hạ quyền hoặc khóa tài khoản admin hoạt động cuối cùng."
          : "Không thể hạ quyền hoặc khóa tài khoản admin hoạt động cuối cùng.",
    };
  }

  const updated: UserProfileRecord = {
    ...target,
    role: nextRole,
    plan: patch.plan ?? target.plan ?? "free",
    status: nextStatus,
    name: patch.name !== undefined ? patch.name.trim() : target.name,
    estimatedLevel:
      patch.estimatedLevel !== undefined
        ? patch.estimatedLevel
        : target.estimatedLevel,
  };

  const nextUsers = [...users];
  nextUsers[idx] = updated;
  persistUsersServer(nextUsers);
  return { ok: true, user: updated };
}

export function adminDeleteUserServer(
  targetUserId: string,
  actingAdminId: string
): { ok: true } | { ok: false; status: number; error: string } {
  if (targetUserId === actingAdminId) {
    return {
      ok: false,
      status: 400,
      error: "Không thể tự xóa tài khoản quản trị đang đăng nhập.",
    };
  }

  const users = listAllUsersServer();
  const target = users.find((u) => u.id === targetUserId);
  if (!target) {
    return { ok: false, status: 404, error: "Không tìm thấy tài khoản cần xóa." };
  }

  if (target.role === "admin") {
    const adminCount = users.filter((u) => u.role === "admin").length;
    if (adminCount <= 1) {
      return {
        ok: false,
        status: 400,
        error: "Không thể xóa tài khoản admin cuối cùng của hệ thống.",
      };
    }
  }

  persistUsersServer(users.filter((u) => u.id !== targetUserId));
  return { ok: true };
}
