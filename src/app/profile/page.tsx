import type { Metadata } from "next";
import { ProfileView } from "@/components/ProfileView";

export const metadata: Metadata = {
  title: "Hồ sơ học viên — LingoFlip",
  description: "Quản lý thông tin tài khoản và truy cập nhanh Dashboard, Lộ trình & Sổ tay SRS.",
};

export default function ProfilePage() {
  return <ProfileView />;
}
