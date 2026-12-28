import { KidsHomeClient } from "@/components/KidsHomeClient";
import { getBaseKidLessonSummaries } from "@/lib/kids-content";
import { listPublishedCustomLessonsRepo } from "@/lib/server/custom-lessons-store";
import { toKidLessonSummary, type KidLessonSummary } from "@/types/kids";

export const revalidate = 30;

export default async function HomePage() {
  const [baseSummaries, cmsLessons] = await Promise.all([
    Promise.resolve(getBaseKidLessonSummaries()),
    listPublishedCustomLessonsRepo(),
  ]);

  const cmsSummaries: KidLessonSummary[] = cmsLessons.map(toKidLessonSummary);

  // Merge CMS-published lessons from Admin (newest first) with 300 lightweight core summaries
  const seen = new Set<string>();
  const merged = [...cmsSummaries, ...baseSummaries].filter((lesson) => {
    if (seen.has(lesson.slug)) return false;
    seen.add(lesson.slug);
    return true;
  });

  return <KidsHomeClient baseLessons={merged} />;
}
