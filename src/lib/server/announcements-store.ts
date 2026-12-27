import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  createSupabaseAdminClient,
  createSupabaseAnonClient,
  createSupabaseUserClient,
  hasSupabaseServiceRole,
  isSupabaseConfigured,
} from "@/lib/server/supabase";
import type { UserPlan } from "@/types/admin";
import type {
  AnnouncementAudience,
  AnnouncementRecord,
  AnnouncementVariant,
  CreateAnnouncementInput,
} from "@/types/announcement";

const DB_DIR = path.join(process.cwd(), ".data");
const ANNOUNCEMENTS_FILE = path.join(DB_DIR, "announcements-db.json");

interface SupabaseAnnouncementRow {
  id: string;
  title: string;
  message: string;
  variant: AnnouncementVariant;
  target_audience: AnnouncementAudience;
  cta_label: string | null;
  cta_url: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  expires_at: string | null;
}

function mapSupabaseAnnouncement(
  row: SupabaseAnnouncementRow
): AnnouncementRecord {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    variant: row.variant ?? "info",
    targetAudience: row.target_audience ?? "all",
    ctaLabel: row.cta_label ?? null,
    ctaUrl: row.cta_url ?? null,
    isActive: Boolean(row.is_active),
    createdBy: row.created_by ?? null,
    createdAt: row.created_at,
    expiresAt: row.expires_at ?? null,
  };
}

function readLocalAnnouncements(): AnnouncementRecord[] {
  try {
    if (!fs.existsSync(ANNOUNCEMENTS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(ANNOUNCEMENTS_FILE, "utf8"));
    return Array.isArray(parsed) ? (parsed as AnnouncementRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAnnouncements(items: AnnouncementRecord[]): void {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(ANNOUNCEMENTS_FILE, JSON.stringify(items, null, 2), "utf8");
  } catch {
    // Ignore read-only fs errors
  }
}

function getAdminSupabaseClient(sbAccessToken?: string) {
  if (sbAccessToken) return createSupabaseUserClient(sbAccessToken);
  if (hasSupabaseServiceRole()) return createSupabaseAdminClient();
  throw new Error("Thiếu phiên quản trị Supabase hợp lệ.");
}

function matchesAudience(
  item: AnnouncementRecord,
  viewer?: { loggedIn: boolean; plan?: UserPlan }
): boolean {
  if (item.targetAudience === "all") return true;
  if (!viewer?.loggedIn) return false;
  if (item.targetAudience === "logged_in") return true;
  return viewer.plan === item.targetAudience;
}

export async function listActiveAnnouncementsRepo(viewer?: {
  loggedIn: boolean;
  plan?: UserPlan;
}): Promise<AnnouncementRecord[]> {
  const nowMs = Date.now();
  let rows: AnnouncementRecord[];

  if (!isSupabaseConfigured()) {
    rows = readLocalAnnouncements().filter(
      (a) => a.isActive && (!a.expiresAt || new Date(a.expiresAt).getTime() > nowMs)
    );
  } else {
    const anon = createSupabaseAnonClient();
    const { data, error } = await anon
      .from("announcements")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      return [];
    }
    rows = ((data ?? []) as SupabaseAnnouncementRow[])
      .map(mapSupabaseAnnouncement)
      .filter(
        (a) =>
          a.isActive && (!a.expiresAt || new Date(a.expiresAt).getTime() > nowMs)
      );
  }

  return rows.filter((item) => matchesAudience(item, viewer));
}

export async function listAllAnnouncementsAdminRepo(options?: {
  sbAccessToken?: string;
}): Promise<AnnouncementRecord[]> {
  if (!isSupabaseConfigured()) {
    return readLocalAnnouncements().sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  const client = getAdminSupabaseClient(options?.sbAccessToken);
  const { data, error } = await client
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);
  return ((data ?? []) as SupabaseAnnouncementRow[]).map(mapSupabaseAnnouncement);
}

export async function createAnnouncementAdminRepo(
  adminId: string,
  input: CreateAnnouncementInput,
  options?: { sbAccessToken?: string }
): Promise<AnnouncementRecord> {
  const now = new Date();
  const expiresAt =
    typeof input.expiresInHours === "number" && input.expiresInHours > 0
      ? new Date(now.getTime() + input.expiresInHours * 3600 * 1000).toISOString()
      : null;

  const ctaLabel = input.ctaLabel?.trim() || null;
  const rawUrl = input.ctaUrl?.trim() || null;
  const ctaUrl =
    rawUrl && (rawUrl.startsWith("/") || /^https?:\/\//i.test(rawUrl))
      ? rawUrl
      : null;

  if (!isSupabaseConfigured()) {
    const created: AnnouncementRecord = {
      id: `ann_${crypto.randomBytes(6).toString("hex")}`,
      title: input.title.trim(),
      message: input.message.trim(),
      variant: input.variant ?? "info",
      targetAudience: input.targetAudience ?? "all",
      ctaLabel,
      ctaUrl,
      isActive: input.isActive !== false,
      createdBy: adminId,
      createdAt: now.toISOString(),
      expiresAt,
    };
    const items = readLocalAnnouncements();
    writeLocalAnnouncements([created, ...items]);
    return created;
  }

  const client = getAdminSupabaseClient(options?.sbAccessToken);
  const { data, error } = await client
    .from("announcements")
    .insert({
      title: input.title.trim(),
      message: input.message.trim(),
      variant: input.variant ?? "info",
      target_audience: input.targetAudience ?? "all",
      cta_label: ctaLabel,
      cta_url: ctaUrl,
      is_active: input.isActive !== false,
      created_by: adminId,
      expires_at: expiresAt,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Không thể tạo thông báo nổi.");
  }
  return mapSupabaseAnnouncement(data as SupabaseAnnouncementRow);
}

export async function updateAnnouncementAdminRepo(
  id: string,
  patch: {
    title?: string;
    message?: string;
    variant?: AnnouncementVariant;
    targetAudience?: AnnouncementAudience;
    ctaLabel?: string | null;
    ctaUrl?: string | null;
    isActive?: boolean;
  },
  options?: { sbAccessToken?: string }
): Promise<AnnouncementRecord | null> {
  if (!isSupabaseConfigured()) {
    const items = readLocalAnnouncements();
    const idx = items.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    const updated: AnnouncementRecord = {
      ...items[idx],
      ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
      ...(patch.message !== undefined ? { message: patch.message.trim() } : {}),
      ...(patch.variant !== undefined ? { variant: patch.variant } : {}),
      ...(patch.targetAudience !== undefined
        ? { targetAudience: patch.targetAudience }
        : {}),
      ...(patch.ctaLabel !== undefined ? { ctaLabel: patch.ctaLabel } : {}),
      ...(patch.ctaUrl !== undefined ? { ctaUrl: patch.ctaUrl } : {}),
      ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
    };
    const next = [...items];
    next[idx] = updated;
    writeLocalAnnouncements(next);
    return updated;
  }

  const client = getAdminSupabaseClient(options?.sbAccessToken);
  const updateBody: Record<string, unknown> = {};
  if (patch.title !== undefined) updateBody.title = patch.title.trim();
  if (patch.message !== undefined) updateBody.message = patch.message.trim();
  if (patch.variant !== undefined) updateBody.variant = patch.variant;
  if (patch.targetAudience !== undefined) {
    updateBody.target_audience = patch.targetAudience;
  }
  if (patch.ctaLabel !== undefined) updateBody.cta_label = patch.ctaLabel;
  if (patch.ctaUrl !== undefined) updateBody.cta_url = patch.ctaUrl;
  if (patch.isActive !== undefined) updateBody.is_active = patch.isActive;

  const { data, error } = await client
    .from("announcements")
    .update(updateBody)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error || !data) return null;
  return mapSupabaseAnnouncement(data as SupabaseAnnouncementRow);
}

export async function deleteAnnouncementAdminRepo(
  id: string,
  options?: { sbAccessToken?: string }
): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const items = readLocalAnnouncements();
    const next = items.filter((i) => i.id !== id);
    if (next.length === items.length) return false;
    writeLocalAnnouncements(next);
    return true;
  }

  const client = getAdminSupabaseClient(options?.sbAccessToken);
  const { error } = await client.from("announcements").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return true;
}
