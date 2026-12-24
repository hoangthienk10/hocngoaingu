"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { generateRandomId } from "@/lib/crypto";
import type { RoadmapStep, StudyRoadmap } from "@/types/user";
import type { VocabTopic } from "@/types/vocab";

const ROADMAP_STORAGE_PREFIX = "lingoflip_roadmaps_v1";
const ROADMAP_SYNC_EVENT = "lingoflip-roadmaps-updated";

export interface EvaluatedStep {
  step: RoadmapStep;
  isCompleted: boolean;
  progressPercent: number;
  statusLabel: string;
  actionHref: string | null;
}

export interface EvaluatedRoadmap {
  roadmap: StudyRoadmap;
  evaluatedSteps: EvaluatedStep[];
  completedCount: number;
  totalSteps: number;
  overallPercent: number;
  nextStep: EvaluatedStep | null;
}

function getStorageKey(userId: string): string {
  return `${ROADMAP_STORAGE_PREFIX}:${userId}`;
}

function readRoadmaps(userId: string | null): StudyRoadmap[] {
  if (typeof window === "undefined" || !userId) return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudyRoadmap[]) : [];
  } catch {
    return [];
  }
}

function writeRoadmaps(userId: string, roadmaps: StudyRoadmap[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(roadmaps));
    window.dispatchEvent(new Event(ROADMAP_SYNC_EVENT));
  } catch {
    // Ignore storage error
  }
}

export function evaluateRoadmap(
  roadmap: StudyRoadmap,
  topics: VocabTopic[],
  getTopicStats: (topic: VocabTopic) => {
    learnedCount: number;
    totalWords: number;
    bestPercentage: number;
    quizAttempts: number;
  }
): EvaluatedRoadmap {
  const evaluatedSteps: EvaluatedStep[] = roadmap.steps.map((step) => {
    if (step.type === "topic_flashcard" && step.topicId) {
      const topic = topics.find((t) => t.id === step.topicId);
      if (topic) {
        const stats = getTopicStats(topic);
        const target = Math.min(step.targetWords ?? topic.words.length, topic.words.length);
        const progressPercent =
          target > 0 ? Math.min(100, Math.round((stats.learnedCount / target) * 100)) : 100;
        const isCompleted = stats.learnedCount >= target && target > 0;
        return {
          step,
          isCompleted,
          progressPercent,
          statusLabel: `Đã thuộc ${stats.learnedCount}/${target} từ`,
          actionHref: `/topics/${topic.id}`,
        };
      }
    }

    if (step.type === "topic_quiz" && step.topicId) {
      const topic = topics.find((t) => t.id === step.topicId);
      if (topic) {
        const stats = getTopicStats(topic);
        const targetScore = step.targetQuizScore ?? 80;
        const progressPercent =
          targetScore > 0
            ? Math.min(100, Math.round((stats.bestPercentage / targetScore) * 100))
            : 100;
        const isCompleted =
          stats.quizAttempts > 0 && stats.bestPercentage >= targetScore;
        return {
          step,
          isCompleted,
          progressPercent,
          statusLabel:
            stats.quizAttempts > 0
              ? `Cao nhất ${stats.bestPercentage}% / mục tiêu ${targetScore}%`
              : `Chưa làm • Mục tiêu ≥ ${targetScore}%`,
          actionHref: `/topics/${topic.id}?mode=quiz`,
        };
      }
    }

    return {
      step,
      isCompleted: step.manualCompleted,
      progressPercent: step.manualCompleted ? 100 : 0,
      statusLabel: step.manualCompleted ? "Đã hoàn thành" : "Chưa hoàn thành",
      actionHref: null,
    };
  });

  const completedCount = evaluatedSteps.filter((s) => s.isCompleted).length;
  const totalSteps = evaluatedSteps.length;
  const overallPercent =
    totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;
  const nextStep = evaluatedSteps.find((s) => !s.isCompleted) ?? null;

  return {
    roadmap,
    evaluatedSteps,
    completedCount,
    totalSteps,
    overallPercent,
    nextStep,
  };
}

export function useRoadmaps() {
  const { user, isAuthReady } = useAuth();
  const userId = user?.id ?? null;

  const [roadmaps, setRoadmaps] = useState<StudyRoadmap[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!isAuthReady) return;
    setRoadmaps(readRoadmaps(userId));
    setIsLoaded(true);

    const handleSync = () => {
      setRoadmaps(readRoadmaps(userId));
    };

    window.addEventListener("storage", handleSync);
    window.addEventListener(ROADMAP_SYNC_EVENT, handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(ROADMAP_SYNC_EVENT, handleSync);
    };
  }, [userId, isAuthReady]);

  const mutate = useCallback(
    (updater: (prev: StudyRoadmap[]) => StudyRoadmap[]) => {
      if (!userId) return;
      const current = readRoadmaps(userId);
      const next = updater(current);
      setRoadmaps(next);
      writeRoadmaps(userId, next);
    },
    [userId]
  );

  const createRoadmap = useCallback(
    (input: {
      title: string;
      goal: string;
      durationDays: number;
      dailyWordTarget: number;
      steps: RoadmapStep[];
    }): StudyRoadmap | null => {
      if (!userId) return null;
      const created: StudyRoadmap = {
        id: generateRandomId("rm"),
        title: input.title.trim() || "Lộ trình học tiếng Anh của tôi",
        goal: input.goal.trim(),
        durationDays: Math.max(1, input.durationDays),
        dailyWordTarget: Math.max(1, input.dailyWordTarget),
        isActive: true,
        createdAt: new Date().toISOString(),
        steps: input.steps,
      };

      mutate((prev) => [
        created,
        ...prev.map((item) => ({ ...item, isActive: false })),
      ]);
      return created;
    },
    [mutate, userId]
  );

  const setActiveRoadmap = useCallback(
    (roadmapId: string) => {
      mutate((prev) =>
        prev.map((item) => ({
          ...item,
          isActive: item.id === roadmapId,
        }))
      );
    },
    [mutate]
  );

  const deleteRoadmap = useCallback(
    (roadmapId: string) => {
      mutate((prev) => {
        const filtered = prev.filter((item) => item.id !== roadmapId);
        if (filtered.length > 0 && !filtered.some((item) => item.isActive)) {
          filtered[0] = { ...filtered[0], isActive: true };
        }
        return filtered;
      });
    },
    [mutate]
  );

  const toggleCustomStep = useCallback(
    (roadmapId: string, stepId: string) => {
      mutate((prev) =>
        prev.map((rm) => {
          if (rm.id !== roadmapId) return rm;
          return {
            ...rm,
            steps: rm.steps.map((step) =>
              step.id === stepId
                ? { ...step, manualCompleted: !step.manualCompleted }
                : step
            ),
          };
        })
      );
    },
    [mutate]
  );

  const addCustomStep = useCallback(
    (roadmapId: string, title: string, estimatedDays = 1) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const newStep: RoadmapStep = {
        id: generateRandomId("step"),
        title: trimmed,
        description: "Nhiệm vụ thực hành cá nhân do bạn tự thêm vào lộ trình.",
        type: "custom",
        estimatedDays: Math.max(1, estimatedDays),
        manualCompleted: false,
      };

      mutate((prev) =>
        prev.map((rm) =>
          rm.id === roadmapId ? { ...rm, steps: [...rm.steps, newStep] } : rm
        )
      );
    },
    [mutate]
  );

  const removeStep = useCallback(
    (roadmapId: string, stepId: string) => {
      mutate((prev) =>
        prev.map((rm) =>
          rm.id === roadmapId
            ? { ...rm, steps: rm.steps.filter((s) => s.id !== stepId) }
            : rm
        )
      );
    },
    [mutate]
  );

  const activeRoadmap =
    roadmaps.find((rm) => rm.isActive) ?? roadmaps[0] ?? null;

  return {
    roadmaps,
    activeRoadmap,
    isLoaded,
    createRoadmap,
    setActiveRoadmap,
    deleteRoadmap,
    toggleCustomStep,
    addCustomStep,
    removeStep,
  };
}
