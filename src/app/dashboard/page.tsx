import type { Metadata } from "next";
import { KidsProfileClient } from "@/components/KidsProfileClient";

export const metadata: Metadata = {
  title: "Bảng tiến độ học tập — Tiếng anh cho bé",
  description:
    "Theo dõi sao vàng, ngày chăm chỉ và bộ sưu tập bài học AI của bé.",
};

export default function DashboardPage() {
  return <KidsProfileClient />;
}
