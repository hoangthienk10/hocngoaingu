import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  createSupabaseAdminClient,
  createSupabaseUserClient,
  hasSupabaseServiceRole,
  isSupabaseConfigured,
} from "@/lib/server/supabase";

export interface ParentControlsPublic {
  hasParentPin: boolean;
  dailyLimitMinutes: number;
  aiDailyLimit: number;
  parentalConsentAccepted: boolean;
  parentalConsentAt: string;
  lockChildProfileEdits: boolean;
}

export interface SecurityAuditLogItem {
  id: string;
  eventType: string;
  deviceLabel: string;
  ipMasked: string;
  isUnusual: boolean;
  details: string | null;
  createdAt: string;
}

const DEFAULT_CONTROLS: ParentControlsPublic = {
  hasParentPin: false,
  dailyLimitMinutes: 30,
  aiDailyLimit: 3,
  parentalConsentAccepted: true,
  parentalConsentAt: new Date().toISOString(),
  lockChildProfileEdits: true,
};

const DB_DIR = path.join(process.cwd(), ".data");
const SECURITY_DB_FILE = path.join(DB_DIR, "security-db.json");

interface LocalSecurityDb {
  controlsByUser: Record<
    string,
    ParentControlsPublic & { parentPinHash: string | null }
  >;
  logsByUser: Record<string, SecurityAuditLogItem[]>;
}

function readLocalSecurityDb(): LocalSecurityDb {
  try {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    if (!fs.existsSync(SECURITY_DB_FILE)) {
      return { controlsByUser: {}, logsByUser: {} };
    }
    const parsed = JSON.parse(
      fs.readFileSync(SECURITY_DB_FILE, "utf8")
    ) as Partial<LocalSecurityDb>;
    return {
      controlsByUser: parsed.controlsByUser ?? {},
      logsByUser: parsed.logsByUser ?? {},
    };
  } catch {
    return { controlsByUser: {}, logsByUser: {} };
  }
}

function writeLocalSecurityDb(db: LocalSecurityDb): void {
  try {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    fs.writeFileSync(SECURITY_DB_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // ignore read-only fs
  }
}

export function hashParentPin(pin: string, userId: string): string {
  return crypto
    .scryptSync(pin.trim(), `tacb-pin:${userId}`, 32)
    .toString("hex");
}

export function maskIpAddress(rawIp: string | null): string {
  if (!rawIp) return "ẩn";
  const first = rawIp.split(",")[0]?.trim() ?? "";
  if (!first) return "ẩn";
  if (first.includes(".")) {
    const parts = first.split(".");
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.***.***`;
  }
  if (first.includes(":")) {
    return `${first.slice(0, 8)}:***`;
  }
  return "ẩn";
}

export function parseDeviceLabel(userAgent: string | null): string {
  const ua = userAgent ?? "";
  const isMobile = /Android|iPhone|iPad|Mobile/i.test(ua);
  const os = /iPhone|iPad/i.test(ua)
    ? "iOS"
    : /Android/i.test(ua)
    ? "Android"
    : /Windows/i.test(ua)
    ? "Windows"
    : /Mac OS/i.test(ua)
    ? "macOS"
    : "Thiết bị web";
  const browser = /Edg\//i.test(ua)
    ? "Edge"
    : /Chrome\//i.test(ua)
    ? "Chrome"
    : /Safari\//i.test(ua)
    ? "Safari"
    : /Firefox\//i.test(ua)
    ? "Firefox"
    : "Trình duyệt";
  return `${isMobile ? "📱" : "💻"} ${browser} trên ${os}`;
}

function getClient(sbAccessToken?: string) {
  if (sbAccessToken) return createSupabaseUserClient(sbAccessToken);
  if (hasSupabaseServiceRole()) return createSupabaseAdminClient();
  return null;
}

export async function getParentControlsRepo(
  userId: string,
  options?: { sbAccessToken?: string }
): Promise<{
  controls: ParentControlsPublic;
  parentPinHash: string | null;
}> {
  if (!isSupabaseConfigured()) {
    const db = readLocalSecurityDb();
    const row = db.controlsByUser[userId];
    if (!row) return { controls: { ...DEFAULT_CONTROLS }, parentPinHash: null };
    const { parentPinHash, ...controls } = row;
    return { controls, parentPinHash };
  }

  const sb = getClient(options?.sbAccessToken);
  if (!sb) return { controls: { ...DEFAULT_CONTROLS }, parentPinHash: null };

  const { data } = await sb
    .from("parent_controls")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (!data) {
    return { controls: { ...DEFAULT_CONTROLS }, parentPinHash: null };
  }

  const row = data as {
    parent_pin_hash: string | null;
    daily_limit_minutes: number | null;
    ai_daily_limit: number | null;
    parental_consent_accepted: boolean | null;
    parental_consent_at: string | null;
    lock_child_profile_edits: boolean | null;
  };

  return {
    parentPinHash: row.parent_pin_hash ?? null,
    controls: {
      hasParentPin: Boolean(row.parent_pin_hash),
      dailyLimitMinutes: Math.min(120, Math.max(10, row.daily_limit_minutes ?? 30)),
      aiDailyLimit: Math.min(10, Math.max(1, row.ai_daily_limit ?? 3)),
      parentalConsentAccepted: row.parental_consent_accepted ?? true,
      parentalConsentAt: row.parental_consent_at ?? new Date().toISOString(),
      lockChildProfileEdits: row.lock_child_profile_edits ?? true,
    },
  };
}

export async function updateParentControlsRepo(
  userId: string,
  patch: {
    newPin?: string | null;
    dailyLimitMinutes?: number;
    aiDailyLimit?: number;
    lockChildProfileEdits?: boolean;
    parentalConsentAccepted?: boolean;
  },
  options?: { sbAccessToken?: string }
): Promise<ParentControlsPublic> {
  const existing = await getParentControlsRepo(userId, options);
  const nextPinHash =
    patch.newPin === null
      ? null
      : typeof patch.newPin === "string" && /^\d{4,6}$/.test(patch.newPin.trim())
      ? hashParentPin(patch.newPin, userId)
      : existing.parentPinHash;

  const nextControls: ParentControlsPublic = {
    hasParentPin: Boolean(nextPinHash),
    dailyLimitMinutes:
      typeof patch.dailyLimitMinutes === "number"
        ? Math.min(120, Math.max(10, Math.round(patch.dailyLimitMinutes)))
        : existing.controls.dailyLimitMinutes,
    aiDailyLimit:
      typeof patch.aiDailyLimit === "number"
        ? Math.min(10, Math.max(1, Math.round(patch.aiDailyLimit)))
        : existing.controls.aiDailyLimit,
    lockChildProfileEdits:
      typeof patch.lockChildProfileEdits === "boolean"
        ? patch.lockChildProfileEdits
        : existing.controls.lockChildProfileEdits,
    parentalConsentAccepted:
      typeof patch.parentalConsentAccepted === "boolean"
        ? patch.parentalConsentAccepted
        : existing.controls.parentalConsentAccepted,
    parentalConsentAt: existing.controls.parentalConsentAt,
  };

  if (!isSupabaseConfigured()) {
    const db = readLocalSecurityDb();
    db.controlsByUser[userId] = {
      ...nextControls,
      parentPinHash: nextPinHash,
    };
    writeLocalSecurityDb(db);
    return nextControls;
  }

  const sb = getClient(options?.sbAccessToken);
  if (sb) {
    await sb.from("parent_controls").upsert(
      {
        user_id: userId,
        parent_pin_hash: nextPinHash,
        daily_limit_minutes: nextControls.dailyLimitMinutes,
        ai_daily_limit: nextControls.aiDailyLimit,
        lock_child_profile_edits: nextControls.lockChildProfileEdits,
        parental_consent_accepted: nextControls.parentalConsentAccepted,
        parental_consent_at: nextControls.parentalConsentAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
  }

  return nextControls;
}

export async function verifyParentPinRepo(
  userId: string,
  pin: string,
  options?: { sbAccessToken?: string }
): Promise<boolean> {
  const { parentPinHash } = await getParentControlsRepo(userId, options);
  if (!parentPinHash) return true;
  const candidate = hashParentPin(pin, userId);
  return crypto.timingSafeEqual(
    Buffer.from(candidate, "hex"),
    Buffer.from(parentPinHash, "hex")
  );
}

export async function recordSecurityEventRepo(
  userId: string,
  input: {
    eventType: string;
    request?: Request;
    details?: string;
    forceUnusual?: boolean;
  },
  options?: { sbAccessToken?: string }
): Promise<void> {
  const deviceLabel = parseDeviceLabel(
    input.request?.headers.get("user-agent") ?? null
  );
  const ipMasked = maskIpAddress(
    input.request?.headers.get("x-forwarded-for") ??
      input.request?.headers.get("x-real-ip") ??
      null
  );

  // Detect unusual login if a brand-new device signs in for a user with prior login history
  let isUnusual = Boolean(input.forceUnusual);
  if (input.eventType === "login") {
    const recent = await listSecurityLogsRepo(userId, {
      sbAccessToken: options?.sbAccessToken,
      limit: 15,
    });
    const prevLogins = recent.filter((l) => l.eventType === "login");
    if (
      prevLogins.length > 0 &&
      !prevLogins.some((l) => l.deviceLabel === deviceLabel)
    ) {
      isUnusual = true;
    }
  }

  const record: SecurityAuditLogItem = {
    id: crypto.randomUUID(),
    eventType: input.eventType,
    deviceLabel,
    ipMasked,
    isUnusual,
    details: input.details ?? null,
    createdAt: new Date().toISOString(),
  };

  if (!isSupabaseConfigured()) {
    const db = readLocalSecurityDb();
    db.logsByUser[userId] = [record, ...(db.logsByUser[userId] ?? [])].slice(
      0,
      40
    );
    writeLocalSecurityDb(db);
    return;
  }

  const sb = getClient(options?.sbAccessToken);
  if (sb) {
    await sb.from("security_audit_logs").insert({
      user_id: userId,
      event_type: record.eventType,
      device_label: record.deviceLabel,
      ip_masked: record.ipMasked,
      is_unusual: record.isUnusual,
      details: record.details,
    });
  }
}

export async function listSecurityLogsRepo(
  userId: string,
  options?: { sbAccessToken?: string; limit?: number }
): Promise<SecurityAuditLogItem[]> {
  const limit = Math.min(40, Math.max(5, options?.limit ?? 20));
  if (!isSupabaseConfigured()) {
    const db = readLocalSecurityDb();
    return (db.logsByUser[userId] ?? []).slice(0, limit);
  }

  const sb = getClient(options?.sbAccessToken);
  if (!sb) return [];

  const { data } = await sb
    .from("security_audit_logs")
    .select("id, event_type, device_label, ip_masked, is_unusual, details, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  return ((data ?? []) as Array<{
    id: string;
    event_type: string;
    device_label: string;
    ip_masked: string;
    is_unusual: boolean;
    details: string | null;
    created_at: string;
  }>).map((r) => ({
    id: r.id,
    eventType: r.event_type,
    deviceLabel: r.device_label,
    ipMasked: r.ip_masked,
    isUnusual: Boolean(r.is_unusual),
    details: r.details,
    createdAt: r.created_at,
  }));
}
