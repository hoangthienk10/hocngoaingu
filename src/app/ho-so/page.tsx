import type { Metadata } from "next";
import { KidsProfileClient } from "@/components/KidsProfileClient";

export const metadata: Metadata = {
  title: "Góc của bé & Phụ huynh — Tiếng anh cho bé",
  description:
    "Xem bộ sưu tập Sao vàng, trạng thái xác thực tài khoản và đổi nhân vật đồng hành của bé.",
};

export default function KidsProfilePage() {
  return <KidsProfileClient />;
}
