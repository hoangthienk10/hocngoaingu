"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Filter,
  Search,
  X,
} from "lucide-react";
import { useStudyStore } from "@/hooks/use-study-store";
import {
  SKILL_LABELS,
  type CefrLevel,
  type Lesson,
  type StudySkill,
} from "@/types/study";

interface LessonsLibraryClientProps {
  lessons: Lesson[];
  topics: string[];
}

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1"];
const SKILLS: StudySkill[] = ["listening", "reading", "vocabulary", "grammar"];

export function LessonsLibraryClient({
  lessons,
  topics,
}: LessonsLibraryClientProps) {
  const { state, isReady } = useStudyStore();
  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  const [selectedSkill, setSelectedSkill] = useState<string>("all");
  const [selectedTopic, setSelectedTopic] = useState<string>("all");
  const [query, setQuery] = useState("");

  const availableLevels = useMemo(
    () => LEVELS.filter((lvl) => lessons.some((l) => l.level === lvl)),
    [lessons]
  );

  const filteredLessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lessons.filter((lesson) => {
      if (selectedLevel !== "all" && lesson.level !== selectedLevel) {
        return false;
      }
      if (
        selectedSkill !== "all" &&
        !lesson.skills.includes(selectedSkill as StudySkill)
      ) {
        return false;
      }
      if (selectedTopic !== "all" && lesson.topic !== selectedTopic) {
        return false;
      }
      if (q) {
        const hay = `${lesson.title} ${lesson.subtitle} ${lesson.objective} ${lesson.topic}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [lessons, query, selectedLevel, selectedSkill, selectedTopic]);

  const hasFilters =
    selectedLevel !== "all" ||
    selectedSkill !== "all" ||
    selectedTopic !== "all" ||
    query.trim().length > 0;

  const clearFilters = () => {
    setSelectedLevel("all");
    setSelectedSkill("all");
    setSelectedTopic("all");
    setQuery("");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          <BookOpen className="h-4 w-4" />
          <span>Thư viện bài học ngữ cảnh</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Tất cả bài học ({lessons.length})
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Lọc nhanh theo trình độ CEFR, kỹ năng trọng tâm hoặc chủ đề tình huống
          bạn muốn luyện ngay hôm nay.
        </p>
      </div>

      {/* Filter Bar */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên bài, chủ đề..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
            />
          </div>

          {/* Level Select */}
          <select
            aria-label="Lọc theo trình độ"
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">Trình độ: Tất cả</option>
            {availableLevels.map((lvl) => (
              <option key={lvl} value={lvl}>
                CEFR {lvl}
              </option>
            ))}
          </select>

          {/* Skill Select */}
          <select
            aria-label="Lọc theo kỹ năng"
            value={selectedSkill}
            onChange={(e) => setSelectedSkill(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">Kỹ năng: Tất cả</option>
            {SKILLS.map((skill) => (
              <option key={skill} value={skill}>
                {SKILL_LABELS[skill]}
              </option>
            ))}
          </select>

          {/* Topic Select */}
          <select
            aria-label="Lọc theo chủ đề"
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">Chủ đề: Tất cả</option>
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Filter className="h-3.5 w-3.5" />
            Hiển thị {filteredLessons.length} / {lessons.length} bài học
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Xóa bộ lọc
            </button>
          )}
        </div>
      </section>

      {/* Lessons Grid */}
      {filteredLessons.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
          <p className="text-base font-bold text-slate-900 dark:text-white">
            Không tìm thấy bài học phù hợp với bộ lọc hiện tại
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredLessons.map((lesson) => {
            const record = isReady ? state.lessons[lesson.slug] : null;
            const isCompleted = record?.completed ?? false;
            const isInProgress = !isCompleted && Boolean(record);

            return (
              <Link
                key={lesson.slug}
                href={`/lessons/${lesson.slug}`}
                className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-600 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                        {lesson.level}
                      </span>
                      <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {lesson.topic}
                      </span>
                      {lesson.isFreePreview && (
                        <span className="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          Miễn phí
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      {lesson.durationMinutes} phút
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-400">
                      {lesson.subtitle}
                    </p>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors mt-0.5">
                      {lesson.title}
                    </h2>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {lesson.objective}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {lesson.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                      >
                        {SKILL_LABELS[skill]}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Đã hoàn thành
                    </span>
                  ) : isInProgress ? (
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      Đang học dở
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {lesson.keyItems.length} mục trọng tâm •{" "}
                      {lesson.exercises.length} bài Active Recall
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 text-sm font-bold text-indigo-600 dark:text-indigo-400">
                    {isCompleted ? "Ôn lại" : isInProgress ? "Học tiếp" : "Học bài"}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
