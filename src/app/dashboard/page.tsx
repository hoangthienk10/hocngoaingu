import type { Metadata } from "next";
import { DashboardClient } from "@/components/DashboardClient";
import { getAllLessons } from "@/lib/content";

export const metadata: Metadata = {
  title: "Dashboard Tiến độ học tập — LingoFlip",
  description:
    "Theo dõi streak ngày học, số phút luyện hàng tuần, tỷ lệ đúng theo kỹ năng và mở lại nhanh bài đang học dở.",
};

export default function DashboardPage() {
  const lessons = getAllLessons();
  return <DashboardClient lessons={lessons} />;
}
