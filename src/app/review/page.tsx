import type { Metadata } from "next";
import { ReviewCenterClient } from "@/components/ReviewCenterClient";

export const metadata: Metadata = {
  title: "Ôn tập SRS & Câu sai gần đây — LingoFlip",
  description:
    "Ôn tập sổ tay từ vựng theo thẻ Flashcard (Nhớ / Mơ hồ / Quên) và luyện lại các câu làm sai gần đây.",
};

export default function ReviewPage() {
  return <ReviewCenterClient />;
}
