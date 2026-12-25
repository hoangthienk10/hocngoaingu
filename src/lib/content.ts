import tracksRaw from "@/data/tracks.json";
import lessonsRaw from "@/data/lessons.json";
import placementRaw from "@/data/placement-test.json";
import { AUDIENCE_META, type AudienceGroup } from "@/types/user";
import {
  CEFR_SCORE_BANDS,
  type CefrLevel,
  type LearningTrack,
  type Lesson,
  type PlacementQuestion,
} from "@/types/study";

const tracksData = (tracksRaw as { tracks: LearningTrack[] }).tracks;
const lessonsData = (lessonsRaw as { lessons: Lesson[] }).lessons;
const placementData = (placementRaw as { questions: PlacementQuestion[] })
  .questions;

export const ADMIN_CUSTOM_LESSONS_KEY = "lingoflip_admin_custom_lessons_v1";

export function getAllTracks(): LearningTrack[] {
  return tracksData;
}

export function getTrackBySlug(slug: string): LearningTrack | undefined {
  return tracksData.find((track) => track.slug === slug);
}

export function getTrackByAudience(
  audienceGroup: AudienceGroup
): LearningTrack | undefined {
  return tracksData.find((track) => track.audienceGroup === audienceGroup);
}

export function getAllLessons(): Lesson[] {
  return lessonsData;
}

export function getAdminCustomLessons(): Lesson[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ADMIN_CUSTOM_LESSONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Lesson[]) : [];
  } catch {
    return [];
  }
}

export function saveAdminCustomLesson(lesson: Lesson): Lesson[] {
  const existing = getAdminCustomLessons().filter(
    (l) => l.slug !== lesson.slug
  );
  const next = [lesson, ...existing];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        ADMIN_CUSTOM_LESSONS_KEY,
        JSON.stringify(next)
      );
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function getLessonBySlug(slug: string): Lesson | undefined {
  return lessonsData.find((lesson) => lesson.slug === slug);
}

export function getLessonsForTrack(track: LearningTrack): Lesson[] {
  const slugOrder = track.stages.flatMap((stage) => stage.lessonSlugs);
  const seen = new Set<string>();
  const result: Lesson[] = [];
  for (const slug of slugOrder) {
    if (seen.has(slug)) continue;
    seen.add(slug);
    const lesson = getLessonBySlug(slug);
    if (lesson) result.push(lesson);
  }
  return result;
}

export function getUniqueLessonTopics(): string[] {
  return Array.from(new Set(lessonsData.map((l) => l.topic)));
}

export function getPlacementQuestions(): PlacementQuestion[] {
  return placementData;
}

export function getCefrLevelFromScore(score: number): CefrLevel {
  const clamped = Math.max(0, Math.min(1000, score));
  const band = CEFR_SCORE_BANDS.find(
    (b) => clamped >= b.min && clamped <= b.max
  );
  return band ? band.level : "A1";
}

export function getBaselineScoreForCefr(level: CefrLevel): number {
  switch (level) {
    case "A1":
      return 120;
    case "A2":
      return 280;
    case "B1":
      return 470;
    case "B2":
      return 660;
    case "C1":
      return 840;
  }
}

export function estimateCefrFromScore(
  scorePercent: number,
  audienceGroup?: AudienceGroup
): {
  level: CefrLevel;
  baselineScore: number;
  title: string;
  summary: string;
  recommendedTrackSlug: string;
} {
  const audienceTrack = audienceGroup
    ? AUDIENCE_META[audienceGroup].trackSlug
    : null;

  if (scorePercent < 25) {
    return {
      level: "A1",
      baselineScore: 100 + Math.round(scorePercent * 3),
      title: "Sơ khởi (A1 — Beginner)",
      summary:
        "Bạn nhận diện được từ vựng quen thuộc cơ bản; nên tập trung phát âm, từ vựng nền và mẫu câu ngắn theo đúng nhóm đối tượng của mình.",
      recommendedTrackSlug: audienceTrack ?? "tieu-hoc-vui-hoc",
    };
  }
  if (scorePercent < 50) {
    return {
      level: "A2",
      baselineScore: 220 + Math.round((scorePercent - 25) * 6),
      title: "Sơ cấp (A2 — Elementary)",
      summary:
        "Bạn hiểu được tình huống giao tiếp quen thuộc; hãy luyện thêm thì cơ bản, nghe-đọc ngắn và kiểm tra vượt ải từng bài để lên B1.",
      recommendedTrackSlug: audienceTrack ?? "thcs-nen-tang-vung",
    };
  }
  if (scorePercent < 75) {
    return {
      level: "B1",
      baselineScore: 410 + Math.round((scorePercent - 50) * 7),
      title: "Trung cấp (B1 — Intermediate)",
      summary:
        "Nền tảng từ vựng và ngữ pháp ổn định — rất phù hợp luyện ngữ cảnh học thuật hoặc công sở thực chiến để bứt phá lên B2.",
      recommendedTrackSlug: audienceTrack ?? "giao-tiep-cong-so",
    };
  }
  if (scorePercent < 90) {
    return {
      level: "B2",
      baselineScore: 620 + Math.round((scorePercent - 75) * 10),
      title: "Trên trung cấp (B2 — Upper-Intermediate)",
      summary:
        "Bạn xử lý tốt nội dung phức tạp; hãy trau dồi sắc thái tự nhiên, thuyết trình/đàm phán và củng cố lâu dài bằng ôn tập mỗi ngày.",
      recommendedTrackSlug: audienceTrack ?? "dai-hoc-hoc-thuat-va-nghe-nghiep",
    };
  }
  return {
    level: "C1",
    baselineScore: 820 + Math.round((scorePercent - 90) * 12),
    title: "Nâng cao (C1 — Advanced)",
    summary:
      "Năng lực tiếng Anh vững vàng. Hãy duy trì phản xạ qua các tình huống thương lượng nâng cao, kiểm tra nhanh mỗi ngày và chia sẻ cùng cộng đồng.",
    recommendedTrackSlug: audienceTrack ?? "giao-tiep-cong-so",
  };
}
