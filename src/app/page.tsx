import { KidsHomeClient } from "@/components/KidsHomeClient";
import { getBaseKidLessons } from "@/lib/kids-content";
import { listPublishedCustomLessonsRepo } from "@/lib/server/custom-lessons-store";

export const revalidate = 30;

export default async function HomePage() {
  const [baseLessons, cmsLessons] = await Promise.all([
    Promise.resolve(getBaseKidLessons()),
    listPublishedCustomLessonsRepo(),
  ]);

  // Merge CMS-published lessons from Admin (newest first) with core base lessons
  const seen = new Set<string>();
  const merged = [...cmsLessons, ...baseLessons].filter((lesson) => {
    if (seen.has(lesson.slug)) return false;
    seen.add(lesson.slug);
    return true;
  });

  return <KidsHomeClient baseLessons={merged} />;
}
