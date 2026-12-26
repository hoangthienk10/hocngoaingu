import type { Metadata } from "next";
import { AiLessonStudioClient } from "@/components/AiLessonStudioClient";

export const metadata: Metadata = {
  title: "Xưởng Tạo Bài Học Bằng AI — Tiếng anh cho bé",
  description:
    "Cô Thỏ AI tạo bài học tiếng Anh theo chủ đề yêu thích của bé Mầm non và Tiểu học với thẻ hình, phát âm, truyện kể và trò chơi săn sao.",
};

export default function AiStudioPage() {
  return <AiLessonStudioClient />;
}
