"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Brain,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  Flame,
  Layers,
  LogIn,
  LogOut,
  Plus,
  Sparkles,
  Target,
  Trophy,
  UserPlus,
  X,
} from "lucide-react";
import { TopicIcon } from "@/components/TopicIcon";
import { useAuth } from "@/context/AuthContext";
import { useLearningProgress } from "@/hooks/use-learning-progress";
import { evaluateRoadmap, useRoadmaps } from "@/hooks/use-roadmaps";
import { getTopicTheme } from "@/lib/topic-theme";
import {
  AVATAR_COLOR_CLASSES,
  LEVEL_LABELS,
  type AvatarColor,
  type EnglishLevel,
} from "@/types/user";
import type { VocabTopic } from "@/types/vocab";

interface ProfileViewProps {
  topics: VocabTopic[];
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

function formatDateVi(iso: string): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function ProfileView({ topics }: ProfileViewProps) {
  const { user, isAuthReady, logout, updateProfile } = useAuth();
  const { isHydrated, getTopicStats, getOverallStats } = useLearningProgress();
  const { roadmaps, activeRoadmap, setActiveRoadmap } = useRoadmaps();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editLevel, setEditLevel] = useState<EnglishLevel>("beginner");
  const [editDailyGoal, setEditDailyGoal] = useState<number>(5);
  const [editColor, setEditColor] = useState<AvatarColor>("indigo");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  if (!isAuthReady) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-16 text-center text-slate-500">
        Đang tải trang cá nhân...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-14">
        <div className="rounded-3xl border border-slate-200/90 bg-white p-8 sm:p-10 text-center shadow-sm space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
            <Sparkles className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Đăng nhập để mở Trang cá nhân của bạn
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-md mx-auto leading-relaxed">
              Tạo tài khoản học viên để lưu tiến độ riêng biệt, đặt mục tiêu học
              mỗi ngày và xây dựng lộ trình học tiếng Anh cá nhân hóa.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/auth?tab=register&next=/profile"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              Tạo tài khoản miễn phí
            </Link>
            <Link
              href="/auth?tab=login&next=/profile"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <LogIn className="h-4 w-4" />
              Đăng nhập
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const overall = getOverallStats(topics);
  const dailyGoalPercent = Math.min(
    100,
    Math.round((overall.todayActivityCount / Math.max(1, user.dailyGoal)) * 100)
  );
  const evaluatedActive = activeRoadmap
    ? evaluateRoadmap(activeRoadmap, topics, getTopicStats)
    : null;

  const startEditing = () => {
    setEditName(user.name);
    setEditBio(user.bio);
    setEditLevel(user.level);
    setEditDailyGoal(user.dailyGoal);
    setEditColor(user.avatarColor);
    setSaveMessage(null);
    setIsEditing(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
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
      setSaveMessage("Đã cập nhật hồ sơ cá nhân.");
      setTimeout(() => setSaveMessage(null), 3000);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Profile Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-indigo-100/70 blur-3xl"
        />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div
              className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br text-2xl font-extrabold text-white shadow-md ${AVATAR_COLOR_CLASSES[user.avatarColor]}`}
            >
              {getInitials(user.name)}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  {user.name}
                </h1>
                <span className="inline-flex items-center rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {LEVEL_LABELS[user.level]}
                </span>
              </div>
              <p className="text-sm text-slate-500">{user.email}</p>
              {user.bio && (
                <p className="text-sm text-slate-700 max-w-xl pt-0.5">
                  {user.bio}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Target className="h-3.5 w-3.5 text-indigo-500" />
                  Mục tiêu: {user.dailyGoal} hoạt động/ngày
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Tham gia: {formatDateVi(user.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Edit3 className="h-4 w-4" />
              Chỉnh sửa hồ sơ
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100/80 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>
        </div>

        {saveMessage && (
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            {saveMessage}
          </div>
        )}

        {/* Inline Edit Form */}
        {isEditing && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                Cập nhật thông tin cá nhân
              </h2>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">
                  Họ và tên
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">
                  Trình độ hiện tại
                </label>
                <select
                  value={editLevel}
                  onChange={(e) => setEditLevel(e.target.value as EnglishLevel)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">
                  Giới thiệu / mục tiêu ngắn
                </label>
                <input
                  type="text"
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Ví dụ: Luyện tiếng Anh để phỏng vấn trong 2 tháng"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">
                  Mục tiêu học mỗi ngày (số từ)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={editDailyGoal}
                  onChange={(e) =>
                    setEditDailyGoal(Number(e.target.value) || 5)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 mr-1">
                  Màu đại diện:
                </span>
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setEditColor(color)}
                    className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br text-white cursor-pointer ${AVATAR_COLOR_CLASSES[color]} ${
                      editColor === color ? "ring-2 ring-slate-900" : "opacity-75"
                    }`}
                  >
                    {editColor === color && <Check className="h-3.5 w-3.5" />}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      {/* Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Mục tiêu hôm nay</span>
            <Target className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            {isHydrated ? overall.todayActivityCount : 0}
            <span className="text-sm font-medium text-slate-400">
              {" "}
              / {user.dailyGoal}
            </span>
          </p>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{ width: `${isHydrated ? dailyGoalPercent : 0}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Chuỗi ngày học</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            {isHydrated ? overall.streakDays : 0}{" "}
            <span className="text-sm font-medium text-slate-500">ngày</span>
          </p>
          <p className="text-xs text-slate-500">
            Duy trì đều đặn mỗi ngày nhé
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Từ vựng đã thuộc</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            {isHydrated ? overall.totalLearned : 0}
            <span className="text-sm font-medium text-slate-400">
              {" "}
              / {overall.totalWords}
            </span>
          </p>
          <p className="text-xs font-semibold text-emerald-600">
            Hoàn thành {isHydrated ? overall.overallPercentage : 0}% kho từ
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Điểm Quiz TB cao nhất</span>
            <Trophy className="h-4 w-4 text-violet-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            {isHydrated && overall.topicsWithQuiz > 0
              ? `${overall.averageBestScore}%`
              : "—"}
          </p>
          <p className="text-xs text-slate-500">
            Tổng {isHydrated ? overall.completedQuizzes : 0} lượt làm Quiz
          </p>
        </div>
      </section>

      {/* Main Content Split: Personal Roadmaps + Per-topic Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Personal Roadmaps Column */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Lộ trình học tập của tôi
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Tự thiết kế chặng học và đồng bộ tiến độ tự động
              </p>
            </div>
            <Link
              href="/roadmap"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>{roadmaps.length > 0 ? "Quản lý lộ trình" : "Tạo lộ trình"}</span>
            </Link>
          </div>

          {!evaluatedActive ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Compass className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  Bạn chưa tạo lộ trình học tập riêng
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Chọn chủ đề ưu tiên, đặt thời gian và mục tiêu điểm Quiz để
                  LingoFlip theo dõi từng chặng học cho bạn.
                </p>
              </div>
              <Link
                href="/roadmap"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                <Compass className="h-4 w-4" />
                Tạo lộ trình học tập ngay
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Active Roadmap Card */}
              <div className="rounded-3xl border border-indigo-200/90 bg-white p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                      <Compass className="h-3 w-3" />
                      Lộ trình đang theo học
                    </span>
                    <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                      {evaluatedActive.roadmap.title}
                    </h3>
                    {evaluatedActive.roadmap.goal && (
                      <p className="text-xs sm:text-sm text-slate-600">
                        {evaluatedActive.roadmap.goal}
                      </p>
                    )}
                  </div>
                  <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                    {evaluatedActive.roadmap.durationDays} ngày •{" "}
                    {evaluatedActive.roadmap.dailyWordTarget} từ/ngày
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-600">
                      Đã hoàn thành {evaluatedActive.completedCount}/
                      {evaluatedActive.totalSteps} chặng
                    </span>
                    <span className="text-indigo-600 font-bold">
                      {evaluatedActive.overallPercent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                      style={{ width: `${evaluatedActive.overallPercent}%` }}
                    />
                  </div>
                </div>

                {/* Next Step Box */}
                {evaluatedActive.nextStep ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                        Bước tiếp theo
                      </p>
                      <p className="text-sm font-bold text-slate-900">
                        {evaluatedActive.nextStep.step.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {evaluatedActive.nextStep.statusLabel}
                      </p>
                    </div>
                    <Link
                      href={evaluatedActive.nextStep.actionHref ?? "/roadmap"}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                    >
                      <span>Học ngay</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm font-semibold text-emerald-800 flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-emerald-600 shrink-0" />
                    <span>
                      Chúc mừng! Bạn đã hoàn thành toàn bộ lộ trình này.
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <Link
                    href="/roadmap"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Xem chi tiết tất cả các chặng
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* Other Saved Roadmaps */}
              {roadmaps.length > 1 && (
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Các lộ trình khác ({roadmaps.length - 1})
                  </p>
                  {roadmaps
                    .filter((rm) => rm.id !== evaluatedActive.roadmap.id)
                    .map((rm) => {
                      const ev = evaluateRoadmap(rm, topics, getTopicStats);
                      return (
                        <div
                          key={rm.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {rm.title}
                            </p>
                            <p className="text-xs text-slate-500">
                              {ev.completedCount}/{ev.totalSteps} chặng (
                              {ev.overallPercent}%)
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveRoadmap(rm.id)}
                            className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 cursor-pointer"
                          >
                            Đặt làm chính
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Per-Topic Progress Column */}
        <section className="lg:col-span-5 space-y-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Tiến độ theo chủ đề
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Dữ liệu học tập riêng của tài khoản {user.name}
            </p>
          </div>

          <div className="space-y-3">
            {topics.map((topic) => {
              const theme = getTopicTheme(topic.color);
              const stats = getTopicStats(topic);
              const learned = isHydrated ? stats.learnedCount : 0;
              const percent = isHydrated ? stats.learnedPercentage : 0;

              return (
                <div
                  key={topic.id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${theme.iconBg} ${theme.iconText}`}
                      >
                        <TopicIcon name={topic.icon} className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {topic.title}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-2">
                          <span>
                            {learned}/{stats.totalWords} từ
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Award className="h-3 w-3 text-amber-500" />
                            Quiz:{" "}
                            {isHydrated && stats.quizAttempts > 0
                              ? `${stats.bestPercentage}%`
                              : "—"}
                          </span>
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-slate-700">
                      {percent}%
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${theme.progressBar}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    <Link
                      href={`/topics/${topic.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/80 transition-colors"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      Flashcard
                    </Link>
                    <Link
                      href={`/topics/${topic.id}?mode=quiz`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <Brain className="h-3.5 w-3.5" />
                      Mini Quiz
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
