"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Award,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  KeyRound,
  RefreshCw,
  Search,
  Shield,
  UserPlus,
  Users,
} from "lucide-react";
import type {
  AdminUsersApiResponse,
  AdminUsersStats,
  PublicUserProfile,
  UserRole,
} from "@/types/admin";

interface AdminUsersClientProps {
  currentAdminId: string;
  currentAdminName: string;
  activeBackend?: "supabase" | "local-db";
}

const LEVEL_OPTIONS = [
  { value: "all", label: "Trình độ: Tất cả" },
  { value: "none", label: "Chưa có placement" },
  { value: "Pre-A1", label: "Pre-A1" },
  { value: "A1", label: "A1" },
  { value: "A2", label: "A2" },
  { value: "B1", label: "B1" },
  { value: "B2", label: "B2" },
  { value: "C1", label: "C1" },
];

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminUsersClient({
  currentAdminId,
  currentAdminName,
  activeBackend = "local-db",
}: AdminUsersClientProps) {
  const [users, setUsers] = useState<PublicUserProfile[]>([]);
  const [stats, setStats] = useState<AdminUsersStats>({
    totalRegistered: 0,
    newLast7Days: 0,
    activeUsers: 0,
    withPlacementCount: 0,
    completedAtLeastOneCount: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 8,
    totalItems: 0,
    totalPages: 1,
  });

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "user" | "admin">("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [showPasswordPanel, setShowPasswordPanel] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "8",
        role: roleFilter,
        level: levelFilter,
      });
      if (debouncedQuery.trim()) {
        params.set("q", debouncedQuery.trim());
      }

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as
        | AdminUsersApiResponse
        | { ok: false; error?: string };

      if (!res.ok || !data.ok) {
        setFeedback({
          type: "error",
          text:
            ("error" in data && data.error) ||
            "Không thể tải danh sách người đăng ký.",
        });
        return;
      }

      setUsers(data.users);
      setStats(data.stats);
      setPagination(data.pagination);
    } catch {
      setFeedback({
        type: "error",
        text: "Lỗi mạng khi tải danh sách người dùng.",
      });
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, levelFilter, page, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (userId: string, nextRole: UserRole) => {
    setFeedback(null);
    setUpdatingId(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        user?: PublicUserProfile;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Không thể thay đổi quyền người dùng.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: `Đã cập nhật quyền của ${data.user?.name ?? userId} thành "${nextRole}".`,
      });
      await fetchUsers();
    } catch {
      setFeedback({
        type: "error",
        text: "Lỗi kết nối khi cập nhật quyền.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (newPassword.length < 8) {
      setFeedback({
        type: "error",
        text: "Mật khẩu mới cần có ít nhất 8 ký tự.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({
        type: "error",
        text: "Xác nhận mật khẩu mới chưa khớp.",
      });
      return;
    }

    setChangingPassword(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Không thể đổi mật khẩu lúc này.",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordPanel(false);
      setFeedback({
        type: "success",
        text:
          data.message ??
          "Đã đổi mật khẩu quản trị thành công. Vui lòng dùng mật khẩu mới cho lần đăng nhập sau.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Lỗi kết nối khi đổi mật khẩu.",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setFeedback(null);
    try {
      const params = new URLSearchParams({
        page: "1",
        pageSize: "50",
        role: roleFilter,
        level: levelFilter,
      });
      if (debouncedQuery.trim()) {
        params.set("q", debouncedQuery.trim());
      }
      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as AdminUsersApiResponse;
      if (!res.ok || !data.ok) {
        setFeedback({ type: "error", text: "Không thể xuất CSV lúc này." });
        return;
      }

      const headers = [
        "ID",
        "Username",
        "Họ tên",
        "Email",
        "Số điện thoại",
        "Vai trò",
        "Trình độ ước lượng",
        "Số bài hoàn thành",
        "Ngày đăng ký",
        "Hoạt động gần nhất",
      ];
      const rows = data.users.map((u) =>
        [
          u.id,
          u.username ?? "",
          u.name,
          u.email,
          u.phone ?? "",
          u.role,
          u.estimatedLevel ?? "Chưa có",
          u.completedLessonsCount,
          u.createdAt,
          u.lastActiveAt,
        ]
          .map(escapeCsvCell)
          .join(",")
      );

      const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `danh-sach-nguoi-dang-ky-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      setFeedback({ type: "error", text: "Xuất file CSV thất bại." });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 dark:bg-violet-950 border border-violet-200 dark:border-violet-800 px-3 py-0.5 text-xs font-black text-violet-700 dark:text-violet-300">
              <Shield className="h-3.5 w-3.5" />
              <span>Quản trị hệ thống • {currentAdminName}</span>
            </div>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                activeBackend === "supabase"
                  ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                  : "border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
              }`}
            >
              {activeBackend === "supabase"
                ? "DB: Supabase Postgres + RLS"
                : "DB: Local Server (.data)"}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Quản lý người đăng ký
          </h1>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
            Theo dõi tăng trưởng học viên, phân quyền tài khoản và xuất dữ liệu
            CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPasswordPanel((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/60 px-4 py-2 text-xs sm:text-sm font-extrabold text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/60 cursor-pointer"
          >
            <KeyRound className="h-4 w-4" />
            {showPasswordPanel ? "Đóng đổi mật khẩu" : "Đổi mật khẩu"}
          </button>
          <button
            type="button"
            onClick={fetchUsers}
            className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Làm mới
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-4 py-2 text-xs sm:text-sm font-black text-white hover:bg-emerald-600 disabled:opacity-60 active:translate-y-0.5 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            {exporting ? "Đang xuất..." : "Xuất CSV"}
          </button>
        </div>
      </div>

      {/* 4 KPI CARDS */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 dark:text-slate-400">
            <span>Tổng người đăng ký</span>
            <Users className="h-4 w-4 text-sky-500" />
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white">
            {stats.totalRegistered}
          </p>
          <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <Activity className="h-3.5 w-3.5" />
            {stats.activeUsers} user hoạt động 7 ngày
          </p>
        </div>

        <div className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 dark:text-slate-400">
            <span>Đăng ký mới 7 ngày</span>
            <UserPlus className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white">
            +{stats.newLast7Days}
          </p>
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Trong 7 ngày gần nhất
          </p>
        </div>

        <div className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 dark:text-slate-400">
            <span>Có kết quả placement</span>
            <Award className="h-4 w-4 text-violet-500" />
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white">
            {stats.withPlacementCount}
          </p>
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {stats.totalRegistered > 0
              ? `${Math.round(
                  (stats.withPlacementCount / stats.totalRegistered) * 100
                )}% tổng tài khoản`
              : "0%"}
          </p>
        </div>

        <div className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 dark:text-slate-400">
            <span>Hoàn thành ≥ 1 bài</span>
            <BookOpenCheck className="h-4 w-4 text-orange-500" />
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white">
            {stats.completedAtLeastOneCount}
          </p>
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Đã có tiến độ học tập
          </p>
        </div>
      </section>

      {/* Change Password Panel */}
      {showPasswordPanel && (
        <section className="rounded-3xl border-2 border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="space-y-0.5">
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              Đổi mật khẩu tài khoản quản trị
            </h2>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Khuyến nghị đổi ngay sau lần đăng nhập đầu tiên. Mật khẩu được băm
              an toàn bằng scrypt trên server.
            </p>
          </div>
          <form
            onSubmit={handleChangePassword}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div className="space-y-1">
              <label
                htmlFor="admin-current-pw"
                className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
              >
                Mật khẩu hiện tại
              </label>
              <input
                id="admin-current-pw"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Nhập mật khẩu hiện tại"
                className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="admin-new-pw"
                className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
              >
                Mật khẩu mới (≥ 8 ký tự)
              </label>
              <input
                id="admin-new-pw"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới"
                className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="admin-confirm-pw"
                className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
              >
                Nhập lại mật khẩu mới
              </label>
              <div className="flex gap-2">
                <input
                  id="admin-confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Xác nhận mật khẩu"
                  className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="shrink-0 rounded-2xl bg-violet-600 border-b-4 border-violet-800 px-4 py-2 text-xs font-black text-white hover:bg-violet-700 disabled:opacity-60 cursor-pointer"
                >
                  {changingPassword ? "Đang lưu..." : "Lưu"}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`rounded-2xl border-2 px-4 py-3 text-sm font-bold ${
            feedback.type === "success"
              ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300"
              : "border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Search, Filters & Table */}
      <section className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên, email hoặc SĐT..."
              className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-3 py-2.5 text-sm font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Lọc theo vai trò"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as "all" | "user" | "admin");
              setPage(1);
            }}
            className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            <option value="all">Vai trò: Tất cả</option>
            <option value="user">User (Học viên)</option>
            <option value="admin">Admin (Quản trị)</option>
          </select>

          <select
            aria-label="Lọc theo trình độ"
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            {LEVEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b-2 border-slate-100 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-400">
                <th className="py-3 px-2">Người dùng</th>
                <th className="py-3 px-2">Liên hệ (Email / SĐT)</th>
                <th className="py-3 px-2">Trình độ</th>
                <th className="py-3 px-2 text-center">Bài xong</th>
                <th className="py-3 px-2">Đăng ký / Hoạt động</th>
                <th className="py-3 px-2">Phân quyền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center font-bold text-slate-400"
                  >
                    Đang tải dữ liệu từ /api/admin/users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center font-bold text-slate-400"
                  >
                    Không tìm thấy người đăng ký nào khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                users.map((item) => {
                  const isSelf = item.id === currentAdminId;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-amber-50/40 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-2">
                        <p className="font-black text-slate-900 dark:text-white flex flex-wrap items-center gap-1.5">
                          <span>{item.name}</span>
                          {item.username && (
                            <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                              @{item.username}
                            </span>
                          )}
                          {isSelf && (
                            <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                              (Bạn)
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {item.id}
                        </p>
                      </td>

                      <td className="py-3.5 px-2">
                        <p className="font-bold text-slate-700 dark:text-slate-200">
                          {item.email}
                        </p>
                        {item.phone && (
                          <p className="text-xs font-semibold text-slate-500">
                            SĐT: {item.phone}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-2">
                        {item.estimatedLevel ? (
                          <span className="inline-flex rounded-full bg-sky-100 dark:bg-sky-950 px-2.5 py-0.5 text-xs font-black text-sky-800 dark:text-sky-300">
                            {item.estimatedLevel}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-slate-400">
                            Chưa test
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-2 text-center font-black text-slate-800 dark:text-slate-100">
                        {item.completedLessonsCount}
                      </td>

                      <td className="py-3.5 px-2 text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                        <p>ĐK: {formatDateTime(item.createdAt)}</p>
                        <p>HĐ: {formatDateTime(item.lastActiveAt)}</p>
                      </td>

                      <td className="py-3.5 px-2">
                        <select
                          aria-label={`Đổi quyền cho ${item.name}`}
                          value={item.role}
                          disabled={updatingId === item.id}
                          onChange={(e) =>
                            handleRoleChange(
                              item.id,
                              e.target.value as UserRole
                            )
                          }
                          className={`rounded-xl border-2 px-2.5 py-1.5 text-xs font-black cursor-pointer disabled:opacity-50 ${
                            item.role === "admin"
                              ? "border-violet-300 dark:border-violet-700 bg-violet-50 dark:bg-violet-950 text-violet-800 dark:text-violet-300"
                              : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          <option value="user">user</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
          <span>
            Hiển thị {users.length} / {pagination.totalItems} kết quả (Trang{" "}
            {pagination.page}/{pagination.totalPages})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-slate-200 dark:border-slate-700 px-3 py-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Trước
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              className="inline-flex items-center gap-1 rounded-xl border-2 border-slate-200 dark:border-slate-700 px-3 py-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              Sau
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
