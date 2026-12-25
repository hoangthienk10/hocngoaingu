"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  RefreshCw,
  Target,
  Volume2,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useStudyStore } from "@/hooks/use-study-store";
import { estimateCefrFromScore } from "@/lib/content";
import { speakEnglish, stopSpeaking } from "@/lib/speech";
import {
  AUDIENCE_LABELS,
  AUDIENCE_META,
  type AudienceGroup,
} from "@/types/user";
import {
  SKILL_LABELS,
  type PlacementQuestion,
  type PlacementResult,
  type StudySkill,
} from "@/types/study";

interface PlacementTestClientProps {
  questions: PlacementQuestion[];
}

const CEFR_ORDER = ["A1", "A2", "B1", "B2", "C1"] as const;
const OPTION_LETTERS = ["A", "B", "C", "D"];
const AUDIENCE_GROUPS: AudienceGroup[] = [
  "primary",
  "middle",
  "high",
  "university",
  "working",
];

export function PlacementTestClient({ questions }: PlacementTestClientProps) {
  const { user } = useAuth();
  const { state, isReady, savePlacementResult, recordExerciseOutcome } =
    useStudyStore();

  const [selectedAudience, setSelectedAudience] =
    useState<AudienceGroup>("working");
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, number>
  >({});
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.audienceGroup) {
      setSelectedAudience(user.audienceGroup);
    }
  }, [user?.audienceGroup]);

  const currentQuestion = questions[currentIndex];
  const selectedForCurrent = currentQuestion
    ? selectedAnswers[currentQuestion.id]
    : undefined;

  const progressPercent =
    questions.length > 0
      ? Math.round(
          ((currentIndex + (selectedForCurrent !== undefined ? 1 : 0)) /
            questions.length) *
            100
        )
      : 0;

  const handlePlayAudio = (text: string, id: string) => {
    speakEnglish(text, {
      rate: 0.92,
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId((prev) => (prev === id ? null : prev)),
      onError: () => setSpeakingId((prev) => (prev === id ? null : prev)),
    });
  };

  const handleSelectOption = (optionIdx: number) => {
    if (!currentQuestion) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIdx,
    }));
  };

  const handleFinish = () => {
    stopSpeaking();
    const skillBuckets: Record<StudySkill, { correct: number; total: number }> =
      {
        listening: { correct: 0, total: 0 },
        reading: { correct: 0, total: 0 },
        vocabulary: { correct: 0, total: 0 },
        grammar: { correct: 0, total: 0 },
      };

    let totalCorrect = 0;

    for (const q of questions) {
      const picked = selectedAnswers[q.id];
      const isCorrect = picked === q.correctIndex;
      skillBuckets[q.skill].total += 1;
      if (isCorrect) {
        totalCorrect += 1;
        skillBuckets[q.skill].correct += 1;
      } else {
        recordExerciseOutcome({
          skill: q.skill,
          isCorrect: false,
          wrongItem: {
            sourceType: "placement",
            sourceSlug: "placement-test",
            sourceTitle: "Bài test trình độ CEFR",
            exerciseId: q.id,
            skill: q.skill,
            prompt: q.prompt,
            userAnswer:
              picked !== undefined ? q.options[picked] : "(Bỏ trống)",
            correctAnswer: q.options[q.correctIndex],
            options: q.options,
            explanationVi: q.explanationVi,
          },
        });
      }
    }

    const scorePercent = Math.round((totalCorrect / questions.length) * 100);
    const estimation = estimateCefrFromScore(scorePercent, selectedAudience);

    const skillScores = (Object.keys(skillBuckets) as StudySkill[]).reduce(
      (acc, skill) => {
        const { correct, total } = skillBuckets[skill];
        acc[skill] = {
          correct,
          total,
          percent: total > 0 ? Math.round((correct / total) * 100) : 0,
        };
        return acc;
      },
      {} as PlacementResult["skillScores"]
    );

    const sortedSkills = (Object.keys(skillScores) as StudySkill[]).sort(
      (a, b) => skillScores[b].percent - skillScores[a].percent
    );
    const strengths = sortedSkills.filter((s) => skillScores[s].percent >= 65);
    const weaknesses = sortedSkills.filter((s) => skillScores[s].percent < 65);

    const computedResult: PlacementResult = {
      estimatedCefr: estimation.level,
      baselineScore: estimation.baselineScore,
      score: totalCorrect,
      total: questions.length,
      scorePercent,
      skillScores,
      strengths: strengths.length > 0 ? strengths : [sortedSkills[0]],
      weaknesses:
        weaknesses.length > 0
          ? weaknesses
          : [sortedSkills[sortedSkills.length - 1]],
      recommendedTrackSlug: estimation.recommendedTrackSlug,
      audienceGroup: selectedAudience,
      completedAt: new Date().toISOString(),
    };

    savePlacementResult(computedResult);
    setResult(computedResult);
  };

  const handleNext = () => {
    stopSpeaking();
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      handleFinish();
    }
  };

  const handleRetake = () => {
    stopSpeaking();
    setSelectedAnswers({});
    setCurrentIndex(0);
    setResult(null);
    setStarted(true);
  };

  const activeResult =
    result ?? (!started && isReady ? state.placementResult : null);

  if (activeResult) {
    const audience = activeResult.audienceGroup ?? selectedAudience;
    const meta = estimateCefrFromScore(activeResult.scorePercent, audience);
    const audienceMeta = AUDIENCE_META[audience];

    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                <Award className="h-3.5 w-3.5" />
                Kết quả đánh giá năng lực theo chuẩn Châu Âu (CEFR)
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white pt-1">
                Khung trình độ: {activeResult.estimatedCefr} — {meta.title}
              </h1>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Đối tượng học viên: {audienceMeta.label} • Điểm năng lực khởi
                điểm: {activeResult.baselineScore}/1000
              </p>
            </div>

            <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md">
              <span className="text-2xl font-extrabold leading-none">
                {activeResult.estimatedCefr}
              </span>
              <span className="text-[11px] font-semibold opacity-90 mt-1">
                {activeResult.score}/{activeResult.total} (
                {activeResult.scorePercent}%)
              </span>
            </div>
          </div>

          {/* CEFR Scale */}
          <div className="grid grid-cols-5 gap-1.5">
            {CEFR_ORDER.map((lvl) => {
              const isCurrent = lvl === activeResult.estimatedCefr;
              return (
                <div
                  key={lvl}
                  className={`rounded-xl py-2 text-center text-xs font-extrabold transition-all ${
                    isCurrent
                      ? "bg-indigo-600 text-white ring-4 ring-indigo-200 dark:ring-indigo-900"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {lvl}
                </div>
              );
            })}
          </div>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {meta.summary}
          </p>

          {/* Skill Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {(Object.keys(activeResult.skillScores) as StudySkill[]).map(
              (skill) => {
                const s = activeResult.skillScores[skill];
                return (
                  <div
                    key={skill}
                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                      <span className="text-slate-800 dark:text-slate-200">
                        {SKILL_LABELS[skill]}
                      </span>
                      <span className="text-indigo-600 dark:text-indigo-400">
                        {s.correct}/{s.total} ({s.percent}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${s.percent}%` }}
                      />
                    </div>
                  </div>
                );
              }
            )}
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Ưu điểm nổi bật
              </p>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {activeResult.strengths.map((s) => SKILL_LABELS[s]).join(", ")}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/60 dark:bg-amber-950/30 p-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <XCircle className="h-4 w-4" />
                Nhược điểm cần ưu tiên luyện
              </p>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {activeResult.weaknesses.map((s) => SKILL_LABELS[s]).join(", ")}
              </p>
            </div>
          </div>

          {/* Recommended Program */}
          <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/40 p-4 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              Chương trình đề xuất dành riêng cho {audienceMeta.label}
            </p>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {audienceMeta.description}
            </p>
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <Link
              href={`/roadmap/${activeResult.recommendedTrackSlug}`}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm sm:text-base font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors"
            >
              <Compass className="h-4 w-4" />
              Vào chương trình học đề xuất
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-3.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Làm lại bài test
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10 sm:py-14">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 text-center shadow-sm space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
            <Target className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-bold text-slate-600 dark:text-slate-300">
              {questions.length} câu hỏi • ~3 phút • Chuẩn năng lực Châu Âu CEFR
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white pt-1">
              Test đánh giá trình độ tiếng Anh đầu vào
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-lg mx-auto">
              Chọn nhóm đối tượng của bạn để sau khi phân tích ưu/nhược điểm 4
              kỹ năng, hệ thống đề xuất đúng chương trình học từ cơ bản đến nâng
              cao.
            </p>
          </div>

          {/* Audience Group Selector */}
          <div className="text-left space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <GraduationCap className="h-4 w-4 text-indigo-500" />
              Bạn đang thuộc nhóm đối tượng nào?
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AUDIENCE_GROUPS.map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setSelectedAudience(group)}
                  className={`rounded-xl border-2 px-3 py-2.5 text-left transition-all cursor-pointer ${
                    selectedAudience === group
                      ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200"
                      : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-indigo-300"
                  }`}
                >
                  <p className="text-xs sm:text-sm font-bold">
                    {AUDIENCE_LABELS[group]}
                  </p>
                  <p className="text-[11px] opacity-75">
                    {AUDIENCE_META[group].cefrRange}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStarted(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-8 py-3.5 text-base font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            <span>Bắt đầu kiểm tra năng lực</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
          <span className="text-slate-600 dark:text-slate-300">
            Câu {currentIndex + 1} / {questions.length}
          </span>
          <span className="text-indigo-600 dark:text-indigo-400">
            {progressPercent}% hoàn thành
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
            {SKILL_LABELS[currentQuestion.skill]}
          </span>
          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-600 dark:text-slate-300">
            Mức tham chiếu {currentQuestion.level}
          </span>
        </div>

        {currentQuestion.passage && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 p-4 text-sm text-slate-800 dark:text-slate-200 leading-relaxed flex gap-3">
            <BookOpen className="h-4 w-4 text-indigo-500 shrink-0 mt-1" />
            <p>{currentQuestion.passage}</p>
          </div>
        )}

        {currentQuestion.audioText && (
          <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm">
              <p className="font-bold text-slate-900 dark:text-white">
                Đoạn audio nghe ngắn
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bấm nút nghe và chọn đáp án đúng
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handlePlayAudio(currentQuestion.audioText!, currentQuestion.id)
              }
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                speakingId === currentQuestion.id
                  ? "bg-indigo-600 text-white ring-4 ring-indigo-200 dark:ring-indigo-900"
                  : "bg-indigo-600 text-white hover:bg-indigo-700"
              }`}
            >
              <Volume2 className="h-4 w-4" />
              <span>
                {speakingId === currentQuestion.id
                  ? "Đang phát..."
                  : "Nghe đoạn thoại"}
              </span>
            </button>
          </div>
        )}

        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
          {currentQuestion.prompt}
        </h2>

        <div className="space-y-2.5 pt-1">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = selectedForCurrent === idx;
            return (
              <button
                key={`${currentQuestion.id}-${idx}`}
                type="button"
                onClick={() => handleSelectOption(idx)}
                className={`w-full flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition-all cursor-pointer ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/60 text-indigo-950 dark:text-white"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                    isSelected
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="text-sm sm:text-base font-medium leading-snug">
                  {option}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => {
              stopSpeaking();
              setCurrentIndex((prev) => Math.max(0, prev - 1));
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            Quay lại
          </button>

          <button
            type="button"
            disabled={selectedForCurrent === undefined}
            onClick={handleNext}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <span>
              {currentIndex < questions.length - 1
                ? "Câu tiếp theo"
                : "Xem kết quả CEFR"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
