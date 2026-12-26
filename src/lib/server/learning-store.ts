import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { updateUserProfileRepo } from "@/lib/server/auth-repository";
import {
  createSupabaseAdminClient,
  createSupabaseUserClient,
  getActiveDataBackend,
  isSupabaseConfigured,
} from "@/lib/server/supabase";
import type { EstimatedCefrLevel } from "@/types/admin";
import type { KidLesson, KidProgressState } from "@/types/kids";
import type {
  LearningEventInput,
  LearningEventRecord,
  LearningEventType,
} from "@/types/learning";

const DB_DIR = path.join(process.cwd(), ".data");
const LEARNING_DB_FILE = path.join(DB_DIR, "learning-db.json");

export const EMPTY_SERVER_PROGRESS: KidProgressState = {
  version: 3,
  starsByLesson: {},
  completedSlugs: [],
  totalStars: 0,
  streakDays: 0,
  lastStudiedDate: null,
  reviewSessionsCount: 0,
  lastPlacementLevel: null,
  lastPlacementScore: null,
  aiLessons: [],
};

interface LocalLearningDb {
  progressByUser: Record<string, KidProgressState>;
  eventsByUser: Record<string, LearningEventRecord[]>;
}

interface SupabaseProgressRow {
  user_id: string;
  stars_by_lesson: Record<string, number> | null;
  completed_slugs: string[] | null;
  total_stars: number | null;
  streak_days: number | null;
  last_studied_date: string | null;
  review_sessions_count: number | null;
  last_placement_level: EstimatedCefrLevel;
  last_placement_score: number | null;
  ai_lessons: KidLesson[] | null;
}

interface SupabaseEventRow {
  id: string;
  user_id: string;
  event_type: LearningEventType;
  lesson_slug: string | null;
  score: number | null;
  stars: number | null;
  estimated_level: EstimatedCefrLevel;
  payload: Record<string, unknown> | null;
  created_at: string;
}

function todayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function yesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function normalizeProgressSnapshot(
  raw: Partial<KidProgressState> | null | undefined
): KidProgressState {
  const starsByLesson: Record<string, number> = {};
  if (raw?.starsByLesson && typeof raw.starsByLesson === "object") {
    for (const [slug, val] of Object.entries(raw.starsByLesson)) {
      const n = Number(val);
      if (slug && Number.isFinite(n) && n > 0) {
        starsByLesson[slug] = Math.min(3, Math.max(1, Math.round(n)));
      }
    }
  }

  const slugSet = new Set<string>(
    Array.isArray(raw?.completedSlugs)
      ? raw.completedSlugs.filter((s): s is string => typeof s === "string" && s.length > 0)
      : []
  );
  for (const slug of Object.keys(starsByLesson)) {
    slugSet.add(slug);
  }
  const completedSlugs = Array.from(slugSet);
  const totalStars = Object.values(starsByLesson).reduce((s, v) => s + v, 0);

  return {
    version: 3,
    starsByLesson,
    completedSlugs,
    totalStars,
    streakDays: Math.max(0, Number(raw?.streakDays ?? 0) || 0),
    lastStudiedDate:
      typeof raw?.lastStudiedDate === "string" ? raw.lastStudiedDate : null,
    reviewSessionsCount: Math.max(
      0,
      Number(raw?.reviewSessionsCount ?? 0) || 0
    ),
    lastPlacementLevel: raw?.lastPlacementLevel ?? null,
    lastPlacementScore:
      typeof raw?.lastPlacementScore === "number"
        ? Math.min(100, Math.max(0, Math.round(raw.lastPlacementScore)))
        : null,
    aiLessons: Array.isArray(raw?.aiLessons) ? raw.aiLessons.slice(0, 20) : [],
  };
}

export function mergeProgressSnapshots(
  base: KidProgressState,
  incoming: Partial<KidProgressState>
): KidProgressState {
  const inc = normalizeProgressSnapshot(incoming);
  const mergedStars: Record<string, number> = { ...base.starsByLesson };
  for (const [slug, stars] of Object.entries(inc.starsByLesson)) {
    mergedStars[slug] = Math.max(mergedStars[slug] ?? 0, stars);
  }

  const completedSlugs = Array.from(
    new Set([...base.completedSlugs, ...inc.completedSlugs, ...Object.keys(mergedStars)])
  );
  const totalStars = Object.values(mergedStars).reduce((s, v) => s + v, 0);

  // Merge AI lessons uniquely by slug (incoming takes priority if newer)
  const aiMap = new Map<string, KidLesson>();
  for (const l of inc.aiLessons) {
    if (l?.slug) aiMap.set(l.slug, l);
  }
  for (const l of base.aiLessons) {
    if (l?.slug && !aiMap.has(l.slug)) aiMap.set(l.slug, l);
  }

  const lastStudiedDate =
    inc.lastStudiedDate && (!base.lastStudiedDate || inc.lastStudiedDate >= base.lastStudiedDate)
      ? inc.lastStudiedDate
      : base.lastStudiedDate;

  return {
    version: 3,
    starsByLesson: mergedStars,
    completedSlugs,
    totalStars,
    streakDays: Math.max(base.streakDays, inc.streakDays),
    lastStudiedDate,
    reviewSessionsCount: Math.max(
      base.reviewSessionsCount,
      inc.reviewSessionsCount
    ),
    lastPlacementLevel: inc.lastPlacementLevel ?? base.lastPlacementLevel,
    lastPlacementScore: inc.lastPlacementScore ?? base.lastPlacementScore,
    aiLessons: Array.from(aiMap.values()).slice(0, 20),
  };
}

function readLocalLearningDb(): LocalLearningDb {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(LEARNING_DB_FILE)) {
      return { progressByUser: {}, eventsByUser: {} };
    }
    const parsed = JSON.parse(
      fs.readFileSync(LEARNING_DB_FILE, "utf8")
    ) as Partial<LocalLearningDb>;
    return {
      progressByUser: parsed.progressByUser ?? {},
      eventsByUser: parsed.eventsByUser ?? {},
    };
  } catch {
    return { progressByUser: {}, eventsByUser: {} };
  }
}

function writeLocalLearningDb(db: LocalLearningDb): void {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(LEARNING_DB_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // Ignore read-only filesystem errors
  }
}

function getScopedSupabaseClient(sbAccessToken?: string) {
  // Prefer user JWT client so Postgres RLS policies are enforced at DB level
  if (sbAccessToken) {
    return createSupabaseUserClient(sbAccessToken);
  }
  return createSupabaseAdminClient();
}

function mapSupabaseProgress(row: SupabaseProgressRow | null): KidProgressState {
  if (!row) return EMPTY_SERVER_PROGRESS;
  return normalizeProgressSnapshot({
    version: 3,
    starsByLesson: row.stars_by_lesson ?? {},
    completedSlugs: row.completed_slugs ?? [],
    totalStars: row.total_stars ?? 0,
    streakDays: row.streak_days ?? 0,
    lastStudiedDate: row.last_studied_date ?? null,
    reviewSessionsCount: row.review_sessions_count ?? 0,
    lastPlacementLevel: row.last_placement_level ?? null,
    lastPlacementScore: row.last_placement_score ?? null,
    aiLessons: row.ai_lessons ?? [],
  });
}

function mapSupabaseEvent(row: SupabaseEventRow): LearningEventRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventType: row.event_type,
    lessonSlug: row.lesson_slug ?? null,
    score: row.score ?? null,
    stars: row.stars ?? null,
    estimatedLevel: row.estimated_level ?? null,
    payload: row.payload ?? {},
    createdAt: row.created_at,
  };
}

export async function getUserLearningStateRepo(
  userId: string,
  options?: { sbAccessToken?: string; eventLimit?: number }
): Promise<{
  backend: "supabase" | "local-db";
  progress: KidProgressState;
  recentEvents: LearningEventRecord[];
}> {
  const limit = Math.min(50, Math.max(1, options?.eventLimit ?? 20));

  if (!isSupabaseConfigured()) {
    const db = readLocalLearningDb();
    const progress = normalizeProgressSnapshot(db.progressByUser[userId]);
    const recentEvents = (db.eventsByUser[userId] ?? []).slice(0, limit);
    return { backend: "local-db", progress, recentEvents };
  }

  const sb = getScopedSupabaseClient(options?.sbAccessToken);
  const [{ data: progRow }, { data: eventRows }] = await Promise.all([
    sb
      .from("user_learning_progress")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    sb
      .from("learning_events")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);

  return {
    backend: "supabase",
    progress: mapSupabaseProgress(progRow as SupabaseProgressRow | null),
    recentEvents: ((eventRows ?? []) as SupabaseEventRow[]).map(mapSupabaseEvent),
  };
}

export async function upsertUserLearningProgressRepo(
  userId: string,
  incoming: Partial<KidProgressState>,
  options?: {
    sbAccessToken?: string;
    mode?: "merge" | "replace";
    guestEvents?: LearningEventInput[];
  }
): Promise<{
  backend: "supabase" | "local-db";
  progress: KidProgressState;
  recentEvents: LearningEventRecord[];
}> {
  const existing = await getUserLearningStateRepo(userId, {
    sbAccessToken: options?.sbAccessToken,
  });

  const nextProgress =
    options?.mode === "replace"
      ? normalizeProgressSnapshot(incoming)
      : mergeProgressSnapshots(existing.progress, incoming);

  if (!isSupabaseConfigured()) {
    const db = readLocalLearningDb();
    db.progressByUser[userId] = nextProgress;

    if (options?.guestEvents && options.guestEvents.length > 0) {
      const currentEvents = db.eventsByUser[userId] ?? [];
      const imported: LearningEventRecord[] = options.guestEvents.map((ev) => ({
        id: `evt_${crypto.randomBytes(6).toString("hex")}`,
        userId,
        eventType: ev.eventType,
        lessonSlug: ev.lessonSlug ?? null,
        score: ev.score ?? null,
        stars: ev.stars ?? null,
        estimatedLevel: ev.estimatedLevel ?? null,
        payload: { ...(ev.payload ?? {}), migratedFromGuest: true },
        createdAt: new Date().toISOString(),
      }));
      db.eventsByUser[userId] = [...imported, ...currentEvents].slice(0, 100);
    }

    writeLocalLearningDb(db);
  } else {
    const sb = getScopedSupabaseClient(options?.sbAccessToken);
    const { error: upsertErr } = await sb
      .from("user_learning_progress")
      .upsert(
        {
          user_id: userId,
          stars_by_lesson: nextProgress.starsByLesson,
          completed_slugs: nextProgress.completedSlugs,
          total_stars: nextProgress.totalStars,
          streak_days: nextProgress.streakDays,
          last_studied_date: nextProgress.lastStudiedDate,
          review_sessions_count: nextProgress.reviewSessionsCount,
          last_placement_level: nextProgress.lastPlacementLevel,
          last_placement_score: nextProgress.lastPlacementScore,
          ai_lessons: nextProgress.aiLessons,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

    if (upsertErr) {
      throw new Error(upsertErr.message);
    }

    if (options?.guestEvents && options.guestEvents.length > 0) {
      const rows = options.guestEvents.map((ev) => ({
        user_id: userId,
        event_type: ev.eventType,
        lesson_slug: ev.lessonSlug ?? null,
        score: ev.score ?? null,
        stars: ev.stars ?? null,
        estimated_level: ev.estimatedLevel ?? null,
        payload: { ...(ev.payload ?? {}), migratedFromGuest: true },
      }));
      await sb.from("learning_events").insert(rows);
    }
  }

  // Sync aggregate profile counters for /admin KPIs
  await updateUserProfileRepo(
    userId,
    {
      completedLessonsCount: nextProgress.completedSlugs.length,
      ...(nextProgress.lastPlacementLevel
        ? { estimatedLevel: nextProgress.lastPlacementLevel }
        : {}),
      touchActive: true,
    },
    { sbAccessToken: options?.sbAccessToken }
  );

  return getUserLearningStateRepo(userId, {
    sbAccessToken: options?.sbAccessToken,
  });
}

export async function recordLearningEventRepo(
  userId: string,
  input: LearningEventInput,
  options?: { sbAccessToken?: string }
): Promise<{
  backend: "supabase" | "local-db";
  event: LearningEventRecord;
  progress: KidProgressState;
}> {
  const currentState = await getUserLearningStateRepo(userId, {
    sbAccessToken: options?.sbAccessToken,
  });

  const prev = currentState.progress;
  const today = todayDateKey();
  const yesterday = yesterdayDateKey();

  let nextStreak = prev.streakDays;
  if (prev.lastStudiedDate === today) {
    nextStreak = Math.max(1, prev.streakDays);
  } else if (prev.lastStudiedDate === yesterday) {
    nextStreak = prev.streakDays + 1;
  } else {
    nextStreak = 1;
  }

  const nextStarsByLesson = { ...prev.starsByLesson };
  const completedSet = new Set(prev.completedSlugs);
  let nextReviewCount = prev.reviewSessionsCount;
  let nextPlacementLevel = prev.lastPlacementLevel;
  let nextPlacementScore = prev.lastPlacementScore;

  if (input.eventType === "lesson_completed" && input.lessonSlug) {
    const clampedStars = Math.min(3, Math.max(1, Math.round(input.stars ?? 1)));
    nextStarsByLesson[input.lessonSlug] = Math.max(
      nextStarsByLesson[input.lessonSlug] ?? 0,
      clampedStars
    );
    completedSet.add(input.lessonSlug);
  } else if (input.eventType === "review_session_completed") {
    nextReviewCount = prev.reviewSessionsCount + 1;
  } else if (input.eventType === "placement_completed") {
    if (input.estimatedLevel) {
      nextPlacementLevel = input.estimatedLevel;
    }
    if (typeof input.score === "number") {
      nextPlacementScore = Math.min(100, Math.max(0, Math.round(input.score)));
    }
  }

  const nextProgress: KidProgressState = {
    ...prev,
    starsByLesson: nextStarsByLesson,
    completedSlugs: Array.from(completedSet),
    totalStars: Object.values(nextStarsByLesson).reduce((s, v) => s + v, 0),
    streakDays: nextStreak,
    lastStudiedDate: today,
    reviewSessionsCount: nextReviewCount,
    lastPlacementLevel: nextPlacementLevel,
    lastPlacementScore: nextPlacementScore,
  };

  let createdEvent: LearningEventRecord;

  if (!isSupabaseConfigured()) {
    const db = readLocalLearningDb();
    createdEvent = {
      id: `evt_${crypto.randomBytes(6).toString("hex")}`,
      userId,
      eventType: input.eventType,
      lessonSlug: input.lessonSlug ?? null,
      score:
        typeof input.score === "number"
          ? Math.min(100, Math.max(0, Math.round(input.score)))
          : null,
      stars:
        typeof input.stars === "number"
          ? Math.min(3, Math.max(0, Math.round(input.stars)))
          : null,
      estimatedLevel: input.estimatedLevel ?? null,
      payload: input.payload ?? {},
      createdAt: new Date().toISOString(),
    };
    db.progressByUser[userId] = nextProgress;
    db.eventsByUser[userId] = [
      createdEvent,
      ...(db.eventsByUser[userId] ?? []),
    ].slice(0, 100);
    writeLocalLearningDb(db);
  } else {
    const sb = getScopedSupabaseClient(options?.sbAccessToken);
    const { data: insertedEvent, error: evtErr } = await sb
      .from("learning_events")
      .insert({
        user_id: userId,
        event_type: input.eventType,
        lesson_slug: input.lessonSlug ?? null,
        score:
          typeof input.score === "number"
            ? Math.min(100, Math.max(0, Math.round(input.score)))
            : null,
        stars:
          typeof input.stars === "number"
            ? Math.min(3, Math.max(0, Math.round(input.stars)))
            : null,
        estimated_level: input.estimatedLevel ?? null,
        payload: input.payload ?? {},
      })
      .select("*")
      .single();

    if (evtErr || !insertedEvent) {
      throw new Error(evtErr?.message || "Failed to insert learning_events");
    }

    const { error: progErr } = await sb
      .from("user_learning_progress")
      .upsert(
        {
          user_id: userId,
          stars_by_lesson: nextProgress.starsByLesson,
          completed_slugs: nextProgress.completedSlugs,
          total_stars: nextProgress.totalStars,
          streak_days: nextProgress.streakDays,
          last_studied_date: nextProgress.lastStudiedDate,
          review_sessions_count: nextProgress.reviewSessionsCount,
          last_placement_level: nextProgress.lastPlacementLevel,
          last_placement_score: nextProgress.lastPlacementScore,
          ai_lessons: nextProgress.aiLessons,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

    if (progErr) {
      throw new Error(progErr.message);
    }

    createdEvent = mapSupabaseEvent(insertedEvent as SupabaseEventRow);
  }

  // Keep profiles table KPIs synchronized for /admin dashboard
  await updateUserProfileRepo(
    userId,
    {
      completedLessonsCount: nextProgress.completedSlugs.length,
      ...(input.eventType === "placement_completed" && input.estimatedLevel
        ? { estimatedLevel: input.estimatedLevel }
        : {}),
      touchActive: true,
    },
    { sbAccessToken: options?.sbAccessToken }
  );

  return {
    backend: getActiveDataBackend(),
    event: createdEvent,
    progress: nextProgress,
  };
}
