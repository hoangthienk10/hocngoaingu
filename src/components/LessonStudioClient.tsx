"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  Headphones,
  Repeat,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { AudioTranscriptPlayer } from "@/components/AudioTranscriptPlayer";
import { useStudyStore } from "@/hooks/use-study-store";
import { speakEnglish } from "@/lib/speech";
import {
  SKILL_LABELS,
  type Lesson,
  type LessonExercise,
} from "@/types/study";

interface LessonStudioClientProps {
  lesson: Lesson;
  nextLesson: Lesson | null;
}

interface ExerciseAnswerState {
  submitted: boolean;
  isCorrect: boolean;
  userAnswer: string;
}

function normalizeAnswer(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
}

export function LessonStudioClient({
  lesson,
  nextLesson,
}: LessonStudioClientProps) {
  const {
    state,
    isReady,
    markLessonOpened,
    completeLesson,
    recordExerciseOutcome,
    saveToNotebook,
    removeFromNotebook,
    isTermSaved,
  } = useStudyStore();

  const [blankInputs, setBlankInputs] = useState<Record<string, string>>({});
  const [reorderSelected, setReorderSelected] = useState<
    Record<string, number[]>
  >({});
  const [exerciseStates, setExerciseStates] = useState<
    Record<string, ExerciseAnswerState>
  >({});
  const [justCompletedBanner, setJustCompletedBanner] = useState(false);

  useEffect(() => {
    if (!isReady) return;
    markLessonOpened(lesson.slug);
  }, [isReady, lesson.slug, markLessonOpened]);

  const lessonProgress = isReady ? state.lessons[lesson.slug] : null;
  const isLessonCompleted = lessonProgress?.completed ?? false;

  const answeredCount = Object.values(exerciseStates).filter(
    (s) => s.submitted
  ).length;
  const correctCount = Object.values(exerciseStates).filter(
    (s) => s.submitted && s.isCorrect
  ).length;

  const handleToggleKeyItemSave = (item: Lesson["keyItems"][number]) => {
    if (isTermSaved(item.term)) {
      removeFromNotebook(item.term);
    } else {
      saveToNotebook({
        term: item.term,
        ipa: item.ipa,
        partOfSpeech: item.itemType === "vocab" ? "vocabulary" : "structure",
        meaningVi: item.meaningVi,
        exampleEn: item.exampleEn,
        lessonSlug: lesson.slug,
        lessonTitle: lesson.title,
      });
    }
  };

  const evaluateAndRecord = (
    ex: LessonExercise,
    userAnswer: string,
    isCorrect: boolean
  ) => {
    setExerciseStates((prev) => ({
      ...prev,
      [ex.id]: { submitted: true, isCorrect, userAnswer },
    }));

    recordExerciseOutcome({
      skill: ex.skill,
      isCorrect,
      wrongItem: !isCorrect
        ? {
            sourceType: "lesson",
            sourceSlug: lesson.slug,
            sourceTitle: lesson.title,
            exerciseId: ex.id,
            skill: ex.skill,
            prompt: ex.contextSentence
              ? `${ex.prompt} (${ex.contextSentence})`
              : ex.prompt,
            userAnswer,
            correctAnswer: ex.correctAnswer,
            options: ex.options,
            explanationVi: ex.explanationVi,
          }
        : undefined,
    });
  };

  const handleMultipleChoice = (ex: LessonExercise, option: string) => {
    if (exerciseStates[ex.id]?.submitted) return;
    const isCorrect = option === ex.correctAnswer;
    evaluateAndRecord(ex, option, isCorrect);
  };

  const handleBlankSubmit = (ex: LessonExercise) => {
    const raw = (blankInputs[ex.id] ?? "").trim();
    if (!raw) return;
    const accepted = (ex.acceptedAnswers ?? [ex.correctAnswer]).map(
      normalizeAnswer
    );
    const isCorrect = accepted.includes(normalizeAnswer(raw));
    evaluateAndRecord(ex, raw, isCorrect);
  };

  const handleToggleReorderToken = (exId: string, tokenIdx: number) => {
    if (exerciseStates[exId]?.submitted) return;
    setReorderSelected((prev) => {
      const current = prev[exId] ?? [];
      if (current.includes(tokenIdx)) {
        return { ...prev, [exId]: current.filter((i) => i !== tokenIdx) };
      }
      return { ...prev, [exId]: [...current, tokenIdx] };
    });
  };

  const handleReorderSubmit = (ex: LessonExercise) => {
    const tokens = ex.scrambledTokens ?? [];
    const chosenIndices = reorderSelected[ex.id] ?? [];
    if (chosenIndices.length === 0) return;
    const built = chosenIndices.map((idx) => tokens[idx]).join(" ");
    const isCorrect =
      normalizeAnswer(built) === normalizeAnswer(ex.correctAnswer);
    evaluateAndRecord(ex, built, isCorrect);
  };

  const handleRetryExercise = (exId: string) => {
    setExerciseStates((prev) => {
      const copy = { ...prev };
      delete copy[exId];
      return copy;
    });
    setBlankInputs((prev) => ({ ...prev, [exId]: "" }));
    setReorderSelected((prev) => ({ ...prev, [exId]: [] }));
  };

  const handleCompleteLesson = () => {
    completeLesson(lesson, correctCount, Math.max(answeredCount, lesson.exercises.length));
    setJustCompletedBanner(true);
  };

  const savedFromThisLessonCount = isReady
    ? state.notebook.filter((n) => n.lessonSlug === lesson.slug).length
    : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link
          href={`/roadmap/${lesson.trackSlug}`}
          className="inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại lộ trình
        </Link>
        <Link
          href="/lessons"
          className="text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          Thư viện bài học
        </Link>
      </div>

      {/* 1. LESSON HEADER */}
      <header className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 px-3 py-0.5 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                CEFR {lesson.level}
              </span>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {lesson.topic}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                {lesson.durationMinutes} phút
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {lesson.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong className="text-slate-800 dark:text-slate-100">
                Mục tiêu bài học:
              </strong>{" "}
              {lesson.objective}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCompleteLesson}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold transition-all cursor-pointer ${
              isLessonCompleted
                ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs"
                : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs"
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {isLessonCompleted ? "Đã hoàn thành bài" : "Đánh dấu hoàn thành"}
            </span>
          </button>
        </div>

        {justCompletedBanner && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300">
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Tuyệt vời! Tiến độ và thời lượng học đã được ghi nhận vào
              Dashboard &amp; Telemetry.
            </span>
            <Link
              href="/dashboard"
              className="underline underline-offset-4 hover:text-emerald-950 dark:hover:text-white"
            >
              Xem Dashboard →
            </Link>
          </div>
        )}
      </header>

      {/* 2. LISTEN & READ BLOCK (Audio 0.8x/1.0x + Synced Transcript + Click-to-Lookup) */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                1. Nghe &amp; Đọc theo ngữ cảnh
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Đồng bộ từng câu • Chạm từ bất kỳ để tra IPA &amp; lưu sổ tay
              </p>
            </div>
          </div>
        </div>

        <AudioTranscriptPlayer
          audioSrc={lesson.audio.src}
          fallbackLabel={lesson.audio.fallbackLabel}
          transcript={lesson.transcript}
          glossary={lesson.glossary}
          isTermSaved={isTermSaved}
          onSaveWord={(entry) =>
            saveToNotebook({
              ...entry,
              lessonSlug: lesson.slug,
              lessonTitle: lesson.title,
            })
          }
        />
      </section>

      {/* 3. KEY VOCABULARY & STRUCTURES */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
              2. Từ vựng &amp; Cấu trúc trọng tâm ({lesson.keyItems.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lưu các cụm hữu ích vào sổ tay để ôn lại bằng Flashcard SRS
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5">
          {lesson.keyItems.map((item) => {
            const saved = isReady && isTermSaved(item.term);
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 sm:p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                        {item.term}
                      </span>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {item.ipa}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          item.itemType === "structure"
                            ? "bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300"
                            : "bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300"
                        }`}
                      >
                        {item.itemType === "structure" ? "Cấu trúc" : "Từ vựng"}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {item.meaningVi}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakEnglish(item.term, { rate: 0.92 })}
                      aria-label={`Phát âm ${item.term}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:text-indigo-600 cursor-pointer"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleKeyItemSave(item)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        saved
                          ? "bg-emerald-600 text-white"
                          : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950"
                      }`}
                    >
                      {saved ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5" />
                          Đã lưu
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" />
                          Lưu sổ tay
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400">
                  <strong className="text-slate-700 dark:text-slate-300">
                    Ghi chú dùng thực tế:
                  </strong>{" "}
                  {item.usageNote}
                </p>

                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 px-3.5 py-2.5 text-xs sm:text-sm space-y-0.5">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    &ldquo;{item.exampleEn}&rdquo;
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {item.exampleVi}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. ACTIVE RECALL PRACTICE (Multiple Choice, Fill Blank, Reorder Sentence) */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                3. Luyện tập Active Recall
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Trắc nghiệm • Điền từ • Sắp xếp câu — giải thích ngay khi sai &amp; tự lưu vào mục Ôn tập
              </p>
            </div>
          </div>

          <span className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
            Đúng {correctCount}/{lesson.exercises.length} câu
          </span>
        </div>

        <div className="space-y-5">
          {lesson.exercises.map((ex, idx) => {
            const st = exerciseStates[ex.id];
            const typeBadge =
              ex.type === "multiple_choice"
                ? "Trắc nghiệm"
                : ex.type === "fill_blank"
                ? "Điền từ"
                : "Sắp xếp câu";

            return (
              <div
                key={ex.id}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-slate-900 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-white">
                      Bài {idx + 1}
                    </span>
                    <span className="rounded-full bg-violet-100 dark:bg-violet-950 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:text-violet-300">
                      {typeBadge}
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {SKILL_LABELS[ex.skill]}
                    </span>
                  </div>
                  {st?.submitted && !st.isCorrect && (
                    <button
                      type="button"
                      onClick={() => handleRetryExercise(ex.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Thử lại
                    </button>
                  )}
                </div>

                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  {ex.prompt}
                </p>

                {ex.contextSentence && (
                  <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 font-mono text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                    {ex.contextSentence}
                  </p>
                )}

                {/* MULTIPLE CHOICE */}
                {ex.type === "multiple_choice" && ex.options && (
                  <div className="grid grid-cols-1 gap-2">
                    {ex.options.map((opt) => {
                      const isPicked = st?.userAnswer === opt;
                      const isRightOption = opt === ex.correctAnswer;
                      let cls =
                        "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-600";

                      if (st?.submitted) {
                        if (isRightOption) {
                          cls =
                            "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200";
                        } else if (isPicked && !isRightOption) {
                          cls =
                            "border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200";
                        } else {
                          cls =
                            "border-slate-200/70 dark:border-slate-800 bg-white/50 dark:bg-slate-900/40 text-slate-400";
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={st?.submitted}
                          onClick={() => handleMultipleChoice(ex, opt)}
                          className={`flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition-all ${
                            st?.submitted ? "cursor-default" : "cursor-pointer"
                          } ${cls}`}
                        >
                          <span>{opt}</span>
                          {st?.submitted && isRightOption && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          )}
                          {st?.submitted && isPicked && !isRightOption && (
                            <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* FILL BLANK */}
                {ex.type === "fill_blank" && (
                  <div className="space-y-2">
                    {ex.hint && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Gợi ý: {ex.hint}
                      </p>
                    )}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        disabled={st?.submitted}
                        value={blankInputs[ex.id] ?? ""}
                        onChange={(e) =>
                          setBlankInputs((prev) => ({
                            ...prev,
                            [ex.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleBlankSubmit(ex);
                          }
                        }}
                        placeholder="Nhập từ còn thiếu..."
                        className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none disabled:opacity-60"
                      />
                      {!st?.submitted && (
                        <button
                          type="button"
                          onClick={() => handleBlankSubmit(ex)}
                          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          Kiểm tra
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* REORDER SENTENCE */}
                {ex.type === "reorder_sentence" && ex.scrambledTokens && (
                  <div className="space-y-3">
                    {/* Answer construction zone */}
                    <div className="min-h-[54px] flex flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                      {(reorderSelected[ex.id] ?? []).length === 0 ? (
                        <span className="text-xs text-slate-400">
                          Chạm các cụm từ bên dưới theo đúng thứ tự câu...
                        </span>
                      ) : (
                        (reorderSelected[ex.id] ?? []).map((tokenIdx) => (
                          <button
                            key={`picked-${tokenIdx}`}
                            type="button"
                            disabled={st?.submitted}
                            onClick={() =>
                              handleToggleReorderToken(ex.id, tokenIdx)
                            }
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer disabled:cursor-default"
                          >
                            {ex.scrambledTokens![tokenIdx]}
                          </button>
                        ))
                      )}
                    </div>

                    {/* Available token bank */}
                    <div className="flex flex-wrap gap-2">
                      {ex.scrambledTokens.map((tok, tokenIdx) => {
                        const used = (reorderSelected[ex.id] ?? []).includes(
                          tokenIdx
                        );
                        return (
                          <button
                            key={`bank-${tokenIdx}`}
                            type="button"
                            disabled={used || st?.submitted}
                            onClick={() =>
                              handleToggleReorderToken(ex.id, tokenIdx)
                            }
                            className={`rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                              used
                                ? "border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-slate-400 opacity-50 cursor-default"
                                : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-indigo-400 cursor-pointer"
                            }`}
                          >
                            {tok}
                          </button>
                        );
                      })}
                    </div>

                    {!st?.submitted && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={
                            (reorderSelected[ex.id] ?? []).length <
                            ex.scrambledTokens.length
                          }
                          onClick={() => handleReorderSubmit(ex)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
                        >
                          <Check className="h-4 w-4" />
                          Kiểm tra thứ tự câu
                        </button>
                        {(reorderSelected[ex.id] ?? []).length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setReorderSelected((prev) => ({
                                ...prev,
                                [ex.id]: [],
                              }))
                            }
                            className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            Xếp lại
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Instant Feedback & Explanation */}
                {st?.submitted && (
                  <div
                    className={`rounded-xl border p-3.5 text-xs sm:text-sm space-y-1 ${
                      st.isCorrect
                        ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200"
                        : "border-rose-200 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200"
                    }`}
                  >
                    <p className="font-bold">
                      {st.isCorrect
                        ? "Chính xác!"
                        : `Chưa chính xác — Đáp án đúng: "${ex.correctAnswer}"`}
                    </p>
                    <p className="opacity-95 leading-relaxed">
                      <strong>Giải thích:</strong> {ex.explanationVi}
                    </p>
                    {!st.isCorrect && (
                      <p className="text-[11px] font-semibold opacity-85 pt-0.5">
                        Đã tự động thêm vào tab &ldquo;Câu sai gần đây&rdquo; tại
                        trang Ôn tập.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. LESSON FOOTER (Review new words + Next Lesson) */}
      <footer className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
        <Link
          href="/review"
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/60 px-5 py-3 text-sm font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950 transition-colors"
        >
          <Repeat className="h-4 w-4" />
          <span>
            Ôn lại từ mới của bài
            {savedFromThisLessonCount > 0
              ? ` (${savedFromThisLessonCount} từ đã lưu)`
              : ""}
          </span>
        </Link>

        {nextLesson ? (
          <Link
            href={`/lessons/${nextLesson.slug}`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 transition-colors"
          >
            <span>Bài tiếp theo: {nextLesson.title}</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
        ) : (
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 dark:bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:opacity-90 transition-opacity"
          >
            <span>Xem tổng kết trên Dashboard</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </footer>
    </div>
  );
}
