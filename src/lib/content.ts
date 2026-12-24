import tracksRaw from "@/data/tracks.json";
import lessonsRaw from "@/data/lessons.json";
import placementRaw from "@/data/placement-test.json";
import type {
  CefrLevel,
  LearningTrack,
  Lesson,
  PlacementQuestion,
} from "@/types/study";

const tracksData = (tracksRaw as { tracks: LearningTrack[] }).tracks;
const lessonsData = (lessonsRaw as { lessons: Lesson[] }).lessons;
const placementData = (placementRaw as { questions: PlacementQuestion[] })
  .questions;

export function getAllTracks(): LearningTrack[] {
  return tracksData;
}

export function getTrackBySlug(slug: string): LearningTrack | undefined {
  return tracksData.find((track) => track.slug === slug);
}

export function getAllLessons(): Lesson[] {
  return lessonsData;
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

export function estimateCefrFromScore(scorePercent: number): {
  level: CefrLevel;
  title: string;
  summary: string;
  recommendedTrackSlug: string;
} {
  if (scorePercent < 25) {
    return {
      level: "A1",
      title: "Mới bắt đầu (Beginner)",
      summary:
        "Bạn nhận diện được một số từ quen thuộc nhưng cần xây lại phản xạ nghe-đọc theo cụm câu ngắn trong đời sống.",
      recommendedTrackSlug: "nen-tang-giao-tiep",
    };
  }
  if (scorePercent < 50) {
    return {
      level: "A2",
      title: "Sơ cấp (Elementary)",
      summary:
        "Bạn hiểu được tình huống giao tiếp cơ bản, phù hợp củng cố nền tảng trước khi bước vào họp và email công sở.",
      recommendedTrackSlug: "nen-tang-giao-tiep",
    };
  }
  if (scorePercent < 75) {
    return {
      level: "B1",
      title: "Trung cấp (Intermediate)",
      summary:
        "Bạn có vốn từ và ngữ pháp nền ổn định — thời điểm lý tưởng để luyện ngữ cảnh công sở thực chiến (họp, email, thương lượng).",
      recommendedTrackSlug: "giao-tiep-cong-so",
    };
  }
  if (scorePercent < 90) {
    return {
      level: "B2",
      title: "Trên trung cấp (Upper-Intermediate)",
      summary:
        "Bạn xử lý tốt nội dung công việc phức tạp; hãy trau dồi sắc thái tự nhiên, collocations và tốc độ phản xạ nghe.",
      recommendedTrackSlug: "giao-tiep-cong-so",
    };
  }
  return {
    level: "C1",
    title: "Nâng cao (Advanced)",
    summary:
      "Nền tảng tiếng Anh rất vững. Bạn có thể tập trung tinh chỉnh cách diễn đạt tinh tế, đàm phán và duy trì vốn từ qua SRS.",
    recommendedTrackSlug: "giao-tiep-cong-so",
  };
}
