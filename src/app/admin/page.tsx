import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getAllLessons, getAllTracks } from "@/lib/content";

export const metadata: Metadata = {
  title: "Trang Quản trị viên — LingoFlip",
  description:
    "Quản lý tài khoản học viên, tuyên dương thành tích, thêm bài học CMS và kiểm duyệt cộng đồng.",
};

export default function AdminPage() {
  const tracks = getAllTracks();
  const baseLessons = getAllLessons();
  return <AdminDashboardClient tracks={tracks} baseLessons={baseLessons} />;
}
