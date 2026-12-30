import { KidsHomeClient } from "@/components/KidsHomeClient";
import {
  getAllStageStats,
  queryStageLessonSummaries,
} from "@/lib/kids-content";
import { listPublishedCustomLessonsRepo } from "@/lib/server/custom-lessons-store";
import {
  toKidLessonSummary,
  type KidLessonSummary,
  type KidStage,
} from "@/types/kids";

export const revalidate = 30;

export default async function HomePage() {
  const cmsLessons = await listPublishedCustomLessonsRepo();
  const cmsSummaries: KidLessonSummary[] = cmsLessons.map((l, idx) =>
    toKidLessonSummary(l, idx + 1)
  );

  const stageStats = getAllStageStats();

  // Send ONLY the first 12 lessons per stage in SSR HTML (~10 KB total!)
  // Remaining pages (up to 1,000/stage) & filters load instantaneously via /api/lessons
  const initialLessonsByStage: Record<KidStage, KidLessonSummary[]> = {
    preschool: queryStageLessonSummaries({
      stage: "preschool",
      extraTopSummaries: cmsSummaries,
      page: 1,
      limit: 12,
    }).items,
    primary_1_2: queryStageLessonSummaries({
      stage: "primary_1_2",
      extraTopSummaries: cmsSummaries,
      page: 1,
      limit: 12,
    }).items,
    primary_3_5: queryStageLessonSummaries({
      stage: "primary_3_5",
      extraTopSummaries: cmsSummaries,
      page: 1,
      limit: 12,
    }).items,
  };

  return (
    <KidsHomeClient
      stageStats={stageStats}
      initialLessonsByStage={initialLessonsByStage}
    />
  );
}
