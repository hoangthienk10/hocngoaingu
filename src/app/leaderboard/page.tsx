import type { Metadata } from "next";
import { LeaderboardClient } from "@/components/LeaderboardClient";

export const metadata: Metadata = {
  title: "Bảng xếp hạng & Tuyên dương học viên — LingoFlip",
  description:
    "Xem bảng xếp hạng điểm XP, chuỗi ngày học, cấp bậc CEFR và góc tuyên dương học viên tiêu biểu theo từng nhóm đối tượng.",
};

export default function LeaderboardPage() {
  return <LeaderboardClient />;
}
