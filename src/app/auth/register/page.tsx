import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Đăng ký tài khoản — LingoFlip",
  description: "Tạo tài khoản học viên LingoFlip miễn phí để lưu tiến độ riêng.",
};

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
