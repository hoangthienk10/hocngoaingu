import type { Metadata } from "next";
import { ProfileView } from "@/components/ProfileView";
import { getAllTopics } from "@/lib/vocabulary";

export const metadata: Metadata = {
  title: "Trang cá nhân học viên — LingoFlip",
  description:
    "Quản lý hồ sơ cá nhân, theo dõi mục tiêu hàng ngày, chuỗi ngày học và lộ trình học tiếng Anh riêng của bạn.",
};

export default function ProfilePage() {
  const topics = getAllTopics();
  return <ProfileView topics={topics} />;
}
