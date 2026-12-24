import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Đăng nhập — LingoFlip",
  description: "Đăng nhập tài khoản học viên để tiếp tục lộ trình và sổ tay SRS.",
};

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
