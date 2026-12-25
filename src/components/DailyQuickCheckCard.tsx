"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Sparkles,
  XCircle,
  Zap,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useStudyStore } from "@/hooks/use-study-store";
import type { Lesson, StudySkill } from "@/types/study";

interface DailyQuickCheckCardProps {
  lessons: Lesson[];
}

interface QuickQuestion {
  id: string;
  lessonSlug: string;
  lessonTitle: string;
  skill: StudySkill;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanationVi: string;
}

export function DailyQuickCheckCard({ lessons }: DailyQuickCheckCardProps) {
  const { user } = useAuth();
  const {
    state,
    isReady,
    metrics,
    completeDailyCheck,
    recordExerciseOutcome,
  } = useStudyStore();

  const [isOpen, setIsOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [pickedOption, setPickedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const questions = useMemo<QuickQuestion[]>(() => {
    const studiedSlugs = Object.keys(state.lessons);
    const audienceLessons = user
      ? lessons.filter((l) => l.audienceGroup === user.audienceGroup)
      : lessons;

    const prioritizedLessons = [
      ...lessons.filter((l) => studiedSlugs.includes(l.slug)),
      ...audienceLessons,
      ...lessons,
    ];

    const seenLesson = new Set<string>();
    const pool: QuickQuestion[] = [];

    for (const lesson of prioritizedLessons) {
      if (seenLesson.has(lesson.slug)) continue;
      seenLesson.add(lesson.slug);

      for (const ex of lesson.exercises) {
        if (ex.type === "multiple_choice" && ex.options && ex.options.length >= 2) {
          pool.push({
            id: `daily-${ex.id}`,
            lessonSlug: lesson.slug,
            lessonTitle: lesson.title,
            skill: ex.skill,
            prompt: ex.prompt,
            options: ex.options,
            correctAnswer: ex.correctAnswer,
            explanationVi: ex.explanationVi,
          });
        }
      }
      if (pool.length >= 3) break;
    }

    return pool.slice(0, 3);
  }, [lessons, state.lessons, user]);

  if (!isReady || questions.length === 0) return null;

  if (metrics.isDailyCheckDoneToday && !finished) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
              Đã hoàn thành Kiểm tra nhanh bài cũ hôm nay!
            </p>
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              Kết quả: {metrics.todayDailyCheck?.score}/
              {metrics.todayDailyCheck?.total} câu đúng • Giữ vững streak{" "}
              {metrics.streakDays} ngày
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 self-start sm:self-auto">
          <Flame className="h-3.5 w-3.5 text-amber-500" />
          +30 XP hôm nay
        </span>
      </div>
    );
  }

  const current = questions[stepIndex];

  const handleChoose = (opt: string) => {
    if (!current || pickedOption !== null) return;
    setPickedOption(opt);
    const isCorrect = opt === current.correctAnswer;
    if (isCorrect) setScore((prev) => prev + 1);

    recordExerciseOutcome({
      skill: current.skill,
      isCorrect,
      wrongItem: !isCorrect
        ? {
            sourceType: "daily_check",
            sourceSlug: current.lessonSlug,
            sourceTitle: `Kiểm tra nhanh: ${current.lessonTitle}`,
            exerciseId: current.id,
            skill: current.skill,
            prompt: current.prompt,
            userAnswer: opt,
            correctAnswer: current.correctAnswer,
            options: current.options,
            explanationVi: current.explanationVi,
          }
        : undefined,
    });
  };

  const handleNext = () => {
    if (stepIndex + 1 < questions.length) {
      setStepIndex((prev) => prev + 1);
      setPickedOption(null);
    } else {
      completeDailyCheck(score, questions.length);
      setFinished(true);
    }
  };

  if (!isOpen) {
    return (
      <section className="rounded-3xl border border-amber-300/90 dark:border-amber-700/80 bg-gradient-to-r from-amber-50 via-white to-orange-50/70 dark:from-amber-950/40 dark:via-slate-900 dark:to-orange-950/30 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-sm">
              <Zap className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-amber-100 dark:bg-amber-900/70 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800 dark:text-amber-300">
                  Nhiệm vụ đăng nhập mỗi ngày • ~60 giây
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                Kiểm tra nhanh bài cũ ({questions.length} câu) để giữ Streak &amp;
                nhận +30 XP
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Ôn nóng lại kiến thức trọng tâm từ các bài học gần nhất trước
                khi bước vào bài mới hôm nay.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-amber-600 transition-colors cursor-pointer"
          >
            <Zap className="h-4 w-4" />
            <span>Làm ngay (3 câu)</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5">
      {finished ? (
        <div className="text-center space-y-4 py-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600">
            <Sparkles className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Hoàn thành ôn nhanh bài cũ! ({score}/{questions.length} đúng)
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Bạn đã được cộng <strong>+{30 + score * 5} XP</strong> và cập nhật
              tiến độ CEFR hôm nay.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Tuyệt vời, tiếp tục học
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-900/60 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
              <Zap className="h-3.5 w-3.5" />
              Ôn bài cũ nhanh • Câu {stepIndex + 1}/{questions.length}
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
              {current.lessonTitle}
            </span>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            {current.prompt}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {current.options.map((opt) => {
              const isPicked = pickedOption === opt;
              const isRight = opt === current.correctAnswer;
              let cls =
                "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-indigo-400";
              if (pickedOption !== null) {
                if (isRight) {
                  cls =
                    "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200";
                } else if (isPicked && !isRight) {
                  cls =
                    "border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200";
                } else {
                  cls =
                    "border-slate-200/70 dark:border-slate-800 opacity-50";
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={pickedOption !== null}
                  onClick={() => handleChoose(opt)}
                  className={`flex items-center justify-between gap-2 rounded-xl border-2 px-4 py-3 text-left text-xs sm:text-sm font-semibold transition-all ${
                    pickedOption === null ? "cursor-pointer" : "cursor-default"
                  } ${cls}`}
                >
                  <span>{opt}</span>
                  {pickedOption !== null && isRight && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  )}
                  {pickedOption !== null && isPicked && !isRight && (
                    <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {pickedOption !== null && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 text-xs sm:text-sm">
              <p className="text-slate-700 dark:text-slate-300">
                <strong>Giải thích:</strong> {current.explanationVi}
              </p>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-indigo-700 cursor-pointer"
              >
                <span>
                  {stepIndex + 1 < questions.length
                    ? "Câu tiếp theo"
                    : "Nhận +30 XP"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
