"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Crown,
  Download,
  KeyRound,
  Lock,
  Megaphone,
  PartyPopper,
  Power,
  RefreshCw,
  Search,
  Send,
  Shield,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AdminLessonsTab } from "@/components/AdminLessonsTab";
import { ANNOUNCEMENTS_REFRESH_EVENT } from "@/components/FloatingAnnouncementBanner";
import type {
  AdminUsersApiResponse,
  AdminUsersStats,
  PublicUserProfile,
  UserPlan,
  UserRole,
  UserStatus,
} from "@/types/admin";
import type {
  AnnouncementAudience,
  AnnouncementRecord,
  AnnouncementVariant,
} from "@/types/announcement";

interface AdminUsersClientProps {
  currentAdminId: string;
  currentAdminName: string;
  activeBackend?: "supabase" | "local-db";
  initialTab?: "users" | "announcements" | "lessons";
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

const AUDIENCE_LABELS: Record<AnnouncementAudience, string> = {
  all: "Tất cả mọi người (kể cả khách)",
  logged_in: "Tất cả tài khoản đã đăng nhập",
  free: "Chỉ tài khoản gói Free",
  pro: "Chỉ tài khoản gói Pro",
  vip: "Chỉ tài khoản gói VIP",
};

const VARIANT_LABELS: Record<
  AnnouncementVariant,
  { label: string; badgeClass: string; Icon: typeof Megaphone }
> = {
  info: {
    label: "Thông báo",
    badgeClass:
      "bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
    Icon: Megaphone,
  },
  celebration: {
    label: "Tin vui / Chúc mừng",
    badgeClass:
      "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    Icon: PartyPopper,
  },
  promo: {
    label: "Ưu đãi Pro / VIP",
    badgeClass:
      "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    Icon: Crown,
  },
  warning: {
    label: "Lưu ý / Bảo trì",
    badgeClass:
      "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    Icon: AlertTriangle,
  },
};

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
  initialTab = "users",
}: AdminUsersClientProps) {
  const [activeTab, setActiveTab] = useState<"users" | "announcements" | "lessons">(
    initialTab
  );

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Users state
  const [users, setUsers] = useState<PublicUserProfile[]>([]);
  const [stats, setStats] = useState<AdminUsersStats>({
    totalRegistered: 0,
    newLast7Days: 0,
    activeUsers: 0,
    withPlacementCount: 0,
    completedAtLeastOneCount: 0,
    upgradedUsersCount: 0,
    suspendedUsersCount: 0,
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
  const [planFilter, setPlanFilter] = useState<"all" | UserPlan>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | UserStatus>("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PublicUserProfile | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  // Admin password rotation state
  const [showPasswordPanel, setShowPasswordPanel] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // Broadcast Announcements state
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(false);
  const [annTitle, setAnnTitle] = useState("");
  const [annMessage, setAnnMessage] = useState("");
  const [annVariant, setAnnVariant] = useState<AnnouncementVariant>("info");
  const [annAudience, setAnnAudience] = useState<AnnouncementAudience>("all");
  const [annCtaLabel, setAnnCtaLabel] = useState("");
  const [annCtaUrl, setAnnCtaUrl] = useState("");
  const [annExpiresHours, setAnnExpiresHours] = useState<string>("0");
  const [publishingAnn, setPublishingAnn] = useState(false);
  const [busyAnnId, setBusyAnnId] = useState<string | null>(null);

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
        plan: planFilter,
        status: statusFilter,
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
  }, [debouncedQuery, levelFilter, page, planFilter, roleFilter, statusFilter]);

  const fetchAnnouncements = useCallback(async () => {
    setLoadingAnnouncements(true);
    try {
      const res = await fetch("/api/admin/announcements", {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok: boolean;
        announcements?: AnnouncementRecord[];
        error?: string;
      };
      if (res.ok && data.ok && Array.isArray(data.announcements)) {
        setAnnouncements(data.announcements);
      }
    } catch {
      // Ignore transient error
    } finally {
      setLoadingAnnouncements(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const handlePatchUser = async (
    userId: string,
    patch: { role?: UserRole; plan?: UserPlan; status?: UserStatus },
    successMessage: string
  ) => {
    setFeedback(null);
    setUpdatingId(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as {
        ok: boolean;
        user?: PublicUserProfile;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Không thể cập nhật tài khoản người dùng.",
        });
        return;
      }

      setFeedback({ type: "success", text: successMessage });
      await fetchUsers();
    } catch {
      setFeedback({
        type: "error",
        text: "Lỗi kết nối khi cập nhật người dùng.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteTarget) return;
    setFeedback(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as {
        ok: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Không thể xóa tài khoản người dùng.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: `Đã xóa vĩnh viễn tài khoản ${deleteTarget.name} (${deleteTarget.email}).`,
      });
      setDeleteTarget(null);
      await fetchUsers();
    } catch {
      setFeedback({
        type: "error",
        text: "Lỗi kết nối khi xóa tài khoản.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setPublishingAnn(true);
    try {
      const hours = Number.parseInt(annExpiresHours, 10) || 0;
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: annTitle,
          message: annMessage,
          variant: annVariant,
          targetAudience: annAudience,
          ctaLabel: annCtaLabel.trim() || null,
          ctaUrl: annCtaUrl.trim() || null,
          isActive: true,
          expiresInHours: hours > 0 ? hours : null,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        announcement?: AnnouncementRecord;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Không thể phát thông báo nổi.",
        });
        return;
      }

      setAnnTitle("");
      setAnnMessage("");
      setAnnCtaLabel("");
      setAnnCtaUrl("");
      setAnnExpiresHours("0");
      setFeedback({
        type: "success",
        text: `Đã phát thông báo nổi "${data.announcement?.title}" tới ${AUDIENCE_LABELS[annAudience]}!`,
      });
      await fetchAnnouncements();
      window.dispatchEvent(new Event(ANNOUNCEMENTS_REFRESH_EVENT));
    } catch {
      setFeedback({
        type: "error",
        text: "Lỗi kết nối khi phát thông báo nổi.",
      });
    } finally {
      setPublishingAnn(false);
    }
  };

  const handleToggleAnnouncement = async (item: AnnouncementRecord) => {
    setFeedback(null);
    setBusyAnnId(item.id);
    try {
      const res = await fetch(`/api/admin/announcements/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Không thể thay đổi trạng thái thông báo.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: item.isActive
          ? `Đã tạm tắt thông báo "${item.title}".`
          : `Đã bật hiển thị lại thông báo "${item.title}".`,
      });
      await fetchAnnouncements();
      window.dispatchEvent(new Event(ANNOUNCEMENTS_REFRESH_EVENT));
    } catch {
      setFeedback({ type: "error", text: "Lỗi kết nối khi cập nhật thông báo." });
    } finally {
      setBusyAnnId(null);
    }
  };

  const handleDeleteAnnouncement = async (item: AnnouncementRecord) => {
    setFeedback(null);
    setBusyAnnId(item.id);
    try {
      const res = await fetch(`/api/admin/announcements/${item.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Không thể xóa thông báo.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: `Đã xóa thông báo "${item.title}".`,
      });
      await fetchAnnouncements();
      window.dispatchEvent(new Event(ANNOUNCEMENTS_REFRESH_EVENT));
    } catch {
      setFeedback({ type: "error", text: "Lỗi kết nối khi xóa thông báo." });
    } finally {
      setBusyAnnId(null);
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
        plan: planFilter,
        status: statusFilter,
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
        "Gói tài khoản",
        "Trạng thái",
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
          u.plan,
          u.status,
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

  const activeAnnCount = announcements.filter(
    (a) => a.isActive && (!a.expiresAt || new Date(a.expiresAt).getTime() > Date.now())
  ).length;
  const previewVariant = VARIANT_LABELS[annVariant];
  const PreviewIcon = previewVariant.Icon;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 dark:bg-violet-950 border border-violet-200 dark:border-violet-800 px-3 py-0.5 text-xs font-black text-violet-700 dark:text-violet-300">
            <Shield className="h-3.5 w-3.5" />
            <span>Quản trị hệ thống • {currentAdminName}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Trung tâm Quản trị Tiếng anh cho bé
          </h1>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
            Nâng cấp gói Pro/VIP, khóa/mở khóa, xóa tài khoản và phát thông báo
            nổi tới toàn bộ học viên.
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
            onClick={() => {
              fetchUsers();
              fetchAnnouncements();
            }}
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
            {stats.suspendedUsersCount > 0
              ? `${stats.suspendedUsersCount} tài khoản đang tạm khóa`
              : "Tất cả tài khoản đang hoạt động"}
          </p>
        </div>

        <div className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 dark:text-slate-400">
            <span>Tài khoản Pro / VIP</span>
            <Crown className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white">
            {stats.upgradedUsersCount}
          </p>
          <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
            {stats.totalRegistered > 0
              ? `${Math.round(
                  (stats.upgradedUsersCount / stats.totalRegistered) * 100
                )}% đã nâng cấp`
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
            {activeAnnCount} thông báo nổi đang phát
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
              Khuyến nghị đổi ngay sau lần đăng nhập đầu tiên.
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
          className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-sm font-bold ${
            feedback.type === "success"
              ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300"
              : "border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className={`inline-flex items-center gap-2 rounded-2xl border-2 px-5 py-2.5 text-sm font-black transition-all cursor-pointer ${
            activeTab === "users"
              ? "border-sky-500 bg-sky-500 text-white shadow-xs"
              : "border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Quản lý tài khoản ({stats.totalRegistered})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("announcements")}
          className={`inline-flex items-center gap-2 rounded-2xl border-2 px-5 py-2.5 text-sm font-black transition-all cursor-pointer ${
            activeTab === "announcements"
              ? "border-violet-600 bg-violet-600 text-white shadow-xs"
              : "border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800"
          }`}
        >
          <Megaphone className="h-4 w-4" />
          <span>Thông báo đầu trang ({activeAnnCount} đang phát)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("lessons")}
          className={`inline-flex items-center gap-2 rounded-2xl border-2 px-5 py-2.5 text-sm font-black transition-all cursor-pointer ${
            activeTab === "lessons"
              ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
              : "border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800"
          }`}
        >
          <BookOpenCheck className="h-4 w-4" />
          <span>Quản lý bài học (CMS)</span>
        </button>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: USERS MANAGEMENT                                              */}
      {/* ==================================================================== */}
      {activeTab === "users" && (
        <section className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5">
          {/* Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative sm:col-span-2 lg:col-span-2">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo tên, @username, email hoặc SĐT..."
                className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-3 py-2.5 text-sm font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <select
              aria-label="Lọc theo gói tài khoản"
              value={planFilter}
              onChange={(e) => {
                setPlanFilter(e.target.value as "all" | UserPlan);
                setPage(1);
              }}
              className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-200 focus:border-sky-500 focus:outline-none"
            >
              <option value="all">Gói: Tất cả</option>
              <option value="free">Free</option>
              <option value="pro">⭐ Pro</option>
              <option value="vip">👑 VIP</option>
            </select>

            <select
              aria-label="Lọc theo vai trò"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as "all" | "user" | "admin");
                setPage(1);
              }}
              className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-200 focus:border-sky-500 focus:outline-none"
            >
              <option value="all">Vai trò: Tất cả</option>
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>

            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Lọc theo trạng thái"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as "all" | UserStatus);
                  setPage(1);
                }}
                className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 focus:border-sky-500 focus:outline-none"
              >
                <option value="all">Trạng thái</option>
                <option value="active">Hoạt động</option>
                <option value="suspended">Tạm khóa</option>
              </select>

              <select
                aria-label="Lọc theo trình độ"
                value={levelFilter}
                onChange={(e) => {
                  setLevelFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 focus:border-sky-500 focus:outline-none"
              >
                {LEVEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Delete Confirmation Modal (Inline Overlay) */}
          {deleteTarget && (
            <div
              role="dialog"
              aria-modal="true"
              className="rounded-2xl border-2 border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="text-sm font-black text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4" />
                  Xác nhận xóa vĩnh viễn tài khoản &ldquo;{deleteTarget.name}&rdquo;?
                </p>
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                  Email: <strong>{deleteTarget.email}</strong>. Toàn bộ hồ sơ,
                  sao vàng và lịch sử học tập sẽ bị xóa sạch khỏi hệ thống và
                  không thể khôi phục.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDeleteUser}
                  className="rounded-xl bg-rose-600 border-b-4 border-rose-800 px-4 py-2 text-xs font-black text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                >
                  {deleting ? "Đang xóa..." : "Xác nhận xóa vĩnh viễn"}
                </button>
              </div>
            </div>
          )}

          {/* Users Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b-2 border-slate-100 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-2">Người dùng</th>
                  <th className="py-3 px-2">Liên hệ</th>
                  <th className="py-3 px-2">Nâng cấp gói</th>
                  <th className="py-3 px-2">Phân quyền</th>
                  <th className="py-3 px-2 text-center">Tiến độ</th>
                  <th className="py-3 px-2 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center font-bold text-slate-400"
                    >
                      Đang tải danh sách tài khoản...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center font-bold text-slate-400"
                    >
                      Không tìm thấy tài khoản nào khớp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  users.map((item) => {
                    const isSelf = item.id === currentAdminId;
                    const isSuspended = item.status === "suspended";
                    const busy = updatingId === item.id;
                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors ${
                          isSuspended
                            ? "bg-rose-50/40 dark:bg-rose-950/15"
                            : "hover:bg-amber-50/40 dark:hover:bg-slate-800/40"
                        }`}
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
                            {isSuspended && (
                              <span className="rounded-full bg-rose-100 dark:bg-rose-950 px-2 py-0.5 text-[10px] font-black text-rose-700 dark:text-rose-300">
                                Đã khóa
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            ĐK: {formatDateTime(item.createdAt)}
                          </p>
                        </td>

                        <td className="py-3.5 px-2">
                          <p className="font-bold text-slate-700 dark:text-slate-200 break-all">
                            {item.email}
                          </p>
                          {item.phone && (
                            <p className="text-xs font-semibold text-slate-500">
                              SĐT: {item.phone}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-2">
                          <select
                            aria-label={`Nâng cấp gói cho ${item.name}`}
                            value={item.plan}
                            disabled={busy}
                            onChange={(e) => {
                              const nextPlan = e.target.value as UserPlan;
                              void handlePatchUser(
                                item.id,
                                { plan: nextPlan },
                                `Đã cập nhật gói của ${item.name} sang "${nextPlan.toUpperCase()}".`
                              );
                            }}
                            className={`rounded-xl border-2 px-2.5 py-1.5 text-xs font-black cursor-pointer disabled:opacity-50 ${
                              item.plan === "vip"
                                ? "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300"
                                : item.plan === "pro"
                                ? "border-violet-300 dark:border-violet-700 bg-violet-50 dark:bg-violet-950 text-violet-800 dark:text-violet-300"
                                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200"
                            }`}
                          >
                            <option value="free">Free</option>
                            <option value="pro">⭐ Pro</option>
                            <option value="vip">👑 VIP</option>
                          </select>
                        </td>

                        <td className="py-3.5 px-2">
                          <select
                            aria-label={`Đổi quyền cho ${item.name}`}
                            value={item.role}
                            disabled={busy}
                            onChange={(e) => {
                              const nextRole = e.target.value as UserRole;
                              void handlePatchUser(
                                item.id,
                                { role: nextRole },
                                `Đã đổi quyền của ${item.name} thành "${nextRole}".`
                              );
                            }}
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

                        <td className="py-3.5 px-2 text-center">
                          <span className="font-black text-slate-800 dark:text-slate-100">
                            {item.completedLessonsCount} bài
                          </span>
                          {item.estimatedLevel && (
                            <span className="ml-1.5 inline-flex rounded-full bg-sky-100 dark:bg-sky-950 px-2 py-0.5 text-[10px] font-black text-sky-800 dark:text-sky-300">
                              {item.estimatedLevel}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-2">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={busy || isSelf}
                              title={
                                isSelf
                                  ? "Không thể tự khóa tài khoản của bạn"
                                  : isSuspended
                                  ? "Mở khóa tài khoản"
                                  : "Tạm khóa tài khoản"
                              }
                              onClick={() => {
                                const nextStatus: UserStatus = isSuspended
                                  ? "active"
                                  : "suspended";
                                void handlePatchUser(
                                  item.id,
                                  { status: nextStatus },
                                  isSuspended
                                    ? `Đã mở khóa tài khoản ${item.name}.`
                                    : `Đã tạm khóa tài khoản ${item.name}.`
                                );
                              }}
                              className={`inline-flex items-center gap-1 rounded-xl border-2 px-2.5 py-1.5 text-[11px] font-black transition-colors disabled:opacity-35 cursor-pointer ${
                                isSuspended
                                  ? "border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
                                  : "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 hover:bg-amber-100"
                              }`}
                            >
                              {isSuspended ? (
                                <>
                                  <Unlock className="h-3.5 w-3.5" />
                                  <span>Mở</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="h-3.5 w-3.5" />
                                  <span>Khóa</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={busy || isSelf}
                              title={
                                isSelf
                                  ? "Không thể tự xóa tài khoản của bạn"
                                  : "Xóa vĩnh viễn tài khoản"
                              }
                              onClick={() => setDeleteTarget(item)}
                              className="inline-flex items-center gap-1 rounded-xl border-2 border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-2.5 py-1.5 text-[11px] font-black text-rose-700 dark:text-rose-300 hover:bg-rose-100 disabled:opacity-35 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Xóa</span>
                            </button>
                          </div>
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
              Hiển thị {users.length} / {pagination.totalItems} tài khoản (Trang{" "}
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
      )}

      {/* ==================================================================== */}
      {/* TAB 2: BROADCAST FLOATING ANNOUNCEMENTS                              */}
      {/* ==================================================================== */}
      {activeTab === "announcements" && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Compose Broadcast Form */}
            <form
              onSubmit={handlePublishAnnouncement}
              className="lg:col-span-7 rounded-3xl border-2 border-violet-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4"
            >
              <div className="space-y-0.5">
                <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Megaphone className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                  Tạo thông báo nổi mới
                </h2>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Thông báo sẽ chạy dạng băng rôn chữ trên đầu trang web cho tất cả tài khoản
                  thuộc đối tượng nhận.
                </p>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="ann-title"
                  className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
                >
                  Tiêu đề thông báo
                </label>
                <input
                  id="ann-title"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Ví dụ: 🎉 Đã ra mắt 5 bài học tiếng Anh mới cùng Cô Thỏ AI!"
                  className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="ann-message"
                  className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
                >
                  Nội dung thông báo
                </label>
                <textarea
                  id="ann-message"
                  required
                  rows={3}
                  minLength={4}
                  maxLength={400}
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="Nhập nội dung ngắn gọn, thân thiện gửi đến phụ huynh và các bé..."
                  className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="ann-variant"
                    className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
                  >
                    Kiểu hiển thị
                  </label>
                  <select
                    id="ann-variant"
                    value={annVariant}
                    onChange={(e) =>
                      setAnnVariant(e.target.value as AnnouncementVariant)
                    }
                    className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <option value="info">📢 Thông báo (Xanh)</option>
                    <option value="celebration">🎉 Tin vui (Xanh lá)</option>
                    <option value="promo">👑 Ưu đãi Pro/VIP (Vàng)</option>
                    <option value="warning">⚠️ Lưu ý / Bảo trì (Đỏ)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="ann-audience"
                    className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
                  >
                    Đối tượng nhận
                  </label>
                  <select
                    id="ann-audience"
                    value={annAudience}
                    onChange={(e) =>
                      setAnnAudience(e.target.value as AnnouncementAudience)
                    }
                    className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    {(
                      Object.keys(AUDIENCE_LABELS) as AnnouncementAudience[]
                    ).map((key) => (
                      <option key={key} value={key}>
                        {AUDIENCE_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="ann-expires"
                    className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
                  >
                    Tự ẩn sau
                  </label>
                  <select
                    id="ann-expires"
                    value={annExpiresHours}
                    onChange={(e) => setAnnExpiresHours(e.target.value)}
                    className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <option value="0">Không hết hạn (tắt thủ công)</option>
                    <option value="24">24 giờ (1 ngày)</option>
                    <option value="72">72 giờ (3 ngày)</option>
                    <option value="168">7 ngày</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="ann-cta-label"
                    className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
                  >
                    Tên nút hành động (tùy chọn)
                  </label>
                  <input
                    id="ann-cta-label"
                    type="text"
                    value={annCtaLabel}
                    onChange={(e) => setAnnCtaLabel(e.target.value)}
                    placeholder="Ví dụ: Thử Cô Thỏ AI ngay"
                    className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="ann-cta-url"
                    className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
                  >
                    Đường dẫn nút (tùy chọn)
                  </label>
                  <input
                    id="ann-cta-url"
                    type="text"
                    value={annCtaUrl}
                    onChange={(e) => setAnnCtaUrl(e.target.value)}
                    placeholder="/ai-studio hoặc https://..."
                    className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={publishingAnn}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-600 border-b-4 border-violet-800 px-5 py-3 text-sm font-black text-white hover:bg-violet-700 disabled:opacity-60 active:translate-y-0.5 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>
                  {publishingAnn
                    ? "Đang phát thông báo..."
                    : "Phát thông báo nổi ngay tới người dùng"}
                </span>
              </button>
            </form>

            {/* Live Preview Card */}
            <div className="lg:col-span-5 rounded-3xl border-2 border-dashed border-amber-300 dark:border-slate-700 bg-amber-50/50 dark:bg-slate-900/50 p-5 sm:p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Xem trước băng rôn đầu trang (Live Preview)
                </span>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Đây là dải thông báo chạy chữ mà học viên sẽ thấy ngay trên đầu trang web (di chuột vào sẽ tự tạm dừng để đọc).
                </p>
              </div>

              <div className="overflow-hidden rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 shadow-md">
                <div
                  className={`marquee-ribbon flex h-10 items-center text-white ${
                    annVariant === "celebration"
                      ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600"
                      : annVariant === "promo"
                      ? "bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500"
                      : annVariant === "warning"
                      ? "bg-gradient-to-r from-rose-600 via-red-600 to-orange-600"
                      : "bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600"
                  }`}
                >
                  <div className="shrink-0 pl-2.5 pr-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/20 px-2 py-0.5 text-[10px] font-black">
                      <PreviewIcon className="h-3 w-3" />
                      {previewVariant.label}
                    </span>
                  </div>
                  <div className="relative flex-1 overflow-hidden">
                    <div
                      className="animate-marquee-ticker items-center"
                      style={{ animationDuration: "16s" }}
                    >
                      {[0, 1].map((copy) => (
                        <div
                          key={copy}
                          className="flex shrink-0 items-center gap-3 pr-10 whitespace-nowrap text-xs"
                        >
                          <span className="font-black">
                            ✦ {annTitle.trim() || "Tiêu đề thông báo sẽ chạy ở đây"}
                          </span>
                          <span className="text-white/60">•</span>
                          <span className="font-semibold text-white/95">
                            {(
                              annMessage.trim() ||
                              "Nội dung thông báo ngắn gọn gửi tới tất cả tài khoản sẽ chạy ngang trên đầu trang."
                            ).replace(/\s+/g, " ")}
                          </span>
                          {annCtaLabel.trim() && (
                            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-slate-900">
                              {annCtaLabel.trim()} →
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="shrink-0 px-2">
                    <X className="h-3.5 w-3.5 text-white/80" />
                  </div>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5 bg-white dark:bg-slate-900 border-t border-amber-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-800 dark:text-white">
                    <span>🐣</span>
                    <span>Tiếng anh cho bé</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">
                    Thanh điều hướng bên dưới
                  </span>
                </div>
              </div>

              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Đối tượng: <strong>{AUDIENCE_LABELS[annAudience]}</strong>
              </p>
            </div>
          </section>

          {/* Existing Broadcast List */}
          <section className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              Danh sách thông báo đã phát ({announcements.length})
            </h2>

            {loadingAnnouncements ? (
              <p className="text-sm font-bold text-slate-400 py-6 text-center">
                Đang tải danh sách thông báo...
              </p>
            ) : announcements.length === 0 ? (
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 py-6 text-center">
                Chưa có thông báo nổi nào. Hãy tạo thông báo đầu tiên ở khung
                phía trên!
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {announcements.map((item) => {
                  const v = VARIANT_LABELS[item.variant] ?? VARIANT_LABELS.info;
                  const expired =
                    item.expiresAt !== null &&
                    new Date(item.expiresAt).getTime() <= Date.now();
                  const busy = busyAnnId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black ${v.badgeClass}`}
                          >
                            {v.label}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                              !item.isActive
                                ? "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                : expired
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                            }`}
                          >
                            {!item.isActive
                              ? "Đã tắt"
                              : expired
                              ? "Đã hết hạn"
                              : "Đang phát nổi"}
                          </span>
                          <span className="text-[11px] font-bold text-slate-400">
                            • {AUDIENCE_LABELS[item.targetAudience]}
                          </span>
                        </div>
                        <p className="text-sm font-black text-slate-900 dark:text-white">
                          {item.title}
                        </p>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {item.message}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Tạo lúc: {formatDateTime(item.createdAt)}
                          {item.expiresAt &&
                            ` • Hết hạn: ${formatDateTime(item.expiresAt)}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleAnnouncement(item)}
                          className={`inline-flex items-center gap-1 rounded-xl border-2 px-3 py-1.5 text-xs font-black cursor-pointer disabled:opacity-50 ${
                            item.isActive
                              ? "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300"
                              : "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {item.isActive ? "Tắt" : "Bật"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeleteAnnouncement(item)}
                          className="inline-flex items-center gap-1 rounded-xl border-2 border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-3 py-1.5 text-xs font-black text-rose-700 dark:text-rose-300 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Xóa
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: FREE LESSON CMS (SUPABASE + AI DRAFT)                         */}
      {/* ==================================================================== */}
      {activeTab === "lessons" && <AdminLessonsTab onFeedback={setFeedback} />}
    </div>
  );
}
