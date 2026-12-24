import type { Metadata } from "next";
import { RoadmapListClient } from "@/components/RoadmapListClient";
import { getAllLessons, getAllTracks } from "@/lib/content";

export const metadata: Metadata = {
  title: "Lộ trình tự học theo mục tiêu — LingoFlip",
  description:
    "Chọn lộ trình tiếng Anh theo mục tiêu: Giao tiếp công sở B1, Nền tảng giao tiếp A2 và theo dõi tiến độ từng chặng.",
};

export default function RoadmapPage() {
  const tracks = getAllTracks();
  const lessons = getAllLessons();
  return <RoadmapListClient tracks={tracks} lessons={lessons} />;
}
