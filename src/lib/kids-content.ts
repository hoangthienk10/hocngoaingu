import preschoolRaw from "@/data/lessons-preschool.json";
import primary12Raw from "@/data/lessons-primary-1-2.json";
import primary35Raw from "@/data/lessons-primary-3-5.json";
import {
  toKidLessonSummary,
  type KidLesson,
  type KidLessonSummary,
  type KidStage,
} from "@/types/kids";

interface StageLessonFile {
  stage: KidStage;
  chapters: string[];
  lessons: KidLesson[];
}

const preschoolData = preschoolRaw as StageLessonFile;
const primary12Data = primary12Raw as StageLessonFile;
const primary35Data = primary35Raw as StageLessonFile;

const lessonsByStage: Record<KidStage, KidLesson[]> = {
  preschool: preschoolData.lessons,
  primary_1_2: primary12Data.lessons,
  primary_3_5: primary35Data.lessons,
};

const chaptersByStage: Record<KidStage, string[]> = {
  preschool: preschoolData.chapters,
  primary_1_2: primary12Data.chapters,
  primary_3_5: primary35Data.chapters,
};

const baseLessons: KidLesson[] = [
  ...lessonsByStage.preschool,
  ...lessonsByStage.primary_1_2,
  ...lessonsByStage.primary_3_5,
];

const baseLessonBySlug = new Map<string, KidLesson>(
  baseLessons.map((lesson) => [lesson.slug, lesson])
);

const baseLessonSummaries: KidLessonSummary[] =
  baseLessons.map(toKidLessonSummary);

export function getBaseKidLessons(): KidLesson[] {
  return baseLessons;
}

export function getBaseKidLessonSummaries(): KidLessonSummary[] {
  return baseLessonSummaries;
}

export function getBaseKidLessonBySlug(slug: string): KidLesson | undefined {
  return baseLessonBySlug.get(slug);
}

export function getBaseKidLessonsByStage(stage: KidStage): KidLesson[] {
  return lessonsByStage[stage] ?? [];
}

export function getStageChapters(stage: KidStage): string[] {
  return chaptersByStage[stage] ?? [];
}
