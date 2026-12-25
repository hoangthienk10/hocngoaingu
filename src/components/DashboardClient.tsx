"use client";

import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  Bookmark,
  BookOpen,
  Clock,
  Flame,
  PlayCircle,
  Repeat,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { DailyQuickCheckCard } from "@/components/DailyQuickCheckCard";
import { useAuth } from "@/context/AuthContext";
import { useStudyStore } from "@/hooks/use-study-store";
import { AUDIENCE_LABELS } from "@/types/user";
import {
  CEFR_SCORE_BANDS,
  SKILL_LABELS,
  type Lesson,
  type StudySkill,
} from "@/types/study";

interface DashboardClientProps {
  lessons: Lesson[];
}

export function DashboardClient({ lessons }: DashboardClientProps) {
  const { user } = useAuth();
  const { state, isReady, metrics } = useStudyStore();

  const audienceLessons = user
    ? lessons.filter((l) => l.audienceGroup === user.audienceGroup)
    : lessons;

  const activeLesson =
    (isReady && state.lastActiveLessonSlug
      ? lessons.find((l) => l.slug === state.lastActiveLessonSlug)
      : null) ??
    audienceLessons[0] ??
    lessons[0];

  const activeLessonRecord =
    isReady && activeLesson ? state.lessons[activeLesson.slug] : null;
  const maxDayMinutes = Math.max(
    10,
    ...metrics.last7Days.map((d) => d.minutes)
  );

  const cefr = metrics.cefrProgress;
  const cefrBarPercent = Math.min(100, Math.round((cefr.currentScore / 1000) * 100));

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <BarChart3 className="h-4 w-4" />
            <span>
              {user
                ? `${user.name} • ${AUDIENCE_LABELS[user.audienceGroup]}`
                : "Bảng tiến độ (Guest Mode)"}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Tiến độ &amp; Cấp bậc khung năng lực CEFR
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/leaderboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2 text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100"
          >
            <Trophy className="h-4 w-4" />
            Bảng xếp hạng ({isReady ? metrics.xp : 0} XP)
          </Link>
          {!user && (
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-indigo-700"
            >
              Tạo tài khoản →
            </Link>
          )}
        </div>
      </div>

      {/* DAILY QUICK REVIEW CHECK */}
      <DailyQuickCheckCard lessons={lessons} />

      {/* CEFR PROGRESSION TRACKER (Baseline vs Current Level) */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-4 w-4" />
              <span>Đối chiếu khung năng lực Châu Âu (CEFR)</span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Cấp bậc hiện tại: {isReady ? cefr.currentCefr : "A1"} (
              {isReady ? cefr.currentScore : 120}/1000 điểm năng lực)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {state.placementResult ? (
                <>
                  Đầu vào: <strong>{cefr.baselineCefr}</strong> ({cefr.baselineScore}
                  đ) → Hiện tại: <strong>{cefr.currentCefr}</strong> (
                  {cefr.currentScore}đ) •{" "}
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    +{cefr.scoreGain} điểm tiến bộ
                    {cefr.hasImprovedLevel ? " (Đã tăng bậc CEFR!)" : ""}
                  </span>
                </>
              ) : (
                "Làm bài Test đầu vào 3 phút để xác định mốc CEFR ban đầu và theo dõi mức tiến bộ chính xác."
              )}
            </p>
          </div>

          {!state.placementResult && (
            <Link
              href="/placement-test"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-indigo-700"
            >
              <Target className="h-4 w-4" />
              Làm test đầu vào ngay
            </Link>
          )}
        </div>

        {/* 5 CEFR Bands Bar */}
        <div className="space-y-2">
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-indigo-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${isReady ? cefrBarPercent : 12}%` }}
            />
          </div>
          <div className="grid grid-cols-5 gap-1.5 text-center">
            {CEFR_SCORE_BANDS.map((band) => {
              const active = isReady && cefr.currentCefr === band.level;
              return (
                <div
                  key={band.level}
                  className={`rounded-xl py-1.5 text-xs font-extrabold ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {band.level}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Top 4 KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Streak ngày học</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {isReady ? metrics.streakDays : 0}{" "}
            <span className="text-sm font-semibold text-slate-500">ngày</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Duy trì bằng bài ôn nhanh đầu ngày
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Số phút luyện tuần</span>
            <Clock className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {isReady ? metrics.weeklyMinutes : 0}{" "}
            <span className="text-sm font-semibold text-slate-500">phút</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tổng trong 7 ngày gần nhất
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Bài đã vượt qua</span>
            <BookOpen className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {isReady ? metrics.completedLessonCount : 0}
            <span className="text-sm font-semibold text-slate-400">
              {" "}
              / {lessons.length}
            </span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tổng điểm tích lũy: <strong>{isReady ? metrics.xp : 0} XP</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Sổ tay &amp; Ôn tập</span>
            <Bookmark className="h-4 w-4 text-violet-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {isReady ? state.notebook.length : 0}{" "}
            <span className="text-sm font-semibold text-slate-500">từ</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isReady ? metrics.unresolvedWrongCount : 0} câu sai chờ làm lại
          </p>
        </div>
      </section>

      {/* CARD "ĐANG HỌC DỞ" */}
      {activeLesson && (
        <section className="rounded-3xl border border-indigo-300 dark:border-indigo-700 bg-gradient-to-r from-indigo-50/80 via-white to-violet-50/60 dark:from-indigo-950/60 dark:via-slate-900 dark:to-violet-950/40 p-6 sm:p-7 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-0.5 text-xs font-bold text-white">
                  <PlayCircle className="h-3.5 w-3.5" />
                  {activeLessonRecord && !activeLessonRecord.passedTest
                    ? "Đang học dở"
                    : state.lastActiveLessonSlug
                    ? "Bài tiếp theo của bạn"
                    : "Bắt đầu bài học đầu tiên"}
                </span>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {activeLesson.level} •{" "}
                  {AUDIENCE_LABELS[activeLesson.audienceGroup]} •{" "}
                  {activeLesson.durationMinutes} phút
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                {activeLesson.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
                {activeLesson.objective}
              </p>
            </div>

            <Link
              href={`/lessons/${activeLesson.slug}`}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors"
            >
              <span>Mở đúng bài này</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* 7-Day Weekly Minutes Chart + Skill Accuracy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Phút luyện 7 ngày qua
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ghi nhận tự động từ bài học, test đầu vào và ôn nhanh hàng ngày
              </p>
            </div>
            <span className="rounded-xl bg-indigo-50 dark:bg-indigo-950 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              {isReady ? metrics.weeklyMinutes : 0} phút
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4">
            {metrics.last7Days.map((day) => {
              const heightPct =
                day.minutes > 0
                  ? Math.max(
                      14,
                      Math.round((day.minutes / maxDayMinutes) * 100)
                    )
                  : 6;
              return (
                <div
                  key={day.key}
                  className="flex flex-col items-center justify-end gap-2 h-full"
                >
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {day.minutes > 0 ? `${day.minutes}p` : ""}
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-xl transition-all duration-500 ${
                        day.minutes > 0
                          ? "bg-indigo-600 dark:bg-indigo-500"
                          : "bg-slate-100 dark:bg-slate-800"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-6 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Tỷ lệ đúng theo từng kỹ năng
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Giúp nhận diện kỹ năng tiến bộ và kỹ năng cần luyện thêm
              </p>
            </div>
            <Award className="h-5 w-5 text-amber-500" />
          </div>

          <div className="space-y-4">
            {(
              ["listening", "reading", "vocabulary", "grammar"] as StudySkill[]
            ).map((skill) => {
              const stat = isReady
                ? state.skillStats[skill]
                : { correct: 0, total: 0 };
              const pct =
                stat.total > 0
                  ? Math.round((stat.correct / stat.total) * 100)
                  : 0;
              return (
                <div key={skill} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm font-semibold">
                    <span className="text-slate-700 dark:text-slate-200">
                      {SKILL_LABELS[skill]}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {stat.total > 0 ? (
                        <>
                          <strong className="text-slate-900 dark:text-white">
                            {pct}%
                          </strong>{" "}
                          ({stat.correct}/{stat.total} câu)
                        </>
                      ) : (
                        "Chưa có dữ liệu"
                      )}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Link
              href="/review"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <Repeat className="h-3.5 w-3.5" />
              Mở trang Ôn tập SRS
            </Link>
            <Link
              href="/placement-test"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Target className="h-3.5 w-3.5" />
              Test trình độ CEFR
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
