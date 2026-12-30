"use client";

import { useCallback, useEffect, useState } from "react";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { calculateLessonXpReward } from "@/lib/xp-ranks";
import type { EstimatedCefrLevel } from "@/types/admin";
import type { KidDifficulty, KidLesson, KidProgressState } from "@/types/kids";
import type {
  LearningEventInput,
  LearningEventRecord,
  LearningProgressApiResponse,
} from "@/types/learning";

const STORAGE_PREFIX = "tienganhchobe_progress_v1";
const EVENTS_PREFIX = "tienganhchobe_events_v1";
const SYNC_EVENT = "tienganhchobe-progress-updated";

const EMPTY_PROGRESS: KidProgressState = {
  version: 3,
  starsByLesson: {},
  completedSlugs: [],
  totalStars: 0,
  xp: 0,
  streakDays: 0,
  lastStudiedDate: null,
  reviewSessionsCount: 0,
  lastPlacementLevel: null,
  lastPlacementScore: null,
  aiLessons: [],
};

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

function computeNextStreak(prev: KidProgressState): {
  streakDays: number;
  lastStudiedDate: string;
} {
  const today = todayDateKey();
  const yesterday = yesterdayDateKey();
  let streakDays = prev.streakDays;
  if (prev.lastStudiedDate === today) {
    streakDays = Math.max(1, prev.streakDays);
  } else if (prev.lastStudiedDate === yesterday) {
    streakDays = prev.streakDays + 1;
  } else {
    streakDays = 1;
  }
  return { streakDays, lastStudiedDate: today };
}

function readProgress(scope: string): KidProgressState {
  if (typeof window === "undefined") return EMPTY_PROGRESS;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}:${scope}`);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<KidProgressState>;
    if (parsed && parsed.version === 3) {
      const totalStars = Number(parsed.totalStars ?? 0) || 0;
      const completedSlugs = Array.isArray(parsed.completedSlugs)
        ? parsed.completedSlugs
        : [];
      const derivedXp = totalStars * 20 + completedSlugs.length * 30;
      return {
        ...EMPTY_PROGRESS,
        ...parsed,
        starsByLesson: parsed.starsByLesson ?? {},
        completedSlugs,
        totalStars,
        xp: Math.max(Number(parsed.xp ?? 0) || 0, derivedXp),
        reviewSessionsCount: Number(parsed.reviewSessionsCount ?? 0) || 0,
        lastPlacementLevel: parsed.lastPlacementLevel ?? null,
        lastPlacementScore:
          typeof parsed.lastPlacementScore === "number"
            ? parsed.lastPlacementScore
            : null,
        aiLessons: Array.isArray(parsed.aiLessons) ? parsed.aiLessons : [],
      };
    }
  } catch {
    // Ignore malformed data
  }
  return EMPTY_PROGRESS;
}

function writeProgress(scope: string, next: KidProgressState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${STORAGE_PREFIX}:${scope}`,
      JSON.stringify(next)
    );
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // Ignore quota errors
  }
}

function readLocalEvents(scope: string): LearningEventRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${EVENTS_PREFIX}:${scope}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LearningEventRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalEvents(scope: string, events: LearningEventRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${EVENTS_PREFIX}:${scope}`,
      JSON.stringify(events.slice(0, 50))
    );
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // Ignore storage errors
  }
}

function hasGuestDataToSync(
  guestProgress: KidProgressState,
  guestEvents: LearningEventRecord[]
): boolean {
  return (
    guestProgress.totalStars > 0 ||
    guestProgress.completedSlugs.length > 0 ||
    guestProgress.aiLessons.length > 0 ||
    guestProgress.reviewSessionsCount > 0 ||
    guestProgress.lastPlacementLevel !== null ||
    guestEvents.length > 0
  );
}

export function useKidsProgress() {
  const { account, isAuthReady, refreshSession } = useKidsAuth();
  const scope = account ? account.id : "guest";

  const [progress, setProgress] = useState<KidProgressState>(EMPTY_PROGRESS);
  const [recentEvents, setRecentEvents] = useState<LearningEventRecord[]>([]);
  const [syncSource, setSyncSource] = useState<
    "guest-local" | "local-db" | "supabase"
  >("guest-local");
  const [isReady, setIsReady] = useState(false);

  // Hydrate from localStorage immediately, then sync with DB/Supabase when signed in
  useEffect(() => {
    if (!isAuthReady) return;
    let cancelled = false;

    const cachedProgress = readProgress(scope);
    const cachedEvents = readLocalEvents(scope);
    setProgress(cachedProgress);
    setRecentEvents(cachedEvents);

    if (!account) {
      setSyncSource("guest-local");
      setIsReady(true);
    } else {
      setIsReady(true);

      (async () => {
        try {
          // Check if Guest localStorage has unsynced progress/events to migrate into user_id DB
          const guestProgress = readProgress("guest");
          const guestEvents = readLocalEvents("guest");

          let apiData: LearningProgressApiResponse | null = null;

          if (hasGuestDataToSync(guestProgress, guestEvents)) {
            const guestEventInputs: LearningEventInput[] = guestEvents.map(
              (ev) => ({
                eventType: ev.eventType,
                lessonSlug: ev.lessonSlug,
                score: ev.score,
                stars: ev.stars,
                estimatedLevel: ev.estimatedLevel,
                payload: ev.payload,
              })
            );
            const mergeRes = await fetch("/api/learning/progress", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                progress: guestProgress,
                mode: "merge",
                guestEvents: guestEventInputs,
              }),
            });
            if (mergeRes.ok) {
              apiData = (await mergeRes.json()) as LearningProgressApiResponse;
              // Clear guest scratchpad after successful DB migration
              try {
                window.localStorage.removeItem(`${STORAGE_PREFIX}:guest`);
                window.localStorage.removeItem(`${EVENTS_PREFIX}:guest`);
              } catch {
                // Ignore
              }
            }
          }

          if (!apiData) {
            const res = await fetch("/api/learning/progress", {
              cache: "no-store",
            });
            if (res.ok) {
              apiData = (await res.json()) as LearningProgressApiResponse;
            }
          }

          if (!cancelled && apiData && apiData.ok) {
            setProgress(apiData.progress);
            setRecentEvents(apiData.recentEvents);
            setSyncSource(apiData.backend);
            writeProgress(scope, apiData.progress);
            writeLocalEvents(scope, apiData.recentEvents);
          }
        } catch {
          // Keep cached localStorage state on transient network failure
        }
      })();
    }

    const handleSync = () => {
      setProgress(readProgress(scope));
      setRecentEvents(readLocalEvents(scope));
    };
    window.addEventListener("storage", handleSync);
    window.addEventListener(SYNC_EVENT, handleSync);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(SYNC_EVENT, handleSync);
    };
  }, [account, scope, isAuthReady]);

  const mutate = useCallback(
    (updater: (current: KidProgressState) => KidProgressState) => {
      const current = readProgress(scope);
      const next = updater(current);
      setProgress(next);
      writeProgress(scope, next);
      return next;
    },
    [scope]
  );

  const appendLocalEvent = useCallback(
    (input: LearningEventInput) => {
      const currentEvents = readLocalEvents(scope);
      const record: LearningEventRecord = {
        id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        userId: scope,
        eventType: input.eventType,
        lessonSlug: input.lessonSlug ?? null,
        score: input.score ?? null,
        stars: input.stars ?? null,
        estimatedLevel: input.estimatedLevel ?? null,
        payload: input.payload ?? {},
        createdAt: new Date().toISOString(),
      };
      const nextEvents = [record, ...currentEvents].slice(0, 50);
      setRecentEvents(nextEvents);
      writeLocalEvents(scope, nextEvents);
    },
    [scope]
  );

  const syncEventToServer = useCallback(
    async (input: LearningEventInput) => {
      if (!account) {
        appendLocalEvent(input);
        return;
      }

      try {
        const res = await fetch("/api/learning/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          appendLocalEvent(input);
          return;
        }
        const data = (await res.json()) as {
          ok: boolean;
          backend?: "supabase" | "local-db";
          event?: LearningEventRecord;
          progress?: KidProgressState;
        };
        if (data.ok && data.progress) {
          setProgress(data.progress);
          writeProgress(scope, data.progress);
          if (data.backend) setSyncSource(data.backend);
        }
        if (data.ok && data.event) {
          const nextEvents = [data.event, ...readLocalEvents(scope)].slice(
            0,
            50
          );
          setRecentEvents(nextEvents);
          writeLocalEvents(scope, nextEvents);
        }
        if (input.eventType === "placement_completed") {
          refreshSession().catch(() => {});
        }
      } catch {
        appendLocalEvent(input);
      }
    },
    [account, appendLocalEvent, refreshSession, scope]
  );

  const recordLessonStars = useCallback(
    (
      slug: string,
      earnedStars: number,
      meta?: { score?: number; isReview?: boolean; difficulty?: KidDifficulty }
    ): number => {
      const clamped = Math.max(1, Math.min(3, earnedStars));
      let awardedXp = 0;

      mutate((prev) => {
        const prevBest = prev.starsByLesson[slug] ?? 0;
        const isFirstCompletion = !prev.completedSlugs.includes(slug);
        const nextStarsMap = {
          ...prev.starsByLesson,
          [slug]: Math.max(prevBest, clamped),
        };
        const totalStars = Object.values(nextStarsMap).reduce(
          (sum, v) => sum + v,
          0
        );
        const completedSlugs = isFirstCompletion
          ? [...prev.completedSlugs, slug]
          : prev.completedSlugs;
        const { streakDays, lastStudiedDate } = computeNextStreak(prev);

        awardedXp = calculateLessonXpReward({
          difficulty: meta?.difficulty ?? "easy",
          stars: clamped,
          isFirstCompletion,
          streakDays,
        });

        return {
          ...prev,
          starsByLesson: nextStarsMap,
          completedSlugs,
          totalStars,
          xp: Math.max(
            (prev.xp ?? 0) + awardedXp,
            totalStars * 20 + completedSlugs.length * 30
          ),
          streakDays,
          lastStudiedDate,
        };
      });

      void syncEventToServer({
        eventType: "lesson_completed",
        lessonSlug: slug,
        stars: clamped,
        score: meta?.score ?? Math.round((clamped / 3) * 100),
        payload: {
          isReviewReplay: Boolean(meta?.isReview),
          difficulty: meta?.difficulty ?? "easy",
        },
      });

      if (meta?.isReview) {
        mutate((prev) => ({
          ...prev,
          reviewSessionsCount: prev.reviewSessionsCount + 1,
        }));
        void syncEventToServer({
          eventType: "review_session_completed",
          lessonSlug: slug,
          score: meta.score ?? Math.round((clamped / 3) * 100),
          payload: { source: "lesson_replay" },
        });
      }

      return awardedXp;
    },
    [mutate, syncEventToServer]
  );

  const recordReviewSession = useCallback(
    (input: {
      score: number;
      reviewedCount: number;
      lessonSlug?: string | null;
    }) => {
      const clampedScore = Math.max(0, Math.min(100, Math.round(input.score)));
      mutate((prev) => {
        const { streakDays, lastStudiedDate } = computeNextStreak(prev);
        return {
          ...prev,
          reviewSessionsCount: prev.reviewSessionsCount + 1,
          streakDays,
          lastStudiedDate,
        };
      });

      void syncEventToServer({
        eventType: "review_session_completed",
        lessonSlug: input.lessonSlug ?? null,
        score: clampedScore,
        payload: { reviewedCount: input.reviewedCount },
      });
    },
    [mutate, syncEventToServer]
  );

  const recordPlacementResult = useCallback(
    (input: {
      estimatedLevel: Exclude<EstimatedCefrLevel, null>;
      score: number;
      totalQuestions?: number;
    }) => {
      const clampedScore = Math.max(0, Math.min(100, Math.round(input.score)));
      mutate((prev) => {
        const { streakDays, lastStudiedDate } = computeNextStreak(prev);
        return {
          ...prev,
          lastPlacementLevel: input.estimatedLevel,
          lastPlacementScore: clampedScore,
          streakDays,
          lastStudiedDate,
        };
      });

      void syncEventToServer({
        eventType: "placement_completed",
        estimatedLevel: input.estimatedLevel,
        score: clampedScore,
        payload: { totalQuestions: input.totalQuestions ?? 3 },
      });
    },
    [mutate, syncEventToServer]
  );

  const saveAiLesson = useCallback(
    (lesson: KidLesson) => {
      const next = mutate((prev) => {
        const filtered = prev.aiLessons.filter((l) => l.slug !== lesson.slug);
        return {
          ...prev,
          aiLessons: [lesson, ...filtered].slice(0, 20),
        };
      });

      if (account) {
        fetch("/api/learning/progress", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ progress: next, mode: "replace" }),
        }).catch(() => {});
      }
    },
    [account, mutate]
  );

  const deleteAiLesson = useCallback(
    (slug: string) => {
      const next = mutate((prev) => ({
        ...prev,
        aiLessons: prev.aiLessons.filter((l) => l.slug !== slug),
      }));

      if (account) {
        fetch("/api/learning/progress", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ progress: next, mode: "replace" }),
        }).catch(() => {});
      }
    },
    [account, mutate]
  );

  return {
    progress,
    recentEvents,
    syncSource,
    isReady,
    recordLessonStars,
    recordReviewSession,
    recordPlacementResult,
    saveAiLesson,
    deleteAiLesson,
  };
}
