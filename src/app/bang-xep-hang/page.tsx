import { LeaderboardClient } from "@/components/LeaderboardClient";

export const metadata = {
  title: "Bảng Xếp Hạng Thành Tích — Tiếng anh cho bé",
  description:
    "Xem bảng xếp hạng điểm kinh nghiệm (XP), sao vàng và chuỗi ngày học của các bạn nhỏ Mầm non & Tiểu học.",
};

export default function LeaderboardPage() {
  return <LeaderboardClient />;
}
