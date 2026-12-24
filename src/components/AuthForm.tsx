"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  Target,
  User,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  AVATAR_COLOR_CLASSES,
  LEVEL_LABELS,
  type AvatarColor,
  type EnglishLevel,
} from "@/types/user";

const AVATAR_COLORS: AvatarColor[] = [
  "indigo",
  "violet",
  "emerald",
  "amber",
  "rose",
  "sky",
];

const DAILY_GOAL_OPTIONS = [3, 5, 10, 15];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthReady, register, login, logout } = useAuth();

  const initialTab = searchParams.get("tab") === "login" ? "login" : "register";
  const nextPath = searchParams.get("next") || "/profile";

  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [level, setLevel] = useState<EnglishLevel>("beginner");
  const [dailyGoal, setDailyGoal] = useState<number>(5);
  const [avatarColor, setAvatarColor] = useState<AvatarColor>("indigo");
  const [migrateGuestProgress, setMigrateGuestProgress] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (paramTab === "login" || paramTab === "register") {
      setTab(paramTab);
      setError(null);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result =
        tab === "register"
          ? await register({
              name,
              email,
              password,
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

      const safeNext = nextPath.startsWith("/") ? nextPath : "/profile";
      router.push(safeNext);
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthReady && user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-sm space-y-6">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br text-xl font-extrabold text-white shadow-sm ${AVATAR_COLOR_CLASSES[user.avatarColor]}`}
          >
            {getInitials(user.name)}
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Đang đăng nhập
            </p>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {user.name}
            </h1>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/profile"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              <User className="h-4 w-4" />
              Vào trang cá nhân
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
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
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Benefits Column */}
        <div className="lg:col-span-5 space-y-6 lg:pt-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Tài khoản học viên cá nhân hóa</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
              Không gian học tiếng Anh{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                của riêng bạn
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Tạo tài khoản miễn phí để theo dõi tiến độ riêng biệt, đặt mục
              tiêu mỗi ngày và thiết kế lộ trình học tập phù hợp với mục tiêu
              của chính bạn.
            </p>
          </div>

          <div className="space-y-3.5 pt-2">
            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <User className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Trang cá nhân &amp; tiến độ tách biệt
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Mỗi học viên có hồ sơ riêng, lưu riêng số từ đã thuộc, chuỗi
                  ngày học và điểm Quiz cao nhất.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Target className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Lộ trình học tập tự thiết kế
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Chọn chủ đề theo thứ tự ưu tiên, đặt mục tiêu điểm Quiz và tự
                  động đồng bộ tiến độ từng chặng.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Nhanh gọn, lưu cục bộ an toàn
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Mật khẩu được băm bằng SHA-256 trước khi lưu trên trình duyệt,
                  sẵn sàng học ngay không cần chờ xác nhận email.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            {/* Switch Tabs */}
            <div className="grid grid-cols-2 rounded-2xl border border-slate-200 bg-slate-100/80 p-1.5 gap-1">
              <button
                type="button"
                onClick={() => {
                  setTab("register");
                  setError(null);
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all cursor-pointer ${
                  tab === "register"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <UserPlus className="h-4 w-4" />
                Tạo tài khoản
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("login");
                  setError(null);
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all cursor-pointer ${
                  tab === "login"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LogIn className="h-4 w-4" />
                Đăng nhập
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === "register" && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-name"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Họ và tên
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ví dụ: Nguyễn Minh Anh"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-semibold text-slate-700"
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
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-semibold text-slate-700"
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
                    placeholder={
                      tab === "register"
                        ? "Tối thiểu 6 ký tự"
                        : "Nhập mật khẩu của bạn"
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-4 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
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

              {tab === "register" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="auth-level"
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Trình độ hiện tại
                      </label>
                      <select
                        id="auth-level"
                        value={level}
                        onChange={(e) =>
                          setLevel(e.target.value as EnglishLevel)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100"
                      >
                        {(
                          Object.entries(LEVEL_LABELS) as [
                            EnglishLevel,
                            string,
                          ][]
                        ).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-sm font-semibold text-slate-700">
                        Mục tiêu mỗi ngày
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {DAILY_GOAL_OPTIONS.map((goal) => (
                          <button
                            key={goal}
                            type="button"
                            onClick={() => setDailyGoal(goal)}
                            className={`rounded-xl py-2.5 text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                              dailyGoal === goal
                                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {goal} từ
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Avatar color picker */}
                  <div className="space-y-2 pt-1">
                    <span className="block text-sm font-semibold text-slate-700">
                      Màu ảnh đại diện
                    </span>
                    <div className="flex items-center gap-2.5">
                      {AVATAR_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setAvatarColor(color)}
                          aria-label={`Chọn màu ${color}`}
                          className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br text-white transition-transform cursor-pointer ${AVATAR_COLOR_CLASSES[color]} ${
                            avatarColor === color
                              ? "ring-4 ring-slate-200 scale-110"
                              : "opacity-75 hover:opacity-100"
                          }`}
                        >
                          {avatarColor === color && (
                            <Check className="h-4 w-4" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={migrateGuestProgress}
                      onChange={(e) =>
                        setMigrateGuestProgress(e.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>
                      Chuyển tiến độ học thử (nếu có) vào tài khoản mới tạo của
                      tôi
                    </span>
                  </label>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm sm:text-base font-bold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-60 transition-all cursor-pointer mt-2"
              >
                <BookOpenCheck className="h-4 w-4" />
                <span>
                  {submitting
                    ? "Đang xử lý..."
                    : tab === "register"
                    ? "Tạo tài khoản & bắt đầu học"
                    : "Đăng nhập vào tài khoản"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
