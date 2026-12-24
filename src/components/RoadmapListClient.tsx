"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Sparkles,
  Target,
} from "lucide-react";
import { useStudyStore } from "@/hooks/use-study-store";
import type { LearningTrack, Lesson } from "@/types/study";

interface RoadmapListClientProps {
  tracks: LearningTrack[];
  lessons: Lesson[];
}

const TRACK_COLORS: Record<
  LearningTrack["color"],
  { bar: string; badge: string; button: string }
> = {
  indigo: {
    bar: "from-indigo-500 to-violet-600",
    badge:
      "bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    button: "bg-indigo-600 hover:bg-indigo-700 text-white",
  },
  emerald: {
    bar: "from-emerald-500 to-teal-600",
    badge:
      "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    button: "bg-emerald-600 hover:bg-emerald-700 text-white",
  },
  violet: {
    bar: "from-violet-500 to-purple-600",
    badge:
      "bg-violet-50 dark:bg-violet-950 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800",
    button: "bg-violet-600 hover:bg-violet-700 text-white",
  },
  amber: {
    bar: "from-amber-500 to-orange-500",
    badge:
      "bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    button: "bg-amber-600 hover:bg-amber-700 text-white",
  },
};

export function RoadmapListClient({ tracks, lessons }: RoadmapListClientProps) {
  const { state, isReady } = useStudyStore();
  const lessonMap = new Map(lessons.map((l) => [l.slug, l]));
  const placement = isReady ? state.placementResult : null;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Compass className="h-4 w-4" />
            <span>Lộ trình học theo mục tiêu</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Chọn chặng học đúng với mục tiêu của bạn
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Mỗi lộ trình sắp xếp các bài nghe-đọc theo thứ tự tăng dần độ khó,
            gắn liền với tình huống thực tế và mục tiêu CEFR rõ ràng.
          </p>
        </div>

        <Link
          href="/placement-test"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/60 px-4 py-2.5 text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950 transition-colors"
        >
          <Target className="h-4 w-4" />
          <span>
            {placement
              ? `CEFR của bạn: ${placement.estimatedCefr} (Làm lại test)`
              : "Chưa rõ trình độ? Làm test 3 phút"}
          </span>
        </Link>
      </div>

      {/* Track Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {tracks.map((track) => {
          const colors = TRACK_COLORS[track.color] ?? TRACK_COLORS.indigo;
          const uniqueSlugs = Array.from(
            new Set(track.stages.flatMap((s) => s.lessonSlugs))
          );
          const trackLessons = uniqueSlugs
            .map((slug) => lessonMap.get(slug))
            .filter((l): l is Lesson => Boolean(l));

          const completedCount = isReady
            ? trackLessons.filter((l) => state.lessons[l.slug]?.completed)
                .length
            : 0;
          const percent =
            trackLessons.length > 0
              ? Math.round((completedCount / trackLessons.length) * 100)
              : 0;
          const isRecommended =
            placement?.recommendedTrackSlug === track.slug;

          return (
            <article
              key={track.slug}
              className={`flex flex-col overflow-hidden rounded-3xl border bg-white dark:bg-slate-900 shadow-sm transition-all ${
                isRecommended
                  ? "border-indigo-400 dark:border-indigo-500 ring-2 ring-indigo-100 dark:ring-indigo-950"
                  : "border-slate-200/90 dark:border-slate-800"
              }`}
            >
              <div className={`h-1.5 w-full bg-gradient-to-r ${colors.bar}`} />

              <div className="flex flex-1 flex-col p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${colors.badge}`}
                    >
                      Mục tiêu {track.targetLevel}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <Calendar className="h-3 w-3" />~{track.estimatedWeeks}{" "}
                      tuần
                    </span>
                  </div>

                  {isRecommended && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <Sparkles className="h-3 w-3" />
                      Gợi ý cho bạn
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {track.subtitle}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                    {track.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {track.goal}
                  </p>
                </div>

                {/* Stages Summary */}
                <div className="space-y-2 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Cấu trúc lộ trình ({track.stages.length} chặng •{" "}
                    {trackLessons.length} bài học)
                  </p>
                  {track.stages.map((stage) => (
                    <div
                      key={stage.id}
                      className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                    >
                      <BookOpen className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                      <span className="font-medium">{stage.title}</span>
                    </div>
                  ))}
                </div>

                {/* Progress */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      Hoàn thành {completedCount}/{trackLessons.length} bài
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {percent}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <div className="pt-1 mt-auto">
                  <Link
                    href={`/roadmap/${track.slug}`}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold shadow-xs transition-colors ${colors.button}`}
                  >
                    <span>
                      {completedCount > 0
                        ? "Tiếp tục lộ trình này"
                        : "Xem chi tiết chặng & bài học"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
