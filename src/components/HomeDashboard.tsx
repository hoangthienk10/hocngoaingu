"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Layers,
  RotateCcw,
  Sparkles,
  Trophy,
  User,
  UserPlus,
  Volume2,
} from "lucide-react";
import { TopicIcon } from "@/components/TopicIcon";
import { useAuth } from "@/context/AuthContext";
import { useLearningProgress } from "@/hooks/use-learning-progress";
import { evaluateRoadmap, useRoadmaps } from "@/hooks/use-roadmaps";
import { getTopicTheme } from "@/lib/topic-theme";
import type { VocabTopic } from "@/types/vocab";

interface HomeDashboardProps {
  topics: VocabTopic[];
}

export function HomeDashboard({ topics }: HomeDashboardProps) {
  const { user, isAuthReady } = useAuth();
  const { isHydrated, getTopicStats, getOverallStats, resetAllProgress } =
    useLearningProgress();
  const { activeRoadmap } = useRoadmaps();
  const [confirmReset, setConfirmReset] = useState(false);

  const overall = getOverallStats(topics);
  const evaluatedRoadmap =
    user && activeRoadmap
      ? evaluateRoadmap(activeRoadmap, topics, getTopicStats)
      : null;

  const handleConfirmReset = () => {
    resetAllProgress();
    setConfirmReset(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8 sm:space-y-10">
      {/* Hero & Progress Overview */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-indigo-100/70 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-100/60 blur-3xl"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3.5 py-1 text-xs sm:text-sm font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {isAuthReady && user
                  ? `Chào mừng trở lại, ${user.name}!`
                  : "Học qua Flashcard 3D • Phát âm chuẩn • Mini Quiz"}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight text-slate-900 leading-[1.15]">
              Ghi nhớ từ vựng tiếng Anh{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                nhanh &amp; tự nhiên hơn
              </span>
            </h1>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Chọn một chủ đề bên dưới để luyện lật thẻ Flashcard kèm phiên âm
              IPA, nghe phát âm trực tiếp trên trình duyệt và củng cố trí nhớ
              ngay với Mini Quiz 4 đáp án.
            </p>

            {/* Quick Personal Actions */}
            {isAuthReady && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {user ? (
                  <>
                    <Link
                      href="/roadmap"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
                    >
                      <Compass className="h-4 w-4" />
                      <span>
                        {evaluatedRoadmap
                          ? "Xem lộ trình của tôi"
                          : "Tạo lộ trình học riêng"}
                      </span>
                    </Link>
                    <Link
                      href="/profile"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <User className="h-4 w-4 text-slate-500" />
                      <span>Trang cá nhân</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/auth?tab=register"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>Tạo tài khoản &amp; lộ trình riêng</span>
                    </Link>
                    <Link
                      href="/roadmap"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <Compass className="h-4 w-4 text-slate-500" />
                      <span>Khám phá mẫu lộ trình</span>
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Stats Dashboard Card */}
          <div className="w-full lg:w-[370px] shrink-0 rounded-2xl border border-slate-200/90 bg-slate-50/85 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isAuthReady && user
                  ? `Tiến độ • ${user.name}`
                  : "Tiến độ của bạn"}
              </span>
              {isHydrated &&
                (overall.totalLearned > 0 || overall.completedQuizzes > 0) && (
                  <>
                    {!confirmReset ? (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Đặt lại
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleConfirmReset}
                          className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                        >
                          Xác nhận xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="text-xs font-medium text-slate-500 hover:text-slate-700 cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    )}
                  </>
                )}
            </div>

            <div>
              <div className="flex items-end justify-between mb-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold text-slate-900">
                    {isHydrated ? overall.totalLearned : 0}
                  </span>
                  <span className="text-sm font-medium text-slate-500">
                    / {overall.totalWords} từ đã thuộc
                  </span>
                </div>
                <span className="text-sm font-bold text-indigo-600">
                  {isHydrated ? overall.overallPercentage : 0}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/90">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                  style={{
                    width: `${isHydrated ? overall.overallPercentage : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" />
                  <span>Điểm TB cao nhất</span>
                </div>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {isHydrated && overall.topicsWithQuiz > 0
                    ? `${overall.averageBestScore}%`
                    : "—"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Brain className="h-3.5 w-3.5 text-violet-500" />
                  <span>Lượt làm Quiz</span>
                </div>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {isHydrated ? overall.completedQuizzes : 0}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Personal Roadmap Spotlight (when logged in and has a roadmap) */}
      {isAuthReady && evaluatedRoadmap && (
        <section className="rounded-3xl border border-indigo-200/90 bg-gradient-to-r from-indigo-50/70 via-white to-violet-50/60 p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  <Compass className="h-3 w-3" />
                  Lộ trình đang học
                </span>
                <span className="text-xs font-bold text-indigo-700">
                  {evaluatedRoadmap.completedCount}/{evaluatedRoadmap.totalSteps}{" "}
                  chặng ({evaluatedRoadmap.overallPercent}%)
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 truncate">
                {evaluatedRoadmap.roadmap.title}
              </h2>
              {evaluatedRoadmap.nextStep ? (
                <p className="text-xs sm:text-sm text-slate-600">
                  <span className="font-semibold text-slate-800">
                    Bước tiếp theo:
                  </span>{" "}
                  {evaluatedRoadmap.nextStep.step.title} (
                  {evaluatedRoadmap.nextStep.statusLabel})
                </p>
              ) : (
                <p className="text-xs sm:text-sm font-semibold text-emerald-700">
                  Bạn đã hoàn thành toàn bộ lộ trình này!
                </p>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {evaluatedRoadmap.nextStep?.actionHref && (
                <Link
                  href={evaluatedRoadmap.nextStep.actionHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                >
                  <span>Học chặng tiếp theo</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                href="/roadmap"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Chi tiết
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Topic Cards Grid */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Chủ đề từ vựng
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Chọn chủ đề bạn muốn luyện tập hôm nay ({topics.length} chủ đề •{" "}
              {overall.totalWords} từ vựng)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {topics.map((topic) => {
            const theme = getTopicTheme(topic.color);
            const stats = getTopicStats(topic);
            const learnedCount = isHydrated ? stats.learnedCount : 0;
            const learnedPercentage = isHydrated ? stats.learnedPercentage : 0;
            const hasQuiz = isHydrated && stats.quizAttempts > 0;

            return (
              <article
                key={topic.id}
                className={`group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${theme.borderAccent}`}
              >
                {/* Top color bar */}
                <div
                  className={`h-1.5 w-full bg-gradient-to-r ${theme.gradient}`}
                />

                <div className="flex flex-1 flex-col p-6">
                  {/* Icon + Badges */}
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl ${theme.iconBg} ${theme.iconText}`}
                    >
                      <TopicIcon name={topic.icon} className="h-6 w-6" />
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${theme.badge}`}
                      >
                        {topic.words.length} từ
                      </span>
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        {topic.level}
                      </span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="mt-4 space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {topic.englishTitle}
                    </p>
                    <h3 className="text-xl font-bold text-slate-900">
                      {topic.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {topic.description}
                    </p>
                  </div>

                  {/* Progress & Best Quiz Score */}
                  <div className="mt-6 space-y-3 pt-4 border-t border-slate-100">
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          Đã thuộc {learnedCount}/{stats.totalWords} từ
                        </span>
                        <span className="text-slate-800">
                          {learnedPercentage}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${theme.progressBar}`}
                          style={{ width: `${learnedPercentage}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-slate-600">
                        <Award className="h-3.5 w-3.5 text-amber-500" />
                        Điểm Mini Quiz cao nhất
                      </span>
                      {hasQuiz ? (
                        <span className="font-bold text-slate-900">
                          {stats.bestScore}/{stats.bestTotal}{" "}
                          <span className="text-emerald-600">
                            ({stats.bestPercentage}%)
                          </span>
                        </span>
                      ) : (
                        <span className="font-medium text-slate-400">
                          Chưa làm
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-5 grid grid-cols-2 gap-2.5 pt-1">
                    <Link
                      href={`/topics/${topic.id}`}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition-all ${theme.primaryButton}`}
                    >
                      <Layers className="h-4 w-4" />
                      <span>Flashcard</span>
                    </Link>
                    <Link
                      href={`/topics/${topic.id}?mode=quiz`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:border-slate-300"
                    >
                      <Brain className="h-4 w-4 text-slate-500" />
                      <span>Mini Quiz</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* How it works / Quick Features Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Volume2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Phát âm chuẩn tự nhiên
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Nghe phát âm từng từ và câu ví dụ bằng Web Speech API, hỗ trợ cả
              tốc độ thường và tốc độ chậm.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Lộ trình học cá nhân hóa
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Tạo tài khoản riêng, tự chọn thứ tự chủ đề, đặt mục tiêu điểm Quiz
              và theo dõi từng chặng học tự động.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Dễ mở rộng dữ liệu JSON
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Toàn bộ chủ đề và từ vựng nằm trong{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] font-semibold text-slate-700">
                src/data/vocabulary.json
              </code>{" "}
              để bạn dễ thêm hoặc chỉnh sửa.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
