"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Star,
  Volume2,
  Wand2,
} from "lucide-react";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import { speakEnglish, stopSpeaking } from "@/lib/speech";
import { KID_STAGE_META, type KidLesson } from "@/types/kids";

interface KidLessonPlayerProps {
  slug: string;
  staticLesson: KidLesson | null;
}

export function KidLessonPlayer({ slug, staticLesson }: KidLessonPlayerProps) {
  const { progress, isReady, recordLessonStars } = useKidsProgress();

  const lesson: KidLesson | null =
    staticLesson ??
    (isReady ? progress.aiLessons.find((l) => l.slug === slug) ?? null : null);

  const [step, setStep] = useState<"cards" | "story" | "game">("cards");
  const [speechRate, setSpeechRate] = useState<0.74 | 0.95>(0.74);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Story playback
  const [isStoryPlaying, setIsStoryPlaying] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState(-1);
  const storySessionRef = useRef(0);

  // Game quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [gameFinished, setGameFinished] = useState(false);
  const [earnedStars, setEarnedStars] = useState(0);

  const stopAllAudio = useCallback(() => {
    storySessionRef.current += 1;
    stopSpeaking();
    setIsStoryPlaying(false);
    setSpeakingId(null);
  }, []);

  useEffect(() => {
    return () => {
      storySessionRef.current += 1;
      stopSpeaking();
    };
  }, []);

  if (!lesson) {
    if (!isReady) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-slate-500 font-bold">
          Đang mở bài học vui của bé...
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <div className="text-5xl">🐰</div>
        <h1 className="text-2xl font-black text-slate-900">
          Không tìm thấy bài học này rồi!
        </h1>
        <p className="text-sm font-semibold text-slate-600">
          Bé hãy quay về trang chủ chọn bài học khác hoặc nhờ Cô Thỏ AI tạo bài
          mới nhé.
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
  const currentQuiz = lesson.quiz[quizIndex];

  const handleSpeak = (text: string, id: string, customRate?: number) => {
    storySessionRef.current += 1;
    setIsStoryPlaying(false);
    speakEnglish(text, {
      rate: customRate ?? speechRate,
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId((prev) => (prev === id ? null : prev)),
      onError: () => setSpeakingId(null),
    });
  };

  const playStoryFrom = (startIdx: number) => {
    const sid = ++storySessionRef.current;
    setIsStoryPlaying(true);

    const speakNext = (idx: number) => {
      if (storySessionRef.current !== sid) return;
      if (idx >= lesson.storyLines.length) {
        setIsStoryPlaying(false);
        setActiveStoryIndex(-1);
        return;
      }
      setActiveStoryIndex(idx);
      speakEnglish(lesson.storyLines[idx].en, {
        rate: speechRate,
        onEnd: () => {
          if (storySessionRef.current === sid) {
            speakNext(idx + 1);
          }
        },
        onError: () => {
          if (storySessionRef.current === sid) {
            setIsStoryPlaying(false);
          }
        },
      });
    };

    speakNext(startIdx);
  };

  const handleSelectQuizOption = (label: string) => {
    if (!currentQuiz || selectedOpt !== null) return;
    setSelectedOpt(label);
    const isCorrect = label === currentQuiz.correctLabel;
    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      speakEnglish(currentQuiz.correctLabel, { rate: 0.85 });
    }
  };

  const handleNextQuiz = () => {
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
    }
  };

  const handleRestartGame = () => {
    setQuizIndex(0);
    setSelectedOpt(null);
    setCorrectCount(0);
    setGameFinished(false);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-6 sm:py-9 space-y-7">
      {/* Top Back Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          onClick={stopAllAudio}
          className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-200 bg-white px-4 py-2 text-sm font-extrabold text-slate-700 hover:bg-amber-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Kho bài học
        </Link>

        {/* Speed Selector: Turtle Slow vs Bunny Normal */}
        <div className="inline-flex items-center gap-1 rounded-2xl border-2 border-sky-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setSpeechRate(0.74)}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
              speechRate === 0.74
                ? "bg-emerald-500 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            🐢 Đọc chậm
          </button>
          <button
            type="button"
            onClick={() => setSpeechRate(0.95)}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
              speechRate === 0.95
                ? "bg-sky-500 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            🐇 Đọc thường
          </button>
        </div>
      </div>

      {/* Lesson Hero Banner */}
      <header className="rounded-[2rem] border-2 border-amber-200 bg-white p-6 sm:p-7 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex h-18 w-18 shrink-0 items-center justify-center rounded-3xl bg-amber-50 border-2 border-amber-200 text-5xl">
            {lesson.iconEmoji}
          </div>
          <div className="space-y-1.5">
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
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              {lesson.title}
            </h1>
            <p className="text-sm font-semibold text-slate-600">
              🐰 {lesson.aiTeacherIntro}
            </p>
          </div>
        </div>

        {/* 3 Big Step Tabs */}
        <div className="grid grid-cols-3 gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              stopAllAudio();
              setStep("cards");
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 py-3 px-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
              step === "cards"
                ? "bg-sky-500 border-sky-600 text-white shadow-xs"
                : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-sky-50"
            }`}
          >
            <Volume2 className="h-4 w-4 shrink-0" />
            <span>1. Thẻ hình</span>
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
                : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-orange-50"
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
                : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-emerald-50"
            }`}
          >
            <Gamepad2 className="h-4 w-4 shrink-0" />
            <span>3. Săn sao ⭐</span>
          </button>
        </div>
      </header>

      {/* STEP 1: PICTURE VOCAB CARDS */}
      {step === "cards" && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {lesson.vocabCards.map((card) => {
              const isWordSpeaking = speakingId === `w-${card.id}`;
              const isExSpeaking = speakingId === `e-${card.id}`;
              return (
                <div
                  key={card.id}
                  onClick={() => handleSpeak(card.word, `w-${card.id}`)}
                  className={`rounded-3xl border-2 border-b-4 p-5 transition-all cursor-pointer hover:-translate-y-0.5 ${card.cardBg} ${
                    isWordSpeaking ? "ring-4 ring-sky-300 scale-[1.01]" : ""
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white border-2 border-white shadow-xs text-5xl">
                      {card.emoji}
                    </div>
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 truncate">
                          {card.word}
                        </h2>
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                            isWordSpeaking
                              ? "bg-sky-600 text-white"
                              : "bg-white text-sky-600 shadow-xs"
                          }`}
                        >
                          <Volume2 className="h-5 w-5" />
                        </span>
                      </div>
                      {lesson.stage !== "preschool" && (
                        <p className="font-mono text-xs font-bold text-slate-500">
                          {card.ipa}
                        </p>
                      )}
                      <p className="text-base font-extrabold text-orange-700">
                        {card.meaningVi}
                      </p>
                    </div>
                  </div>

                  {/* Example sentence */}
                  <div className="mt-4 rounded-2xl bg-white/90 p-3.5 flex items-start justify-between gap-2.5">
                    <div className="space-y-0.5 text-xs sm:text-sm">
                      <p className="font-extrabold text-slate-800">
                        &ldquo;{card.exampleEn}&rdquo;
                      </p>
                      <p className="font-semibold text-slate-500">
                        {card.exampleVi}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Nghe câu ví dụ của ${card.word}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSpeak(card.exampleEn, `e-${card.id}`);
                      }}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                        isExSpeaking
                          ? "bg-orange-500 text-white"
                          : "bg-amber-100 text-amber-800 hover:bg-amber-200"
                      }`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setStep("story");
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 border-b-4 border-orange-700 px-7 py-3.5 text-base font-black text-white hover:bg-orange-600 active:translate-y-0.5 cursor-pointer"
            >
              <span>Nghe truyện kể song ngữ nào! 📖</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 2: BILINGUAL MINI STORY */}
      {step === "story" && (
        <section className="rounded-[2rem] border-2 border-orange-200 bg-white p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                📖 Truyện kể ngắn song ngữ
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Bấm nút Phát để nghe kể cả câu chuyện hoặc chạm từng câu để nghe
                lại
              </p>
            </div>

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

          <div className="space-y-3">
            {lesson.storyLines.map((line, idx) => {
              const active = activeStoryIndex === idx;
              return (
                <div
                  key={line.id}
                  onClick={() => playStoryFrom(idx)}
                  className={`flex items-start gap-3.5 rounded-3xl border-2 p-4 sm:p-5 transition-all cursor-pointer ${
                    active
                      ? "border-orange-400 bg-orange-50 ring-4 ring-orange-100"
                      : "border-amber-100 bg-amber-50/40 hover:border-orange-300"
                  }`}
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white border-2 border-amber-100 text-2xl">
                    {line.emoji}
                  </div>
                  <div className="space-y-1 flex-1 min-w-0">
                    <span className="text-xs font-black text-orange-600">
                      {line.speaker}
                    </span>
                    <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                      {line.en}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-slate-600">
                      {line.vi}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-orange-600 shadow-xs">
                    <Volume2 className="h-4 w-4" />
                  </span>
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

      {/* STEP 3: STAR-HUNTING MINI GAME */}
      {step === "game" && (
        <section className="rounded-[2rem] border-2 border-emerald-200 bg-white p-6 sm:p-8 shadow-xs">
          {gameFinished ? (
            <div className="text-center space-y-6 py-4">
              <div className="flex justify-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-14 w-14 transition-transform ${
                      n <= earnedStars
                        ? "fill-amber-400 text-amber-500 scale-110"
                        : "text-slate-200"
                    }`}
                  />
                ))}
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                  Hoan hô! Bé giành được {earnedStars}/3 Sao vàng! 🎉
                </h2>
                <p className="text-base font-bold text-emerald-700">
                  Bé trả lời đúng {correctCount}/{lesson.quiz.length} câu hỏi.
                  Thật là xuất sắc!
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleRestartGame}
                  className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-5 py-3 text-sm font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  Chơi lại lần nữa
                </button>
                <Link
                  href="/ai-studio"
                  className="inline-flex items-center gap-2 rounded-2xl bg-violet-500 border-b-4 border-violet-700 px-5 py-3 text-sm font-black text-white hover:bg-violet-600"
                >
                  <Wand2 className="h-4 w-4" />
                  Tạo bài học mới bằng AI ✨
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3 text-sm font-black text-white hover:bg-sky-600"
                >
                  Chọn bài tiếp theo →
                </Link>
              </div>
            </div>
          ) : currentQuiz ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-black text-emerald-800">
                  Câu hỏi {quizIndex + 1} / {lesson.quiz.length}
                </span>
                <span className="text-xs font-extrabold text-amber-600">
                  ⭐ Đúng: {correctCount}
                </span>
              </div>

              <div className="text-center space-y-4">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                  {currentQuiz.promptVi}
                </h2>

                {currentQuiz.visualEmoji && (
                  <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-amber-50 border-2 border-amber-200 text-6xl">
                    {currentQuiz.visualEmoji}
                  </div>
                )}

                {currentQuiz.audioText && (
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        handleSpeak(currentQuiz.audioText!, `q-${currentQuiz.id}`)
                      }
                      className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-6 py-3 text-base font-black text-white hover:bg-sky-600 active:translate-y-0.5 cursor-pointer"
                    >
                      <Volume2 className="h-5 w-5" />
                      <span>Bấm để nghe 🔊</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {currentQuiz.options.map((opt) => {
                  const isPicked = selectedOpt === opt.label;
                  const isRight = opt.label === currentQuiz.correctLabel;
                  let cls =
                    "border-slate-200 bg-slate-50 hover:border-sky-400 hover:bg-sky-50 text-slate-900";
                  if (selectedOpt !== null) {
                    if (isRight) {
                      cls =
                        "border-emerald-500 bg-emerald-100 text-emerald-900 ring-4 ring-emerald-200";
                    } else if (isPicked && !isRight) {
                      cls =
                        "border-rose-400 bg-rose-100 text-rose-900";
                    } else {
                      cls = "border-slate-200 bg-slate-50 opacity-50";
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
                        <span className="text-4xl sm:text-5xl">{opt.emoji}</span>
                      )}
                      <span className="text-base sm:text-lg font-black">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border-2 border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-center gap-2.5 text-sm sm:text-base font-extrabold text-slate-800">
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
