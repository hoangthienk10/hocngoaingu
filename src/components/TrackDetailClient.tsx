"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  PlayCircle,
} from "lucide-react";
import { useStudyStore } from "@/hooks/use-study-store";
import {
  SKILL_LABELS,
  type LearningTrack,
  type Lesson,
} from "@/types/study";

interface TrackDetailClientProps {
  track: LearningTrack;
  lessons: Lesson[];
}

export function TrackDetailClient({ track, lessons }: TrackDetailClientProps) {
  const { state, isReady } = useStudyStore();
  const lessonMap = new Map(lessons.map((l) => [l.slug, l]));

  const uniqueLessons = Array.from(
    new Set(track.stages.flatMap((s) => s.lessonSlugs))
  )
    .map((slug) => lessonMap.get(slug))
    .filter((l): l is Lesson => Boolean(l));

  const completedCount = isReady
    ? uniqueLessons.filter((l) => state.lessons[l.slug]?.completed).length
    : 0;
  const percent =
    uniqueLessons.length > 0
      ? Math.round((completedCount / uniqueLessons.length) * 100)
      : 0;

  const nextLesson =
    uniqueLessons.find((l) => !state.lessons[l.slug]?.completed) ??
    uniqueLessons[0];

  let sequenceNumber = 0;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div>
        <Link
          href="/roadmap"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách lộ trình
        </Link>
      </div>

      {/* Track Overview Header */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 px-3 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                Mục tiêu CEFR {track.targetLevel}
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {track.stages.length} chặng • {uniqueLessons.length} bài học • ~
                {track.estimatedWeeks} tuần
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {track.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              {track.goal}
            </p>
          </div>

          {nextLesson && (
            <Link
              href={`/lessons/${nextLesson.slug}`}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors"
            >
              <PlayCircle className="h-4 w-4" />
              <span>{completedCount > 0 ? "Học tiếp" : "Bắt đầu bài 1"}</span>
            </Link>
          )}
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs sm:text-sm font-semibold">
            <span className="text-slate-600 dark:text-slate-300">
              Tiến độ lộ trình: {completedCount}/{uniqueLessons.length} bài hoàn
              thành
            </span>
            <span className="font-extrabold text-indigo-600 dark:text-indigo-400">
              {percent}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Stages & Sequential Lessons */}
      <div className="space-y-6">
        {track.stages.map((stage) => (
          <section key={stage.id} className="space-y-3">
            <div className="space-y-1 px-1">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                {stage.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {stage.description}
              </p>
            </div>

            <div className="space-y-3">
              {stage.lessonSlugs.map((slug) => {
                const lesson = lessonMap.get(slug);
                if (!lesson) return null;
                sequenceNumber += 1;

                const progress = isReady ? state.lessons[lesson.slug] : null;
                const isCompleted = progress?.completed ?? false;
                const isInProgress =
                  !isCompleted &&
                  (progress !== undefined && progress !== null);

                return (
                  <Link
                    key={`${stage.id}-${lesson.slug}`}
                    href={`/lessons/${lesson.slug}`}
                    className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-5 transition-all ${
                      isCompleted
                        ? "border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20"
                        : isInProgress
                        ? "border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 ring-2 ring-indigo-100 dark:ring-indigo-950"
                        : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700"
                    }`}
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold ${
                          isCompleted
                            ? "bg-emerald-600 text-white"
                            : isInProgress
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          sequenceNumber
                        )}
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                            {lesson.level}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                            <Clock className="h-3.5 w-3.5" />
                            {lesson.durationMinutes} phút
                          </span>
                          {isCompleted && (
                            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                              • Đã hoàn thành
                            </span>
                          )}
                          {isInProgress && (
                            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                              • Đang học dở
                            </span>
                          )}
                        </div>

                        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {lesson.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                          {lesson.objective}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {lesson.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-lg bg-slate-100/90 dark:bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                            >
                              {SKILL_LABELS[skill]}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 px-4 py-2.5 text-xs sm:text-sm font-bold text-white group-hover:bg-indigo-600 transition-colors">
                      <BookOpen className="h-4 w-4" />
                      <span>
                        {isCompleted
                          ? "Ôn lại bài"
                          : isInProgress
                          ? "Học tiếp"
                          : "Vào học"}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
