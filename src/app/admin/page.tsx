import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { AdminUsersClient } from "@/components/AdminUsersClient";
import { getServerSessionUser } from "@/lib/server/require-admin";
import { getActiveDataBackend } from "@/lib/server/supabase";

export const metadata: Metadata = {
  title: "Quản lý người đăng ký (Admin) — Tiếng anh cho bé",
  description:
    "Trang quản trị danh sách người đăng ký, phân quyền user/admin và xuất báo cáo CSV.",
};

interface AdminPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const user = await getServerSessionUser();
  const resolvedParams = await searchParams;
  const initialTab =
    resolvedParams.tab === "lessons" || resolvedParams.tab === "announcements"
      ? resolvedParams.tab
      : "users";

  // 1. Chưa đăng nhập -> redirect về /auth/login
  if (!user) {
    redirect("/auth/login?next=/admin");
  }

  // 2. Không phải admin -> báo 403 & nút về /dashboard
  if (user.role !== "admin") {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-3xl border-2 border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 p-8 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <span className="inline-flex rounded-full bg-rose-100 dark:bg-rose-950 px-3 py-0.5 text-xs font-black text-rose-700 dark:text-rose-300">
              HTTP 403 — Forbidden
            </span>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              Bạn không có quyền truy cập trang Quản trị
            </h1>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 leading-relaxed">
              Tài khoản <strong>{user.email}</strong> hiện đang có quyền{" "}
              <code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-xs">
                user
              </code>
              . Chỉ tài khoản có quyền{" "}
              <code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-xs">
                admin
              </code>{" "}
              mới có thể xem danh sách người đăng ký.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2.5 text-sm font-black text-white hover:bg-sky-600"
            >
              <ArrowLeft className="h-4 w-4" />
              Về /dashboard
            </Link>
            <Link
              href="/"
              className="inline-flex items-center rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminUsersClient
      currentAdminId={user.id}
      currentAdminName={user.name}
      activeBackend={getActiveDataBackend()}
      initialTab={initialTab}
    />
  );
}
