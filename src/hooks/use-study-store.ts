"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { generateRandomId } from "@/lib/crypto";
import { trackEvent } from "@/lib/telemetry";
import type {
  Lesson,
  PlacementResult,
  SavedVocabItem,
  SrsRating,
  StudySkill,
  StudyState,
  WrongAnswerItem,
} from "@/types/study";

const STUDY_STORAGE_PREFIX = "lingoflip_study_v2";
const STUDY_SYNC_EVENT = "lingoflip-study-updated";

const EMPTY_STATE: StudyState = {
  version: 2,
  placementResult: null,
  lessons: {},
  lastActiveLessonSlug: null,
  notebook: [],
  wrongAnswers: [],
  dailyMinutes: {},
  skillStats: {
    listening: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
    vocabulary: { correct: 0, total: 0 },
    grammar: { correct: 0, total: 0 },
  },
  reviewSessionsCompleted: 0,
};

function getDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getStorageKey(scope: string): string {
  return `${STUDY_STORAGE_PREFIX}:${scope}`;
}

function readStudyState(scope: string): StudyState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(getStorageKey(scope));
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    if (parsed && parsed.version === 2) {
      return {
        ...EMPTY_STATE,
        ...parsed,
        lessons: parsed.lessons ?? {},
        notebook: Array.isArray(parsed.notebook) ? parsed.notebook : [],
        wrongAnswers: Array.isArray(parsed.wrongAnswers)
          ? parsed.wrongAnswers
          : [],
        dailyMinutes: parsed.dailyMinutes ?? {},
        skillStats: {
          ...EMPTY_STATE.skillStats,
          ...(parsed.skillStats ?? {}),
        },
      };
    }
  } catch {
    // Fallback to empty state
  }
  return EMPTY_STATE;
}

function writeStudyState(scope: string, next: StudyState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getStorageKey(scope), JSON.stringify(next));
    window.dispatchEvent(new Event(STUDY_SYNC_EVENT));
  } catch {
    // Ignore quota errors
  }
}

function addDaysIso(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  return dt.toISOString();
}

function computeStreak(dailyMinutes: Record<string, number>): number {
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i += 1) {
    const key = getDateKey(cursor);
    if ((dailyMinutes[key] ?? 0) > 0) {
      streak += 1;
    } else if (i > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function useStudyStore() {
  const { user, isAuthReady } = useAuth();
  const scope = user ? user.id : "guest";
  const isGuest = !user;

  const [state, setState] = useState<StudyState>(EMPTY_STATE);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!isAuthReady) return;
    setState(readStudyState(scope));
    setIsReady(true);

    const handleSync = () => setState(readStudyState(scope));
    window.addEventListener("storage", handleSync);
    window.addEventListener(STUDY_SYNC_EVENT, handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(STUDY_SYNC_EVENT, handleSync);
    };
  }, [scope, isAuthReady]);

  const updateState = useCallback(
    (updater: (current: StudyState) => StudyState) => {
      const current = readStudyState(scope);
      const next = updater(current);
      setState(next);
      writeStudyState(scope, next);
    },
    [scope]
  );

  const savePlacementResult = useCallback(
    (result: PlacementResult) => {
      const todayKey = getDateKey();
      updateState((prev) => ({
        ...prev,
        placementResult: result,
        dailyMinutes: {
          ...prev.dailyMinutes,
          [todayKey]: (prev.dailyMinutes[todayKey] ?? 0) + 3,
        },
        skillStats: {
          listening: {
            correct:
              prev.skillStats.listening.correct +
              result.skillScores.listening.correct,
            total:
              prev.skillStats.listening.total +
              result.skillScores.listening.total,
          },
          reading: {
            correct:
              prev.skillStats.reading.correct +
              result.skillScores.reading.correct,
            total:
              prev.skillStats.reading.total + result.skillScores.reading.total,
          },
          vocabulary: {
            correct:
              prev.skillStats.vocabulary.correct +
              result.skillScores.vocabulary.correct,
            total:
              prev.skillStats.vocabulary.total +
              result.skillScores.vocabulary.total,
          },
          grammar: {
            correct:
              prev.skillStats.grammar.correct +
              result.skillScores.grammar.correct,
            total:
              prev.skillStats.grammar.total + result.skillScores.grammar.total,
          },
        },
      }));

      trackEvent("placement_completed", {
        estimatedCefr: result.estimatedCefr,
        scorePercent: result.scorePercent,
        totalQuestions: result.total,
        strengths: result.strengths,
        weaknesses: result.weaknesses,
        isGuest,
      });
    },
    [isGuest, updateState]
  );

  const markLessonOpened = useCallback(
    (lessonSlug: string) => {
      updateState((prev) => {
        const existing = prev.lessons[lessonSlug];
        return {
          ...prev,
          lastActiveLessonSlug: lessonSlug,
          lessons: {
            ...prev.lessons,
            [lessonSlug]: existing
              ? { ...existing, lastOpenedAt: new Date().toISOString() }
              : {
                  slug: lessonSlug,
                  completed: false,
                  completedAt: null,
                  lastOpenedAt: new Date().toISOString(),
                  quizCorrect: 0,
                  quizTotal: 0,
                  minutesLogged: 0,
                },
          },
        };
      });
    },
    [updateState]
  );

  const completeLesson = useCallback(
    (lesson: Lesson, quizCorrect: number, quizTotal: number) => {
      const todayKey = getDateKey();
      const nowIso = new Date().toISOString();
      const quizAccuracy =
        quizTotal > 0 ? Math.round((quizCorrect / quizTotal) * 100) : 100;

      updateState((prev) => {
        const existing = prev.lessons[lesson.slug];
        const alreadyLogged = existing?.completed ?? false;
        const addedMinutes = alreadyLogged ? 2 : lesson.durationMinutes;

        return {
          ...prev,
          lastActiveLessonSlug: lesson.nextLessonSlug ?? lesson.slug,
          lessons: {
            ...prev.lessons,
            [lesson.slug]: {
              slug: lesson.slug,
              completed: true,
              completedAt: existing?.completedAt ?? nowIso,
              lastOpenedAt: nowIso,
              quizCorrect: Math.max(existing?.quizCorrect ?? 0, quizCorrect),
              quizTotal: Math.max(existing?.quizTotal ?? 0, quizTotal),
              minutesLogged: (existing?.minutesLogged ?? 0) + addedMinutes,
            },
          },
          dailyMinutes: {
            ...prev.dailyMinutes,
            [todayKey]: (prev.dailyMinutes[todayKey] ?? 0) + addedMinutes,
          },
        };
      });

      trackEvent("lesson_completed", {
        lessonSlug: lesson.slug,
        trackSlug: lesson.trackSlug,
        level: lesson.level,
        durationMinutes: lesson.durationMinutes,
        quizAccuracy,
        isGuest,
      });
    },
    [isGuest, updateState]
  );

  const recordExerciseOutcome = useCallback(
    (input: {
      skill: StudySkill;
      isCorrect: boolean;
      wrongItem?: Omit<WrongAnswerItem, "id" | "recordedAt" | "resolved">;
    }) => {
      updateState((prev) => {
        const skillPrev = prev.skillStats[input.skill];
        const nextWrongAnswers = [...prev.wrongAnswers];

        if (!input.isCorrect && input.wrongItem) {
          const filtered = nextWrongAnswers.filter(
            (item) => item.exerciseId !== input.wrongItem!.exerciseId
          );
          filtered.unshift({
            ...input.wrongItem,
            id: generateRandomId("err"),
            recordedAt: new Date().toISOString(),
            resolved: false,
          });
          return {
            ...prev,
            skillStats: {
              ...prev.skillStats,
              [input.skill]: {
                correct: skillPrev.correct,
                total: skillPrev.total + 1,
              },
            },
            wrongAnswers: filtered.slice(0, 40),
          };
        }

        return {
          ...prev,
          skillStats: {
            ...prev.skillStats,
            [input.skill]: {
              correct: skillPrev.correct + (input.isCorrect ? 1 : 0),
              total: skillPrev.total + 1,
            },
          },
        };
      });
    },
    [updateState]
  );

  const resolveWrongAnswer = useCallback(
    (wrongId: string) => {
      updateState((prev) => ({
        ...prev,
        wrongAnswers: prev.wrongAnswers.map((item) =>
          item.id === wrongId ? { ...item, resolved: true } : item
        ),
      }));
    },
    [updateState]
  );

  const saveToNotebook = useCallback(
    (item: {
      term: string;
      ipa: string;
      partOfSpeech: string;
      meaningVi: string;
      exampleEn: string;
      lessonSlug?: string;
      lessonTitle?: string;
    }) => {
      const normalized = item.term.trim().toLowerCase();
      if (!normalized) return;

      updateState((prev) => {
        if (prev.notebook.some((v) => v.term.toLowerCase() === normalized)) {
          return prev;
        }
        const nowIso = new Date().toISOString();
        const entry: SavedVocabItem = {
          id: generateRandomId("voc"),
          term: item.term.trim(),
          ipa: item.ipa,
          partOfSpeech: item.partOfSpeech,
          meaningVi: item.meaningVi,
          exampleEn: item.exampleEn,
          lessonSlug: item.lessonSlug,
          lessonTitle: item.lessonTitle,
          savedAt: nowIso,
          lastReviewedAt: null,
          nextReviewAt: nowIso,
          rating: "new",
          reviewCount: 0,
        };
        return {
          ...prev,
          notebook: [entry, ...prev.notebook],
        };
      });
    },
    [updateState]
  );

  const removeFromNotebook = useCallback(
    (termOrId: string) => {
      const lower = termOrId.toLowerCase();
      updateState((prev) => ({
        ...prev,
        notebook: prev.notebook.filter(
          (v) => v.id !== termOrId && v.term.toLowerCase() !== lower
        ),
      }));
    },
    [updateState]
  );

  const isTermSaved = useCallback(
    (term: string) => {
      const lower = term.trim().toLowerCase();
      return state.notebook.some((v) => v.term.toLowerCase() === lower);
    },
    [state.notebook]
  );

  const rateNotebookCard = useCallback(
    (cardId: string, rating: SrsRating) => {
      const nowIso = new Date().toISOString();
      updateState((prev) => ({
        ...prev,
        notebook: prev.notebook.map((item) => {
          if (item.id !== cardId) return item;
          const nextDays =
            rating === "forgot"
              ? 0
              : rating === "vague"
              ? 1
              : item.reviewCount >= 2
              ? 7
              : 3;
          return {
            ...item,
            rating,
            lastReviewedAt: nowIso,
            nextReviewAt: addDaysIso(nextDays),
            reviewCount: item.reviewCount + 1,
          };
        }),
      }));
    },
    [updateState]
  );

  const completeReviewSession = useCallback(
    (summary: {
      cardsReviewed: number;
      remembered: number;
      vague: number;
      forgot: number;
    }) => {
      const todayKey = getDateKey();
      const minutes = Math.max(2, Math.round(summary.cardsReviewed * 0.5));
      updateState((prev) => ({
        ...prev,
        reviewSessionsCompleted: prev.reviewSessionsCompleted + 1,
        dailyMinutes: {
          ...prev.dailyMinutes,
          [todayKey]: (prev.dailyMinutes[todayKey] ?? 0) + minutes,
        },
      }));

      trackEvent("review_session_completed", {
        ...summary,
        isGuest,
      });
    },
    [isGuest, updateState]
  );

  const metrics = useMemo(() => {
    const streakDays = computeStreak(state.dailyMinutes);
    const last7Days: { key: string; label: string; minutes: number }[] = [];
    let weeklyMinutes = 0;

    const weekdays = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const key = getDateKey(d);
      const mins = state.dailyMinutes[key] ?? 0;
      weeklyMinutes += mins;
      last7Days.push({
        key,
        label: offset === 0 ? "Nay" : weekdays[d.getDay()],
        minutes: mins,
      });
    }

    const completedLessonCount = Object.values(state.lessons).filter(
      (l) => l.completed
    ).length;

    const unresolvedWrongCount = state.wrongAnswers.filter(
      (w) => !w.resolved
    ).length;

    return {
      streakDays,
      weeklyMinutes,
      last7Days,
      completedLessonCount,
      unresolvedWrongCount,
    };
  }, [state.dailyMinutes, state.lessons, state.wrongAnswers]);

  return {
    state,
    isReady,
    isGuest,
    metrics,
    savePlacementResult,
    markLessonOpened,
    completeLesson,
    recordExerciseOutcome,
    resolveWrongAnswer,
    saveToNotebook,
    removeFromNotebook,
    isTermSaved,
    rateNotebookCard,
    completeReviewSession,
  };
}
