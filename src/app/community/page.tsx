import type { Metadata } from "next";
import { CommunityClient } from "@/components/CommunityClient";

export const metadata: Metadata = {
  title: "Cộng đồng học viên, Kết bạn & Chat — LingoFlip",
  description:
    "Chia sẻ bài đăng học tập, kết bạn với học viên cùng mục tiêu và trò chuyện luyện tiếng Anh trực tiếp.",
};

export default function CommunityPage() {
  return <CommunityClient />;
}
