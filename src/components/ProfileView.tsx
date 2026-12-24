"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  LogIn,
  LogOut,
  Repeat,
  UserPlus,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useStudyStore } from "@/hooks/use-study-store";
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ProfileView() {
  const { user, isAuthReady, logout, updateProfile } = useAuth();
  const { state, isReady, metrics } = useStudyStore();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editLevel, setEditLevel] = useState<EnglishLevel>("intermediate");
  const [editDailyGoal, setEditDailyGoal] = useState<number>(10);
  const [editColor, setEditColor] = useState<AvatarColor>("indigo");
  const [savedNotice, setSavedNotice] = useState(false);

  if (!isAuthReady) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-slate-500">
        Đang tải trang cá nhân...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-5 shadow-sm">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Bạn đang ở chế độ Guest Mode
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Đăng nhập hoặc tạo tài khoản học viên để có hồ sơ cá nhân riêng và
            lưu tách biệt tiến độ học tập.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              <UserPlus className="h-4 w-4" />
              Đăng ký
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <LogIn className="h-4 w-4" />
              Đăng nhập
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const startEdit = () => {
    setEditName(user.name);
    setEditBio(user.bio);
    setEditLevel(user.level);
    setEditDailyGoal(user.dailyGoal);
    setEditColor(user.avatarColor);
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateProfile({
      name: editName,
      bio: editBio,
      level: editLevel,
      dailyGoal: editDailyGoal,
      avatarColor: editColor,
    });
    if (res.ok) {
      setIsEditing(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl font-extrabold text-white ${AVATAR_COLOR_CLASSES[user.avatarColor]}`}
            >
              {getInitials(user.name)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {user.name}
                </h1>
                <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  {LEVEL_LABELS[user.level]}
                </span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {user.email}
              </p>
              {user.bio && (
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                  {user.bio}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Edit3 className="h-4 w-4" />
              Chỉnh sửa
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>
        </div>

        {savedNotice && (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Đã lưu thay đổi hồ sơ.
          </div>
        )}

        {isEditing && (
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Chỉnh sửa hồ sơ cá nhân
              </h2>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                minLength={2}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Họ và tên"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
              />
              <select
                value={editLevel}
                onChange={(e) => setEditLevel(e.target.value as EnglishLevel)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder="Mục tiêu học tập ngắn gọn"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
              />
              <input
                type="number"
                min={5}
                max={60}
                value={editDailyGoal}
                onChange={(e) =>
                  setEditDailyGoal(Math.max(5, Number(e.target.value) || 10))
                }
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setEditColor(color)}
                    className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br text-white cursor-pointer ${AVATAR_COLOR_CLASSES[color]} ${
                      editColor === color ? "ring-2 ring-slate-900 dark:ring-white" : "opacity-75"
                    }`}
                  >
                    {editColor === color && <Check className="h-3.5 w-3.5" />}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Lưu thay đổi
              </button>
            </div>
          </form>
        )}

        {/* Quick Links */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Link
            href="/dashboard"
            className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-indigo-300 transition-colors"
          >
            <div>
              <p className="text-xs font-semibold text-slate-500">Dashboard</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {isReady ? `${metrics.streakDays} ngày streak` : "Xem tiến độ"}
              </p>
            </div>
            <BarChart3 className="h-5 w-5 text-indigo-500" />
          </Link>

          <Link
            href="/roadmap"
            className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-indigo-300 transition-colors"
          >
            <div>
              <p className="text-xs font-semibold text-slate-500">Lộ trình</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {isReady && state.placementResult
                  ? `CEFR ${state.placementResult.estimatedCefr}`
                  : "Xem lộ trình"}
              </p>
            </div>
            <Compass className="h-5 w-5 text-emerald-500" />
          </Link>

          <Link
            href="/review"
            className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-indigo-300 transition-colors"
          >
            <div>
              <p className="text-xs font-semibold text-slate-500">Sổ tay SRS</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {isReady ? `${state.notebook.length} từ đã lưu` : "Ôn tập ngay"}
              </p>
            </div>
            <div className="flex items-center gap-1 text-violet-500">
              <Repeat className="h-5 w-5" />
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
