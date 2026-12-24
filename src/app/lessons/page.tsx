import type { Metadata } from "next";
import { LessonsLibraryClient } from "@/components/LessonsLibraryClient";
import { getAllLessons, getUniqueLessonTopics } from "@/lib/content";

export const metadata: Metadata = {
  title: "Thư viện bài học tiếng Anh — LingoFlip",
  description:
    "Khám phá và lọc bài học theo trình độ CEFR, kỹ năng Nghe/Đọc/Từ vựng/Ngữ pháp và chủ đề thực tế.",
};

export default function LessonsPage() {
  const lessons = getAllLessons();
  const topics = getUniqueLessonTopics();
  return <LessonsLibraryClient lessons={lessons} topics={topics} />;
}
