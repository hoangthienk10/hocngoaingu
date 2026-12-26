import { Suspense } from "react";
import type { Metadata } from "next";
import { KidsAuthForm } from "@/components/KidsAuthForm";

export const metadata: Metadata = {
  title: "Đăng nhập — Tiếng anh cho bé",
  description:
    "Đăng nhập bằng Email hoặc Số điện thoại để tiếp tục hành trình học tiếng Anh vui nhộn của bé.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center font-bold text-slate-500">
          Đang tải trang đăng nhập...
        </div>
      }
    >
      <KidsAuthForm mode="login" />
    </Suspense>
  );
}
