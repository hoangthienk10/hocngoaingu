import {
  getAllLessonSummaries,
  getAllStageStats,
  getFullLessonBySlug,
  getLessonSummaryBySlug,
  getStageCurriculumStats,
  getStageLessonSummaries,
  queryStageLessonSummaries,
} from "@/lib/curriculum-3000";
import type {
  KidLesson,
  KidLessonSummary,
  KidStage,
  StageCurriculumStats,
} from "@/types/kids";

export {
  getAllStageStats,
  getLessonSummaryBySlug,
  getStageCurriculumStats,
  getStageLessonSummaries,
  queryStageLessonSummaries,
};

export function getBaseKidLessonSummaries(): KidLessonSummary[] {
  return getAllLessonSummaries();
}

export function getBaseKidLessonBySlug(slug: string): KidLesson | undefined {
  return getFullLessonBySlug(slug);
}

/**
 * Returns summaries (lightweight) when only slugs/stages are needed (e.g., completion counts).
 */
export function getBaseKidLessons(): KidLessonSummary[] {
  return getAllLessonSummaries();
}

export function getBaseKidLessonsByStage(stage: KidStage): KidLessonSummary[] {
  return getStageLessonSummaries(stage);
}

export function getStageChapters(stage: KidStage): string[] {
  const stats: StageCurriculumStats = getStageCurriculumStats(stage);
  return stats.topics.map((t) => t.topic);
}
