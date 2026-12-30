import { ParentPortalClient } from "@/components/ParentPortalClient";

export const metadata = {
  title: "Cổng Phụ Huynh — Báo Cáo Tuần & Bảo Mật Trẻ Em",
  description:
    "Phụ huynh theo dõi báo cáo tiến độ tuần, đặt mã PIN bảo vệ, giới hạn thời gian học & AI, xem nhật ký đăng nhập bất thường và sao lưu dữ liệu học của bé.",
};

export default function ParentPortalPage() {
  return <ParentPortalClient />;
}
