import { Suspense } from "react";
import type { Metadata } from "next";
import { KidsAuthForm } from "@/components/KidsAuthForm";

export const metadata: Metadata = {
  title: "Đăng ký & Xác thực OTP — Tiếng anh cho bé",
  description:
    "Tạo tài khoản Tiếng anh cho bé với bước xác thực OTP 6 chữ số qua Email hoặc Số điện thoại.",
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center font-bold text-slate-500">
          Đang tải trang đăng ký...
        </div>
      }
    >
      <KidsAuthForm mode="register" />
    </Suspense>
  );
}
