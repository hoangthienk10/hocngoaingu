import kidsLessonsRaw from "@/data/kids-lessons.json";
import type { KidLesson, KidStage } from "@/types/kids";

const baseLessons = (kidsLessonsRaw as { lessons: KidLesson[] }).lessons;

export function getBaseKidLessons(): KidLesson[] {
  return baseLessons;
}

export function getBaseKidLessonBySlug(slug: string): KidLesson | undefined {
  return baseLessons.find((l) => l.slug === slug);
}

export function getBaseKidLessonsByStage(stage: KidStage): KidLesson[] {
  return baseLessons.filter((l) => l.stage === stage);
}
