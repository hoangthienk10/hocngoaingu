import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Đăng nhập & Tạo tài khoản — LingoFlip",
  description:
    "Tạo tài khoản học viên để lưu tiến độ riêng, truy cập trang cá nhân và xây dựng lộ trình học tiếng Anh cá nhân hóa.",
};

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-slate-500">
          Đang tải trang đăng nhập...
        </div>
      }
    >
      <AuthForm />
    </Suspense>
  );
}
