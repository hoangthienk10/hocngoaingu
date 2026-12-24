"use client";

import { useCallback, useEffect, useState } from "react";
import type { LearningProgress, TopicProgress, VocabTopic } from "@/types/vocab";

const STORAGE_KEY = "lingoflip_progress_v1";
const SYNC_EVENT = "lingoflip-progress-updated";

const EMPTY_PROGRESS: LearningProgress = {
  version: 1,
  topics: {},
};

const EMPTY_TOPIC_PROGRESS: TopicProgress = {
  learnedWordIds: [],
  bestScore: 0,
  bestTotal: 0,
  bestPercentage: 0,
  quizAttempts: 0,
  lastStudiedAt: null,
};

function readProgressFromStorage(): LearningProgress {
  if (typeof window === "undefined") return EMPTY_PROGRESS;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LearningProgress>;
    if (parsed && parsed.version === 1 && parsed.topics && typeof parsed.topics === "object") {
      return {
        version: 1,
        topics: parsed.topics,
      };
    }
  } catch {
    // Ignore malformed storage and start fresh
  }

  return EMPTY_PROGRESS;
}

function writeProgressToStorage(next: LearningProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function useLearningProgress() {
  const [progress, setProgress] = useState<LearningProgress>(EMPTY_PROGRESS);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setProgress(readProgressFromStorage());
    setIsHydrated(true);

    const handleSync = () => {
      setProgress(readProgressFromStorage());
    };

    window.addEventListener("storage", handleSync);
    window.addEventListener(SYNC_EVENT, handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(SYNC_EVENT, handleSync);
    };
  }, []);

  const updateProgress = useCallback(
    (updater: (current: LearningProgress) => LearningProgress) => {
      const current = readProgressFromStorage();
      const next = updater(current);
      setProgress(next);
      writeProgressToStorage(next);
    },
    []
  );

  const toggleWordLearned = useCallback(
    (topicId: string, wordId: string) => {
      updateProgress((current) => {
        const prevTopic = current.topics[topicId] ?? EMPTY_TOPIC_PROGRESS;
        const exists = prevTopic.learnedWordIds.includes(wordId);
        const learnedWordIds = exists
          ? prevTopic.learnedWordIds.filter((id) => id !== wordId)
          : [...prevTopic.learnedWordIds, wordId];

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
        };
      });
    },
    [updateProgress]
  );

  const recordQuizResult = useCallback(
    (topicId: string, score: number, total: number): { isNewRecord: boolean } => {
      const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
      const current = readProgressFromStorage();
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

      const next: LearningProgress = {
        ...current,
        topics: {
          ...current.topics,
          [topicId]: nextTopic,
        },
      };

      setProgress(next);
      writeProgressToStorage(next);
      return { isNewRecord };
    },
    []
  );

  const resetAllProgress = useCallback(() => {
    setProgress(EMPTY_PROGRESS);
    writeProgressToStorage(EMPTY_PROGRESS);
  }, []);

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

      return {
        totalWords,
        totalLearned,
        overallPercentage,
        completedQuizzes,
        topicsWithQuiz,
        averageBestScore,
      };
    },
    [getTopicStats]
  );

  return {
    progress,
    isHydrated,
    toggleWordLearned,
    setWordLearned,
    recordQuizResult,
    resetAllProgress,
    getTopicStats,
    getOverallStats,
  };
}
