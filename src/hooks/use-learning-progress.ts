"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import type { LearningProgress, TopicProgress, VocabTopic } from "@/types/vocab";

const LEGACY_STORAGE_KEY = "lingoflip_progress_v1";
const SYNC_EVENT = "lingoflip-progress-updated";

const EMPTY_PROGRESS: LearningProgress = {
  version: 1,
  topics: {},
  dailyActivity: {},
};

const EMPTY_TOPIC_PROGRESS: TopicProgress = {
  learnedWordIds: [],
  bestScore: 0,
  bestTotal: 0,
  bestPercentage: 0,
  quizAttempts: 0,
  lastStudiedAt: null,
};

function getTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getStorageKey(scope: string): string {
  return `${LEGACY_STORAGE_KEY}:${scope}`;
}

function readProgressFromStorage(scope: string): LearningProgress {
  if (typeof window === "undefined") return EMPTY_PROGRESS;

  try {
    const key = getStorageKey(scope);
    let raw = window.localStorage.getItem(key);

    // Seamless fallback for existing guest progress saved before multi-user update
    if (!raw && scope === "guest") {
      raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        window.localStorage.setItem(key, raw);
      }
    }

    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LearningProgress>;
    if (parsed && parsed.version === 1 && parsed.topics && typeof parsed.topics === "object") {
      return {
        version: 1,
        topics: parsed.topics,
        dailyActivity:
          parsed.dailyActivity && typeof parsed.dailyActivity === "object"
            ? parsed.dailyActivity
            : {},
      };
    }
  } catch {
    // Ignore malformed storage and start fresh
  }

  return EMPTY_PROGRESS;
}

function writeProgressToStorage(scope: string, next: LearningProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getStorageKey(scope), JSON.stringify(next));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function computeStreakDays(dailyActivity: Record<string, number>): number {
  let streak = 0;
  const cursor = new Date();

  for (let i = 0; i < 365; i += 1) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(cursor.getDate()).padStart(2, "0")}`;
    const count = dailyActivity[key] ?? 0;

    if (count > 0) {
      streak += 1;
    } else if (i > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function useLearningProgress() {
  const { user, isAuthReady } = useAuth();
  const scope = user ? user.id : "guest";

  const [progress, setProgress] = useState<LearningProgress>(EMPTY_PROGRESS);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    if (!isAuthReady) return;
    setProgress(readProgressFromStorage(scope));
    setIsHydrated(true);

    const handleSync = () => {
      setProgress(readProgressFromStorage(scope));
    };

    window.addEventListener("storage", handleSync);
    window.addEventListener(SYNC_EVENT, handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(SYNC_EVENT, handleSync);
    };
  }, [scope, isAuthReady]);

  const updateProgress = useCallback(
    (updater: (current: LearningProgress) => LearningProgress) => {
      const current = readProgressFromStorage(scope);
      const next = updater(current);
      setProgress(next);
      writeProgressToStorage(scope, next);
    },
    [scope]
  );

  const toggleWordLearned = useCallback(
    (topicId: string, wordId: string) => {
      updateProgress((current) => {
        const prevTopic = current.topics[topicId] ?? EMPTY_TOPIC_PROGRESS;
        const exists = prevTopic.learnedWordIds.includes(wordId);
        const learnedWordIds = exists
          ? prevTopic.learnedWordIds.filter((id) => id !== wordId)
          : [...prevTopic.learnedWordIds, wordId];

        const todayKey = getTodayKey();
        const prevActivity = current.dailyActivity ?? {};
        const nextDailyActivity = exists
          ? prevActivity
          : {
              ...prevActivity,
              [todayKey]: (prevActivity[todayKey] ?? 0) + 1,
            };

        return {
          ...current,
          topics: {
            ...current.topics,
            [topicId]: {
              ...prevTopic,
              learnedWordIds,
              lastStudiedAt: new Date().toISOString(),
            },
          },
          dailyActivity: nextDailyActivity,
        };
      });
    },
    [updateProgress]
  );

  const setWordLearned = useCallback(
    (topicId: string, wordId: string, learned: boolean) => {
      updateProgress((current) => {
        const prevTopic = current.topics[topicId] ?? EMPTY_TOPIC_PROGRESS;
        const hasWord = prevTopic.learnedWordIds.includes(wordId);
        if (hasWord === learned) return current;

        const learnedWordIds = learned
          ? [...prevTopic.learnedWordIds, wordId]
          : prevTopic.learnedWordIds.filter((id) => id !== wordId);

        const todayKey = getTodayKey();
        const prevActivity = current.dailyActivity ?? {};
        const nextDailyActivity = learned
          ? {
              ...prevActivity,
              [todayKey]: (prevActivity[todayKey] ?? 0) + 1,
            }
          : prevActivity;

        return {
          ...current,
          topics: {
            ...current.topics,
            [topicId]: {
              ...prevTopic,
              learnedWordIds,
              lastStudiedAt: new Date().toISOString(),
            },
          },
          dailyActivity: nextDailyActivity,
        };
      });
    },
    [updateProgress]
  );

  const recordQuizResult = useCallback(
    (topicId: string, score: number, total: number): { isNewRecord: boolean } => {
      const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
      const current = readProgressFromStorage(scope);
      const prevTopic = current.topics[topicId] ?? EMPTY_TOPIC_PROGRESS;

      const isNewRecord =
        prevTopic.quizAttempts === 0 ||
        percentage > prevTopic.bestPercentage ||
        (percentage === prevTopic.bestPercentage && score > prevTopic.bestScore);

      const nextTopic: TopicProgress = {
        ...prevTopic,
        bestScore: isNewRecord ? score : prevTopic.bestScore,
        bestTotal: isNewRecord ? total : prevTopic.bestTotal,
        bestPercentage: isNewRecord ? percentage : prevTopic.bestPercentage,
        quizAttempts: prevTopic.quizAttempts + 1,
        lastStudiedAt: new Date().toISOString(),
      };

      const todayKey = getTodayKey();
      const prevActivity = current.dailyActivity ?? {};

      const next: LearningProgress = {
        ...current,
        topics: {
          ...current.topics,
          [topicId]: nextTopic,
        },
        dailyActivity: {
          ...prevActivity,
          [todayKey]: (prevActivity[todayKey] ?? 0) + 1,
        },
      };

      setProgress(next);
      writeProgressToStorage(scope, next);
      return { isNewRecord };
    },
    [scope]
  );

  const resetAllProgress = useCallback(() => {
    setProgress(EMPTY_PROGRESS);
    writeProgressToStorage(scope, EMPTY_PROGRESS);
  }, [scope]);

  const getTopicStats = useCallback(
    (topic: VocabTopic) => {
      const topicProgress = progress.topics[topic.id] ?? EMPTY_TOPIC_PROGRESS;
      const validIds = new Set(topic.words.map((w) => w.id));
      const learnedIds = topicProgress.learnedWordIds.filter((id) => validIds.has(id));
      const totalWords = topic.words.length;
      const learnedCount = learnedIds.length;
      const learnedPercentage =
        totalWords > 0 ? Math.round((learnedCount / totalWords) * 100) : 0;

      return {
        learnedIds,
        learnedCount,
        totalWords,
        learnedPercentage,
        bestScore: topicProgress.bestScore,
        bestTotal: topicProgress.bestTotal,
        bestPercentage: topicProgress.bestPercentage,
        quizAttempts: topicProgress.quizAttempts,
        lastStudiedAt: topicProgress.lastStudiedAt,
      };
    },
    [progress]
  );

  const getOverallStats = useCallback(
    (topics: VocabTopic[]) => {
      let totalWords = 0;
      let totalLearned = 0;
      let completedQuizzes = 0;
      let bestQuizAvgSum = 0;
      let topicsWithQuiz = 0;

      for (const topic of topics) {
        const stats = getTopicStats(topic);
        totalWords += stats.totalWords;
        totalLearned += stats.learnedCount;
        completedQuizzes += stats.quizAttempts;
        if (stats.quizAttempts > 0) {
          topicsWithQuiz += 1;
          bestQuizAvgSum += stats.bestPercentage;
        }
      }

      const overallPercentage =
        totalWords > 0 ? Math.round((totalLearned / totalWords) * 100) : 0;
      const averageBestScore =
        topicsWithQuiz > 0 ? Math.round(bestQuizAvgSum / topicsWithQuiz) : 0;

      const dailyActivity = progress.dailyActivity ?? {};
      const todayActivityCount = dailyActivity[getTodayKey()] ?? 0;
      const streakDays = computeStreakDays(dailyActivity);

      return {
        totalWords,
        totalLearned,
        overallPercentage,
        completedQuizzes,
        topicsWithQuiz,
        averageBestScore,
        todayActivityCount,
        streakDays,
      };
    },
    [getTopicStats, progress.dailyActivity]
  );

  return {
    progress,
    scope,
    isHydrated,
    toggleWordLearned,
    setWordLearned,
    recordQuizResult,
    resetAllProgress,
    getTopicStats,
    getOverallStats,
  };
}
