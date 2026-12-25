"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  Shield,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  AUDIENCE_LABELS,
  AVATAR_COLOR_CLASSES,
  LEVEL_LABELS,
  type AudienceGroup,
  type AvatarColor,
  type EnglishLevel,
} from "@/types/user";

interface AuthFormProps {
  mode: "login" | "register";
}

const AVATAR_COLORS: AvatarColor[] = [
  "indigo",
  "violet",
  "emerald",
  "amber",
  "rose",
  "sky",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const { user, isAuthReady, register, login, quickDemoLogin, logout } =
    useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [audienceGroup, setAudienceGroup] = useState<AudienceGroup>("working");
  const [level, setLevel] = useState<EnglishLevel>("intermediate");
  const [dailyGoal, setDailyGoal] = useState<number>(15);
  const [avatarColor, setAvatarColor] = useState<AvatarColor>("indigo");
  const [migrateGuestProgress, setMigrateGuestProgress] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result =
        mode === "register"
          ? await register({
              name,
              email,
              password,
              audienceGroup,
              level,
              dailyGoal,
              avatarColor,
              migrateGuestProgress,
            })
          : await login(email, password);

      if (!result.ok) {
        setError(result.error ?? "Đã có lỗi xảy ra. Vui lòng thử lại.");
        return;
      }

      router.push(result.user?.role === "admin" ? "/admin" : "/dashboard");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickLogin = async (role: "admin" | "student") => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await quickDemoLogin(role);
      if (res.ok) {
        router.push(role === "admin" ? "/admin" : "/dashboard");
      } else {
        setError(res.error ?? "Không thể đăng nhập nhanh.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthReady && user) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-sm space-y-5">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br text-xl font-extrabold text-white ${AVATAR_COLOR_CLASSES[user.avatarColor]}`}
          >
            {getInitials(user.name)}
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              {user.role === "admin" ? "Quản trị viên" : "Học viên"} • Đã đăng
              nhập
            </p>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
              {user.name}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {user.email}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <Link
              href={user.role === "admin" ? "/admin" : "/dashboard"}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              <User className="h-4 w-4" />
              {user.role === "admin" ? "Vào trang Quản trị" : "Mở Dashboard"}
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-10 sm:py-14">
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
            {mode === "register" ? (
              <UserPlus className="h-6 w-6" />
            ) : (
              <LogIn className="h-6 w-6" />
            )}
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {mode === "register"
              ? "Tạo tài khoản học viên"
              : "Đăng nhập LingoFlip"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {mode === "register"
              ? "Chọn đúng đối tượng học để mở chương trình riêng & kết nối cộng đồng."
              : "Học viên nhận ngay bài ôn nhanh đầu ngày • Quản trị viên vào cổng Admin."}
          </p>
        </div>

        {/* Route Switcher */}
        <div className="grid grid-cols-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-950 p-1 gap-1 text-center text-xs sm:text-sm font-bold">
          <Link
            href="/auth/login"
            className={`rounded-xl py-2 transition-colors ${
              mode === "login"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Đăng nhập
          </Link>
          <Link
            href="/auth/register"
            className={`rounded-xl py-2 transition-colors ${
              mode === "register"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Đăng ký
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-xs sm:text-sm font-medium text-rose-700 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-name"
                  className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  Họ và tên
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nguyễn Minh Anh"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-audience"
                  className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  Nhóm đối tượng học viên
                </label>
                <select
                  id="auth-audience"
                  value={audienceGroup}
                  onChange={(e) =>
                    setAudienceGroup(e.target.value as AudienceGroup)
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                >
                  {(
                    Object.entries(AUDIENCE_LABELS) as [AudienceGroup, string][]
                  ).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="auth-email"
              className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300"
            >
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@example.com"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="auth-password"
              className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300"
            >
              Mật khẩu
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-4 pr-11 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Hiện hoặc ẩn mật khẩu"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {mode === "register" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="auth-level"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Trình độ hiện tại
                  </label>
                  <select
                    id="auth-level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value as EnglishLevel)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white"
                  >
                    {(
                      Object.entries(LEVEL_LABELS) as [EnglishLevel, string][]
                    ).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="auth-goal"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Mục tiêu phút/ngày
                  </label>
                  <input
                    id="auth-goal"
                    type="number"
                    min={5}
                    max={60}
                    value={dailyGoal}
                    onChange={(e) =>
                      setDailyGoal(Math.max(5, Number(e.target.value) || 15))
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Màu đại diện
                </span>
                <div className="flex items-center gap-2">
                  {AVATAR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setAvatarColor(color)}
                      className={`flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br text-white cursor-pointer ${AVATAR_COLOR_CLASSES[color]} ${
                        avatarColor === color
                          ? "ring-2 ring-slate-900 dark:ring-white scale-110"
                          : "opacity-75"
                      }`}
                    >
                      {avatarColor === color && <Check className="h-4 w-4" />}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-2 rounded-xl bg-slate-50 dark:bg-slate-950 p-3 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={migrateGuestProgress}
                  onChange={(e) => setMigrateGuestProgress(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>
                  Đồng bộ tiến độ Guest Mode hiện tại vào tài khoản mới tạo
                </span>
              </label>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <BookOpenCheck className="h-4 w-4" />
            <span>
              {submitting
                ? "Đang xử lý..."
                : mode === "register"
                ? "Tạo tài khoản ngay"
                : "Đăng nhập"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Quick Demo Login for Testing Student / Admin */}
        {mode === "login" && (
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
              Trải nghiệm nhanh tài khoản mẫu
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickLogin("student")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
              >
                <User className="h-3.5 w-3.5 text-indigo-500" />
                Học viên mẫu
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickLogin("admin")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/40 py-2 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-100 cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" />
                Quản trị viên
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          <span>Hỗ trợ Guest Mode • Sẵn sàng nối Auth backend</span>
        </div>
      </div>
    </div>
  );
}
