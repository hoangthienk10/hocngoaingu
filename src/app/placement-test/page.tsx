import type { Metadata } from "next";
import { PlacementTestClient } from "@/components/PlacementTestClient";
import { getPlacementQuestions } from "@/lib/content";

export const metadata: Metadata = {
  title: "Test trình độ 3 phút (CEFR A1–C1) — LingoFlip",
  description:
    "Kiểm tra nhanh 15 câu hỏi Từ vựng, Ngữ pháp, Đọc hiểu và Nghe ngắn để ước lượng trình độ CEFR và nhận gợi ý lộ trình phù hợp.",
};

export default function PlacementTestPage() {
  const questions = getPlacementQuestions();
  return <PlacementTestClient questions={questions} />;
}
