import type { Metadata } from "next";
import { RoadmapManager } from "@/components/RoadmapManager";
import { getAllTopics } from "@/lib/vocabulary";

export const metadata: Metadata = {
  title: "Lộ trình học tập cá nhân — LingoFlip",
  description:
    "Tự thiết kế lộ trình học tiếng Anh riêng, chọn thứ tự chủ đề ưu tiên, mục tiêu điểm Mini Quiz và theo dõi tiến độ tự động.",
};

export default function RoadmapPage() {
  const topics = getAllTopics();
  return <RoadmapManager topics={topics} />;
}
