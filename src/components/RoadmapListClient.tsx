"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  GraduationCap,
  Sparkles,
  Target,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useStudyStore } from "@/hooks/use-study-store";
import {
  AUDIENCE_LABELS,
  AUDIENCE_META,
  type AudienceGroup,
} from "@/types/user";
import type { LearningTrack, Lesson } from "@/types/study";

interface RoadmapListClientProps {
  tracks: LearningTrack[];
  lessons: Lesson[];
}

const AUDIENCE_LIST: AudienceGroup[] = [
  "primary",
  "middle",
  "high",
  "university",
  "working",
];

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
  sky: {
    bar: "from-sky-500 to-blue-600",
    badge:
      "bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
    button: "bg-sky-600 hover:bg-sky-700 text-white",
  },
  rose: {
    bar: "from-rose-500 to-pink-600",
    badge:
      "bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    button: "bg-rose-600 hover:bg-rose-700 text-white",
  },
};

export function RoadmapListClient({ tracks, lessons }: RoadmapListClientProps) {
  const { user } = useAuth();
  const { state, isReady } = useStudyStore();
  const [selectedAudience, setSelectedAudience] = useState<
    AudienceGroup | "all"
  >("all");

  const lessonMap = new Map(lessons.map((l) => [l.slug, l]));
  const placement = isReady ? state.placementResult : null;

  const filteredTracks =
    selectedAudience === "all"
      ? tracks
      : tracks.filter((t) => t.audienceGroup === selectedAudience);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Compass className="h-4 w-4" />
            <span>5 chương trình riêng theo đối tượng học viên</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Lộ trình từ cơ bản đến nâng cao (A1 → C1)
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Mỗi nhóm học viên từ Tiểu học, THCS, THPT, Đại học đến Người đi làm
            đều có giáo trình riêng kèm cơ chế kiểm tra vượt bài để mở khóa từng
            chặng.
          </p>
        </div>

        <Link
          href="/placement-test"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/60 px-4 py-2.5 text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950 transition-colors"
        >
          <Target className="h-4 w-4" />
          <span>
            {placement
              ? `CEFR đầu vào: ${placement.estimatedCefr} (Test lại)`
              : "Test đầu vào CEFR 3 phút"}
          </span>
        </Link>
      </div>

      {/* Audience Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedAudience("all")}
          className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            selectedAudience === "all"
              ? "bg-slate-900 dark:bg-indigo-600 text-white"
              : "border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          }`}
        >
          Tất cả ({tracks.length})
        </button>
        {AUDIENCE_LIST.map((group) => (
          <button
            key={group}
            type="button"
            onClick={() => setSelectedAudience(group)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              selectedAudience === group
                ? "bg-indigo-600 text-white"
                : "border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span>{AUDIENCE_LABELS[group]}</span>
          </button>
        ))}
      </div>

      {/* Track Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredTracks.map((track) => {
          const colors = TRACK_COLORS[track.color] ?? TRACK_COLORS.indigo;
          const uniqueSlugs = Array.from(
            new Set(track.stages.flatMap((s) => s.lessonSlugs))
          );
          const trackLessons = uniqueSlugs
            .map((slug) => lessonMap.get(slug))
            .filter((l): l is Lesson => Boolean(l));

          const completedCount = isReady
            ? trackLessons.filter(
                (l) =>
                  state.lessons[l.slug]?.passedTest ||
                  state.lessons[l.slug]?.completed
              ).length
            : 0;
          const percent =
            trackLessons.length > 0
              ? Math.round((completedCount / trackLessons.length) * 100)
              : 0;
          const isRecommended =
            placement?.recommendedTrackSlug === track.slug ||
            (!placement && user?.audienceGroup === track.audienceGroup);
          const audienceInfo = AUDIENCE_META[track.audienceGroup];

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
                      {audienceInfo.shortLabel} • {audienceInfo.cefrRange}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <Calendar className="h-3 w-3" />~{track.estimatedWeeks}{" "}
                      tuần
                    </span>
                  </div>

                  {isRecommended && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <Sparkles className="h-3 w-3" />
                      Phù hợp với bạn
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {track.subtitle}
                  </p>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                    {track.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {track.goal}
                  </p>
                </div>

                {/* Stages Summary */}
                <div className="space-y-2 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {track.stages.length} chặng • {trackLessons.length} bài học
                    có kiểm tra vượt ải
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
                      Đã vượt qua {completedCount}/{trackLessons.length} bài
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
                        ? "Tiếp tục chương trình"
                        : "Vào chương trình học"}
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
