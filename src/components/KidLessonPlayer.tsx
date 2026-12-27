"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Headphones,
  Lock,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Star,
  Volume2,
  Wand2,
} from "lucide-react";
import { StageLevelUpModal } from "@/components/StageLevelUpModal";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import {
  speakBilingual,
  speakEnglish,
  speakSequence,
  speakVietnamese,
  stopSpeaking,
  type SpeechStep,
} from "@/lib/speech";
import { computeStageUnlockMap } from "@/lib/stage-progression";
import { KID_STAGE_META, type KidLesson, type KidStage } from "@/types/kids";

interface KidLessonPlayerProps {
  slug: string;
  staticLesson: KidLesson | null;
}

export function KidLessonPlayer({ slug, staticLesson }: KidLessonPlayerProps) {
  const { account, isAuthReady, updateProfile } = useKidsAuth();
  const { progress, isReady, recordLessonStars, recordPlacementResult } =
    useKidsProgress();

  const lesson: KidLesson | null =
    staticLesson ??
    (isReady ? progress.aiLessons.find((l) => l.slug === slug) ?? null : null);

  const [step, setStep] = useState<"cards" | "story" | "game">("cards");
  const [speechRate, setSpeechRate] = useState<0.74 | 0.92>(0.74);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Single-focus vocab carousel (1 word + 1 big illustration per frame!)
  const [vocabIndex, setVocabIndex] = useState(0);
  const [visitedVocab, setVisitedVocab] = useState<number[]>([0]);

  // Story playback (supports bilingual EN -> VI reading)
  const [isStoryPlaying, setIsStoryPlaying] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState(-1);
  const [storyBilingual, setStoryBilingual] = useState(true);
  const storySessionRef = useRef(0);

  // Game quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [gameFinished, setGameFinished] = useState(false);
  const [earnedStars, setEarnedStars] = useState(0);

  // Level-up modal when attempting a locked higher-stage lesson
  const [levelUpStage, setLevelUpStage] = useState<Exclude<
    KidStage,
    "preschool"
  > | null>(null);

  const accountStage: KidStage = account?.stage ?? "preschool";
  const unlockMap = useMemo(
    () =>
      computeStageUnlockMap({
        accountStage,
        progress,
        accountEstimatedLevel: account?.estimatedLevel,
      }),
    [account?.estimatedLevel, accountStage, progress]
  );

  const stopAllAudio = useCallback(() => {
    storySessionRef.current += 1;
    stopSpeaking();
    setIsStoryPlaying(false);
    setActiveStoryIndex(-1);
    setSpeakingId(null);
  }, []);

  useEffect(() => {
    return () => {
      storySessionRef.current += 1;
      stopSpeaking();
    };
  }, []);

  // Auto-read Vietnamese question prompt in Quiz mode so pre-reading kids understand immediately
  const currentQuiz = lesson?.quiz[quizIndex] ?? null;
  useEffect(() => {
    if (step !== "game" || gameFinished || !currentQuiz) return;
    const timer = setTimeout(() => {
      speakVietnamese(currentQuiz.promptVi);
    }, 300);
    return () => {
      clearTimeout(timer);
    };
  }, [step, quizIndex, gameFinished, currentQuiz]);

  // Focused quiz options: for preschool keep max 3 large clear options to avoid visual overload
  const focusedQuizOptions = useMemo(() => {
    if (!currentQuiz || !lesson) return [];
    if (lesson.stage !== "preschool" || currentQuiz.options.length <= 3) {
      return currentQuiz.options;
    }
    const correct = currentQuiz.options.find(
      (o) => o.label === currentQuiz.correctLabel
    );
    const others = currentQuiz.options
      .filter((o) => o.label !== currentQuiz.correctLabel)
      .slice(0, 2);
    return correct ? [others[0], correct, others[1]].filter(Boolean) : currentQuiz.options.slice(0, 3);
  }, [currentQuiz, lesson]);

  if (!lesson) {
    if (!isReady || !isAuthReady) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-slate-500 font-bold">
          Đang mở bài học vui của bé...
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <div className="text-5xl">🐰</div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
          Không tìm thấy bài học này rồi!
        </h1>
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
          Bé hãy quay về trang chủ chọn bài học đúng độ tuổi hoặc nhờ Cô Thỏ AI
          tạo bài mới nhé.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            href="/"
            className="rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2.5 text-sm font-black text-white"
          >
            Về trang chủ
          </Link>
          <Link
            href="/ai-studio"
            className="rounded-2xl bg-violet-500 border-b-4 border-violet-700 px-5 py-2.5 text-sm font-black text-white"
          >
            Tạo bài AI ✨
          </Link>
        </div>
      </div>
    );
  }

  const stageMeta = KID_STAGE_META[lesson.stage];
  const stageGate = unlockMap[lesson.stage];

  // Stage Gate: block jumping into locked higher-stage lessons before completing current stage or passing Level-Up test
  if (isReady && isAuthReady && !stageGate.unlocked) {
    const prereqMeta = stageGate.prerequisiteStage
      ? KID_STAGE_META[stageGate.prerequisiteStage]
      : null;
    const lockedSpeech = `Bài học này thuộc cấp ${stageMeta.label}. Bé hãy hoàn thành hết các bài ở cấp ${
      prereqMeta?.label ?? "hiện tại"
    } hoặc vượt qua bài kiểm tra lên cấp để mở khóa nhé!`;

    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-[2rem] border-2 border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-7 sm:p-9 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
            <Lock className="h-10 w-10" />
          </div>

          <div className="space-y-2">
            <span
              className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-extrabold ${stageMeta.badgeClass}`}
            >
              🔒 {stageMeta.emoji} {stageMeta.label} đang khóa
            </span>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              Bé cần mở khóa cấp {stageMeta.shortLabel} trước nhé!
            </h1>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
              {stageGate.reason}. Như vậy bé sẽ học vững từng bước mà không bị
              quá sức!
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={() => speakVietnamese(lockedSpeech)}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-200 bg-amber-50 px-4 py-2 text-xs font-black text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              <Volume2 className="h-4 w-4" />
              🇻🇳 Nghe Cô Thỏ giải thích
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3 text-sm font-black text-white hover:bg-sky-600"
            >
              <ArrowLeft className="h-4 w-4" />
              Học tiếp cấp hiện tại
            </Link>
            {lesson.stage !== "preschool" && (
              <button
                type="button"
                onClick={() =>
                  setLevelUpStage(lesson.stage as Exclude<KidStage, "preschool">)
                }
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-5 py-3 text-sm font-black text-white hover:bg-emerald-600 cursor-pointer"
              >
                <Award className="h-4 w-4" />
                Làm bài kiểm tra vượt cấp
              </button>
            )}
          </div>
        </div>

        {levelUpStage && (
          <StageLevelUpModal
            targetStage={levelUpStage}
            onClose={() => setLevelUpStage(null)}
            onPassed={({ targetStage, estimatedLevel, score }) => {
              recordPlacementResult({
                estimatedLevel,
                score,
                totalQuestions: 5,
              });
              if (account) {
                void updateProfile({ stage: targetStage });
              }
            }}
          />
        )}
      </div>
    );
  }

  const currentCard =
    lesson.vocabCards[vocabIndex] ?? lesson.vocabCards[0] ?? null;

  const handleSpeakEn = (text: string, id: string, customRate?: number) => {
    storySessionRef.current += 1;
    setIsStoryPlaying(false);
    speakEnglish(text, {
      rate: customRate ?? speechRate,
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId((prev) => (prev === id ? null : prev)),
      onError: () => setSpeakingId(null),
    });
  };

  const handleSpeakVi = (text: string, id: string) => {
    storySessionRef.current += 1;
    setIsStoryPlaying(false);
    speakVietnamese(text, {
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId((prev) => (prev === id ? null : prev)),
      onError: () => setSpeakingId(null),
    });
  };

  const handleSpeakBilingual = (en: string, vi: string, id: string) => {
    storySessionRef.current += 1;
    setIsStoryPlaying(false);
    speakBilingual(en, vi, {
      enRate: speechRate,
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId((prev) => (prev === id ? null : prev)),
      onError: () => setSpeakingId(null),
    });
  };

  const goToVocab = (nextIdx: number) => {
    stopAllAudio();
    const bounded = Math.max(0, Math.min(lesson.vocabCards.length - 1, nextIdx));
    setVocabIndex(bounded);
    setVisitedVocab((prev) => (prev.includes(bounded) ? prev : [...prev, bounded]));
  };

  const playStoryFrom = (startIdx: number) => {
    const sid = ++storySessionRef.current;
    setIsStoryPlaying(true);

    const steps: SpeechStep[] = [];
    const stepLineMap: number[] = [];

    for (let i = startIdx; i < lesson.storyLines.length; i++) {
      const line = lesson.storyLines[i];
      steps.push({ lang: "en", text: line.en, rate: speechRate });
      stepLineMap.push(i);
      if (storyBilingual) {
        steps.push({ lang: "vi", text: line.vi, rate: 0.94 });
        stepLineMap.push(i);
      }
    }

    speakSequence(steps, {
      onStepStart: (stepIdx) => {
        if (storySessionRef.current === sid) {
          setActiveStoryIndex(stepLineMap[stepIdx] ?? -1);
        }
      },
      onComplete: () => {
        if (storySessionRef.current === sid) {
          setIsStoryPlaying(false);
          setActiveStoryIndex(-1);
        }
      },
      onError: () => {
        if (storySessionRef.current === sid) {
          setIsStoryPlaying(false);
          setActiveStoryIndex(-1);
        }
      },
    });
  };

  const handleSelectQuizOption = (label: string) => {
    if (!currentQuiz || selectedOpt !== null) return;
    setSelectedOpt(label);
    const isCorrect = label === currentQuiz.correctLabel;
    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      speakBilingual(currentQuiz.correctLabel, currentQuiz.praiseVi, {
        enRate: 0.85,
      });
    } else {
      speakVietnamese(
        `Chưa đúng rồi bé ơi! Đáp án đúng là ${currentQuiz.correctLabel}. ${currentQuiz.praiseVi}`
      );
    }
  };

  const handleNextQuiz = () => {
    stopAllAudio();
    if (quizIndex + 1 < lesson.quiz.length) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOpt(null);
    } else {
      const ratio =
        lesson.quiz.length > 0 ? correctCount / lesson.quiz.length : 1;
      const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1;
      const score = Math.round(ratio * 100);
      const alreadyCompleted = progress.completedSlugs.includes(lesson.slug);
      setEarnedStars(stars);
      recordLessonStars(lesson.slug, stars, {
        score,
        isReview: alreadyCompleted,
      });
      setGameFinished(true);
      speakVietnamese(
        `Hoan hô! Bé giành được ${stars} trên 3 sao vàng. Bé thật là xuất sắc!`
      );
    }
  };

  const handleRestartGame = () => {
    stopAllAudio();
    setQuizIndex(0);
    setSelectedOpt(null);
    setCorrectCount(0);
    setGameFinished(false);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-9 space-y-6">
      {/* Top Back Bar & Speed Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          onClick={stopAllAudio}
          className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Về lộ trình của bé
        </Link>

        {/* Speed Selector: Turtle Slow vs Bunny Normal */}
        <div className="inline-flex items-center gap-1 rounded-2xl border-2 border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => setSpeechRate(0.74)}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
              speechRate === 0.74
                ? "bg-emerald-500 text-white"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            🐢 Đọc chậm
          </button>
          <button
            type="button"
            onClick={() => setSpeechRate(0.92)}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
              speechRate === 0.92
                ? "bg-sky-500 text-white"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            🐇 Đọc thường
          </button>
        </div>
      </div>

      {/* Compact Lesson Header + Vietnamese Voice Intro */}
      <header className="rounded-[2rem] border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-amber-50 dark:bg-slate-800 border-2 border-amber-200 dark:border-slate-700 text-4xl">
            {lesson.iconEmoji}
          </div>
          <div className="space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-extrabold ${stageMeta.badgeClass}`}
              >
                {stageMeta.emoji} {stageMeta.label}
              </span>
              {lesson.aiGenerated && (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-3 py-0.5 text-xs font-black text-white">
                  <Sparkles className="h-3 w-3" />
                  Tạo bởi {lesson.aiSource === "gemini" ? "Gemini AI" : "Cô Thỏ AI"}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {lesson.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 flex-1">
                🐰 {lesson.aiTeacherIntro}
              </p>
              <button
                type="button"
                onClick={() => handleSpeakVi(lesson.aiTeacherIntro, "intro")}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-black transition-colors cursor-pointer ${
                  speakingId === "intro"
                    ? "border-amber-500 bg-amber-500 text-white"
                    : "border-amber-200 dark:border-slate-700 bg-amber-50 dark:bg-slate-800 text-amber-800 dark:text-amber-300 hover:bg-amber-100"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                🇻🇳 Nghe cô nói
              </button>
            </div>
          </div>
        </div>

        {/* 3 Big Step Tabs */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              stopAllAudio();
              setStep("cards");
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 py-3 px-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
              step === "cards"
                ? "bg-sky-500 border-sky-600 text-white shadow-xs"
                : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-sky-50"
            }`}
          >
            <Volume2 className="h-4 w-4 shrink-0" />
            <span>1. Học từng từ</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopAllAudio();
              setStep("story");
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 py-3 px-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
              step === "story"
                ? "bg-orange-500 border-orange-600 text-white shadow-xs"
                : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-orange-50"
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>2. Truyện kể</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopAllAudio();
              setStep("game");
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 py-3 px-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
              step === "game"
                ? "bg-emerald-500 border-emerald-600 text-white shadow-xs"
                : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-emerald-50"
            }`}
          >
            <Gamepad2 className="h-4 w-4 shrink-0" />
            <span>3. Săn sao ⭐</span>
          </button>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* STEP 1: SINGLE-FOCUS VOCABULARY (1 WORD — 1 GIANT ILLUSTRATION)      */}
      {/* ==================================================================== */}
      {step === "cards" && currentCard && (
        <section className="space-y-5">
          {/* Top Progress Dots */}
          <div className="flex items-center justify-between gap-3 px-1">
            <span className="rounded-full bg-sky-100 dark:bg-sky-950 px-3.5 py-1 text-xs font-black text-sky-800 dark:text-sky-300">
              Từ {vocabIndex + 1} / {lesson.vocabCards.length} • Tập trung 1 từ
            </span>
            <div className="flex items-center gap-1.5">
              {lesson.vocabCards.map((c, idx) => {
                const isActive = idx === vocabIndex;
                const isDone = visitedVocab.includes(idx);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Xem từ số ${idx + 1}: ${c.word}`}
                    onClick={() => goToVocab(idx)}
                    className={`h-3.5 rounded-full transition-all cursor-pointer ${
                      isActive
                        ? "w-9 bg-sky-500"
                        : isDone
                        ? "w-3.5 bg-emerald-400"
                        : "w-3.5 bg-slate-200 dark:bg-slate-700"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* SINGLE LARGE FOCUSED FLASHCARD */}
          <div
            className={`rounded-[2.25rem] border-2 border-b-4 p-6 sm:p-8 shadow-sm space-y-6 transition-all ${currentCard.cardBg} dark:bg-slate-900 dark:border-slate-700`}
          >
            {/* Giant 1-Picture Illustration Frame */}
            <button
              type="button"
              onClick={() =>
                handleSpeakBilingual(
                  currentCard.word,
                  currentCard.meaningVi,
                  `bi-${currentCard.id}`
                )
              }
              className={`relative w-full h-52 sm:h-60 rounded-[2rem] bg-white dark:bg-slate-950 border-2 border-white dark:border-slate-800 shadow-inner flex flex-col items-center justify-center gap-2 overflow-hidden transition-transform active:scale-[0.99] cursor-pointer ${
                speakingId === `bi-${currentCard.id}` ||
                speakingId === `en-${currentCard.id}`
                  ? "ring-4 ring-sky-400 scale-[1.01]"
                  : "hover:ring-4 hover:ring-amber-200"
              }`}
            >
              {/* Soft decorative storybook sky accents */}
              <span className="pointer-events-none absolute top-4 left-6 text-2xl opacity-35">
                ☁️
              </span>
              <span className="pointer-events-none absolute top-5 right-7 text-xl opacity-45">
                ✨
              </span>
              <span className="pointer-events-none absolute bottom-4 right-6 text-2xl opacity-35">
                🌟
              </span>

              <span
                role="img"
                aria-label={currentCard.meaningVi}
                className="text-[104px] sm:text-[124px] leading-none select-none drop-shadow-sm"
              >
                {currentCard.emoji}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 dark:bg-sky-950 px-3 py-0.5 text-[11px] font-extrabold text-sky-700 dark:text-sky-300">
                <Volume2 className="h-3.5 w-3.5" />
                Chạm vào hình để nghe Anh – Việt
              </span>
            </button>

            {/* Word & Vietnamese Meaning (Centered, Large, Uncluttered) */}
            <div className="text-center space-y-1.5">
              <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white">
                {currentCard.word}
              </h2>
              {lesson.stage !== "preschool" && (
                <p className="font-mono text-sm font-bold text-slate-500 dark:text-slate-400">
                  {currentCard.ipa}
                </p>
              )}
              <p className="text-2xl sm:text-3xl font-black text-orange-600 dark:text-orange-400 pt-1">
                {currentCard.meaningVi}
              </p>
            </div>

            {/* 3 Big Kid-Friendly Audio Buttons (EN / VI / Bilingual) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  handleSpeakEn(currentCard.word, `en-${currentCard.id}`)
                }
                className={`inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-3.5 text-sm font-black transition-all active:translate-y-0.5 cursor-pointer ${
                  speakingId === `en-${currentCard.id}`
                    ? "bg-sky-600 border-sky-800 text-white ring-4 ring-sky-200"
                    : "bg-sky-500 border-sky-700 text-white hover:bg-sky-600"
                }`}
              >
                <Volume2 className="h-5 w-5" />
                <span>🔊 Tiếng Anh</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSpeakVi(
                    `${currentCard.meaningVi}. ${currentCard.exampleVi}`,
                    `vi-${currentCard.id}`
                  )
                }
                className={`inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-3.5 text-sm font-black transition-all active:translate-y-0.5 cursor-pointer ${
                  speakingId === `vi-${currentCard.id}`
                    ? "bg-amber-600 border-amber-800 text-white ring-4 ring-amber-200"
                    : "bg-amber-500 border-amber-700 text-white hover:bg-amber-600"
                }`}
              >
                <Volume2 className="h-5 w-5" />
                <span>🇻🇳 Tiếng Việt</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSpeakBilingual(
                    currentCard.word,
                    currentCard.meaningVi,
                    `bi-${currentCard.id}`
                  )
                }
                className={`inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-3.5 text-sm font-black transition-all active:translate-y-0.5 cursor-pointer ${
                  speakingId === `bi-${currentCard.id}`
                    ? "bg-emerald-600 border-emerald-800 text-white ring-4 ring-emerald-200"
                    : "bg-emerald-500 border-emerald-700 text-white hover:bg-emerald-600"
                }`}
              >
                <Headphones className="h-5 w-5" />
                <span>🎧 Anh → Việt</span>
              </button>
            </div>

            {/* Single Clean Example Sentence Strip */}
            <div className="rounded-2xl bg-white/95 dark:bg-slate-950/90 border border-amber-100 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  &ldquo;{currentCard.exampleEn}&rdquo;
                </p>
                <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400">
                  👉 {currentCard.exampleVi}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakEn(currentCard.exampleEn, `ex-en-${currentCard.id}`)
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-sky-100 dark:bg-sky-950 px-3 py-2 text-xs font-black text-sky-800 dark:text-sky-300 hover:bg-sky-200 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Câu Anh
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakVi(currentCard.exampleVi, `ex-vi-${currentCard.id}`)
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-100 dark:bg-amber-950 px-3 py-2 text-xs font-black text-amber-800 dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Câu Việt
                </button>
              </div>
            </div>
          </div>

          {/* Big Prev / Next Card Controls */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={vocabIndex === 0}
              onClick={() => goToVocab(vocabIndex - 1)}
              className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3.5 text-sm font-black text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Từ trước</span>
            </button>

            {vocabIndex + 1 < lesson.vocabCards.length ? (
              <button
                type="button"
                onClick={() => goToVocab(vocabIndex + 1)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-7 py-3.5 text-base font-black text-white hover:bg-sky-600 active:translate-y-0.5 cursor-pointer"
              >
                <span>Từ tiếp theo</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  stopAllAudio();
                  setStep("story");
                }}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 border-b-4 border-orange-700 px-7 py-3.5 text-base font-black text-white hover:bg-orange-600 active:translate-y-0.5 cursor-pointer"
              >
                <span>Sang Truyện kể song ngữ 📖</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* STEP 2: BILINGUAL MINI STORY WITH EN + VI VOICE                      */}
      {/* ==================================================================== */}
      {step === "story" && (
        <section className="rounded-[2rem] border-2 border-orange-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                📖 Truyện kể song ngữ
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                Bấm Phát để nghe kể từng câu Tiếng Anh kèm lời dịch Tiếng Việt
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStoryBilingual((prev) => !prev)}
                className={`rounded-2xl border-2 px-3.5 py-2 text-xs font-extrabold cursor-pointer ${
                  storyBilingual
                    ? "border-amber-300 bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                }`}
              >
                {storyBilingual ? "🇻🇳 Đọc kèm tiếng Việt: BẬT" : "Chỉ đọc tiếng Anh"}
              </button>

              <button
                type="button"
                onClick={() =>
                  isStoryPlaying ? stopAllAudio() : playStoryFrom(0)
                }
                className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 border-b-4 border-orange-700 px-5 py-2.5 text-sm font-black text-white hover:bg-orange-600 active:translate-y-0.5 cursor-pointer"
              >
                {isStoryPlaying ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Tạm dừng
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Nghe kể chuyện
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {lesson.storyLines.map((line, idx) => {
              const active = activeStoryIndex === idx;
              return (
                <div
                  key={line.id}
                  className={`flex flex-col sm:flex-row sm:items-center gap-3.5 rounded-3xl border-2 p-4 sm:p-5 transition-all ${
                    active
                      ? "border-orange-400 bg-orange-50 dark:bg-orange-950/40 ring-4 ring-orange-100 dark:ring-orange-950"
                      : "border-amber-100 dark:border-slate-800 bg-amber-50/40 dark:bg-slate-950/40"
                  }`}
                >
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-slate-900 border-2 border-amber-100 dark:border-slate-800 text-2xl">
                      {line.emoji}
                    </div>
                    <div className="space-y-1 flex-1 min-w-0">
                      <span className="text-xs font-black text-orange-600 dark:text-orange-400">
                        {line.speaker}
                      </span>
                      <p className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                        {line.en}
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                        {line.vi}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSpeakEn(line.en, `st-en-${line.id}`)}
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-100 dark:bg-sky-950 px-3 py-2 text-xs font-black text-sky-800 dark:text-sky-300 hover:bg-sky-200 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Anh
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSpeakVi(line.vi, `st-vi-${line.id}`)}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-100 dark:bg-amber-950 px-3 py-2 text-xs font-black text-amber-800 dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Việt
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setStep("game");
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-7 py-3.5 text-base font-black text-white hover:bg-emerald-600 active:translate-y-0.5 cursor-pointer"
            >
              <span>Chơi trò chơi săn Sao vàng! ⭐</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* STEP 3: STAR-HUNTING MINI GAME (WITH VIETNAMESE VOICE PROMPTS)       */}
      {/* ==================================================================== */}
      {step === "game" && (
        <section className="rounded-[2rem] border-2 border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs">
          {gameFinished ? (
            <div className="text-center space-y-6 py-4">
              <div className="flex justify-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-14 w-14 transition-transform ${
                      n <= earnedStars
                        ? "fill-amber-400 text-amber-500 scale-110"
                        : "text-slate-200 dark:text-slate-700"
                    }`}
                  />
                ))}
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                  Hoan hô! Bé giành được {earnedStars}/3 Sao vàng! 🎉
                </h2>
                <p className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                  Bé trả lời đúng {correctCount}/{lesson.quiz.length} câu hỏi.
                  Thật là xuất sắc!
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleRestartGame}
                  className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  Chơi lại lần nữa
                </button>
                <Link
                  href="/ai-studio"
                  className="inline-flex items-center gap-2 rounded-2xl bg-violet-500 border-b-4 border-violet-700 px-5 py-3 text-sm font-black text-white hover:bg-violet-600"
                >
                  <Wand2 className="h-4 w-4" />
                  Tạo bài học AI ✨
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3 text-sm font-black text-white hover:bg-sky-600"
                >
                  Về lộ trình của bé →
                </Link>
              </div>
            </div>
          ) : currentQuiz ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-100 dark:bg-emerald-950 px-3.5 py-1 text-xs font-black text-emerald-800 dark:text-emerald-300">
                  Câu hỏi {quizIndex + 1} / {lesson.quiz.length}
                </span>
                <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
                  ⭐ Đúng: {correctCount}
                </span>
              </div>

              <div className="text-center space-y-4">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  {currentQuiz.promptVi}
                </h2>

                {currentQuiz.visualEmoji && (
                  <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-3xl bg-amber-50 dark:bg-slate-800 border-2 border-amber-200 dark:border-slate-700 text-7xl shadow-xs">
                    {currentQuiz.visualEmoji}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleSpeakVi(currentQuiz.promptVi, `qv-${currentQuiz.id}`)
                    }
                    className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-300 bg-amber-50 dark:bg-amber-950 px-4 py-2.5 text-xs sm:text-sm font-black text-amber-800 dark:text-amber-300 hover:bg-amber-100 cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                    🇻🇳 Nghe câu hỏi
                  </button>

                  {currentQuiz.audioText && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSpeakEn(
                          currentQuiz.audioText!,
                          `qe-${currentQuiz.id}`
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2.5 text-sm sm:text-base font-black text-white hover:bg-sky-600 active:translate-y-0.5 cursor-pointer"
                    >
                      <Volume2 className="h-5 w-5" />
                      <span>🔊 Nghe từ tiếng Anh</span>
                    </button>
                  )}
                </div>
              </div>

              <div
                className={`grid gap-3 sm:gap-4 ${
                  focusedQuizOptions.length === 3
                    ? "grid-cols-1 sm:grid-cols-3"
                    : "grid-cols-2"
                }`}
              >
                {focusedQuizOptions.map((opt) => {
                  const isPicked = selectedOpt === opt.label;
                  const isRight = opt.label === currentQuiz.correctLabel;
                  let cls =
                    "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-sky-400 hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white";
                  if (selectedOpt !== null) {
                    if (isRight) {
                      cls =
                        "border-emerald-500 bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 ring-4 ring-emerald-200";
                    } else if (isPicked && !isRight) {
                      cls =
                        "border-rose-400 bg-rose-100 dark:bg-rose-950 text-rose-900 dark:text-rose-200";
                    } else {
                      cls =
                        "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 opacity-45";
                    }
                  }

                  return (
                    <button
                      key={opt.label}
                      type="button"
                      disabled={selectedOpt !== null}
                      onClick={() => handleSelectQuizOption(opt.label)}
                      className={`flex flex-col items-center justify-center gap-2 rounded-3xl border-2 border-b-4 p-5 text-center transition-all ${
                        selectedOpt === null
                          ? "cursor-pointer active:translate-y-0.5"
                          : "cursor-default"
                      } ${cls}`}
                    >
                      {opt.emoji && (
                        <span className="text-5xl sm:text-6xl">{opt.emoji}</span>
                      )}
                      <span className="text-lg sm:text-xl font-black">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border-2 border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4">
                  <div className="flex items-center gap-2.5 text-sm sm:text-base font-extrabold text-slate-800 dark:text-slate-100">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    <span>
                      {selectedOpt === currentQuiz.correctLabel
                        ? currentQuiz.praiseVi
                        : `Đáp án đúng là "${currentQuiz.correctLabel}" nhé! ${currentQuiz.praiseVi}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextQuiz}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-5 py-2.5 text-sm font-black text-white hover:bg-emerald-600 cursor-pointer"
                  >
                    <span>
                      {quizIndex + 1 < lesson.quiz.length
                        ? "Câu tiếp theo"
                        : "Nhận Sao vàng ⭐"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
