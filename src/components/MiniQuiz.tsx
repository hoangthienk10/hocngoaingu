"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Home,
  Layers,
  RefreshCw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import { useLearningProgress } from "@/hooks/use-learning-progress";
import { isSpeechSupported, speakEnglish, stopSpeaking } from "@/lib/speech";
import { getTopicTheme } from "@/lib/topic-theme";
import type { VocabTopic, VocabWord } from "@/types/vocab";

interface MiniQuizProps {
  topic: VocabTopic;
  allWords: VocabWord[];
  onBackToFlashcards: () => void;
}

type QuizDirection = "en-to-vi" | "vi-to-en";

interface QuizOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

interface QuizQuestion {
  word: VocabWord;
  options: QuizOption[];
}

interface AnswerRecord {
  word: VocabWord;
  selectedOptionId: string;
  isCorrect: boolean;
}

const OPTION_LETTERS = ["A", "B", "C", "D"];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuizQuestions(
  topicWords: VocabWord[],
  allWords: VocabWord[],
  direction: QuizDirection
): QuizQuestion[] {
  const selectedWords = shuffleArray(topicWords).slice(0, 10);

  return selectedWords.map((target) => {
    const sameTopicPool = shuffleArray(
      topicWords.filter((w) => w.id !== target.id)
    );
    const fallbackPool = shuffleArray(
      allWords.filter(
        (w) =>
          w.id !== target.id && !sameTopicPool.some((item) => item.id === w.id)
      )
    );

    const distractors = [...sameTopicPool, ...fallbackPool].slice(0, 3);
    const rawOptions: QuizOption[] = [
      {
        id: target.id,
        label: direction === "en-to-vi" ? target.meaning : target.word,
        isCorrect: true,
      },
      ...distractors.map((item) => ({
        id: item.id,
        label: direction === "en-to-vi" ? item.meaning : item.word,
        isCorrect: false,
      })),
    ];

    return {
      word: target,
      options: shuffleArray(rawOptions),
    };
  });
}

export function MiniQuiz({
  topic,
  allWords,
  onBackToFlashcards,
}: MiniQuizProps) {
  const theme = getTopicTheme(topic.color);
  const { recordQuizResult, getTopicStats, setWordLearned } =
    useLearningProgress();
  const topicStats = getTopicStats(topic);

  const [direction, setDirection] = useState<QuizDirection>("en-to-vi");
  const [attemptKey, setAttemptKey] = useState(0);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [isFinished, setIsFinished] = useState(false);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    const generated = buildQuizQuestions(topic.words, allWords, direction);
    setQuestions(generated);
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setAnswers([]);
    setIsFinished(false);
    setIsNewRecord(false);
  }, [topic.words, allWords, direction, attemptKey]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const currentQuestion = questions[currentIndex];
  const score = answers.filter((a) => a.isCorrect).length;

  const handleSpeak = useCallback((text: string, id: string) => {
    if (!isSpeechSupported()) return;
    speakEnglish(text, {
      rate: 0.95,
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId((prev) => (prev === id ? null : prev)),
      onError: () => setSpeakingId((prev) => (prev === id ? null : prev)),
    });
  }, []);

  const handleSelectOption = useCallback(
    (option: QuizOption) => {
      if (!currentQuestion || selectedOptionId !== null) return;
      setSelectedOptionId(option.id);
      setAnswers((prev) => [
        ...prev,
        {
          word: currentQuestion.word,
          selectedOptionId: option.id,
          isCorrect: option.isCorrect,
        },
      ]);
    },
    [currentQuestion, selectedOptionId]
  );

  const handleNext = useCallback(() => {
    if (selectedOptionId === null) return;
    stopSpeaking();
    setSpeakingId(null);

    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionId(null);
    } else {
      const finalScore = answers.filter((a) => a.isCorrect).length;
      const result = recordQuizResult(topic.id, finalScore, questions.length);
      setIsNewRecord(result.isNewRecord);
      setIsFinished(true);
    }
  }, [
    answers,
    currentIndex,
    questions.length,
    recordQuizResult,
    selectedOptionId,
    topic.id,
  ]);

  const handleRestart = () => {
    stopSpeaking();
    setAttemptKey((prev) => prev + 1);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isFinished || !currentQuestion) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (selectedOptionId === null) {
        const idx = ["1", "2", "3", "4"].indexOf(event.key);
        if (idx !== -1 && currentQuestion.options[idx]) {
          event.preventDefault();
          handleSelectOption(currentQuestion.options[idx]);
        }
      } else if (event.key === "Enter" || event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    currentQuestion,
    handleNext,
    handleSelectOption,
    isFinished,
    selectedOptionId,
  ]);

  if (questions.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500">
        Đang tạo câu hỏi Mini Quiz...
      </div>
    );
  }

  // RESULT SCREEN
  if (isFinished) {
    const total = questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    const missedAnswers = answers.filter((a) => !a.isCorrect);

    const feedback =
      percentage >= 90
        ? {
            title: "Xuất sắc! Trí nhớ siêu đỉnh!",
            subtitle:
              "Bạn đã nắm vững gần như toàn bộ từ vựng trong chủ đề này.",
            accent: "text-emerald-600",
          }
        : percentage >= 70
        ? {
            title: "Làm rất tốt!",
            subtitle:
              "Bạn đã thuộc phần lớn từ vựng. Ôn nhanh vài từ còn nhầm để đạt 100% nhé.",
            accent: "text-indigo-600",
          }
        : {
            title: "Khởi đầu tốt, cố gắng thêm nhé!",
            subtitle:
              "Hãy ôn lại Flashcard các từ chưa nhớ rồi làm lại Mini Quiz ngay.",
            accent: "text-amber-600",
          };

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-10 text-center shadow-sm space-y-6">
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
              <Trophy className="h-8 w-8" />
            </div>

            {isNewRecord && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1 text-xs font-bold text-amber-700">
                <Sparkles className="h-3.5 w-3.5" />
                Kỷ lục mới đã được lưu!
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {feedback.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              {feedback.subtitle}
            </p>
          </div>

          {/* Score Cards */}
          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Điểm số</p>
              <p className={`mt-1 text-2xl font-extrabold ${feedback.accent}`}>
                {score}/{total}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Chính xác</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {percentage}%
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Điểm cao nhất</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">
                {topicStats.bestScore}/{topicStats.bestTotal || total}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleRestart}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-sm transition-all cursor-pointer ${theme.primaryButton}`}
            >
              <RefreshCw className="h-4 w-4" />
              Làm lại Mini Quiz
            </button>
            <button
              type="button"
              onClick={onBackToFlashcards}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Layers className="h-4 w-4" />
              Ôn lại Flashcard
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Home className="h-4 w-4" />
              Trang chủ
            </Link>
          </div>
        </div>

        {/* Missed Words Review */}
        {missedAnswers.length > 0 && (
          <div className="rounded-3xl border border-rose-200/80 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">
                Các từ cần ôn lại ({missedAnswers.length})
              </h3>
              <span className="text-xs font-medium text-rose-600">
                Nhấn loa để nghe lại phát âm
              </span>
            </div>

            <div className="space-y-2.5">
              {missedAnswers.map(({ word }) => (
                <div
                  key={word.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">
                        {word.word}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {word.phonetic}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-emerald-700">
                      {word.meaning}
                    </p>
                    <p className="text-xs text-slate-500 italic">
                      {word.exampleEn}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSpeak(word.word, `miss-${word.id}`)}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                        speakingId === `miss-${word.id}`
                          ? "bg-indigo-600 text-white"
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                      }`}
                      aria-label={`Phát âm ${word.word}`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setWordLearned(topic.id, word.id, false)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Đưa vào mục ôn
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ACTIVE QUIZ SCREEN
  const progressPercent = Math.round(
    ((currentIndex + (selectedOptionId ? 1 : 0)) / questions.length) * 100
  );
  const currentOptionSelected = currentQuestion.options.find(
    (o) => o.id === selectedOptionId
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setDirection("en-to-vi")}
            className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              direction === "en-to-vi"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Anh → Việt
          </button>
          <button
            type="button"
            onClick={() => setDirection("vi-to-en")}
            className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              direction === "vi-to-en"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Việt → Anh
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs sm:text-sm font-bold">
          <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 text-emerald-700">
            <Award className="h-4 w-4" />
            Đúng: {score}
          </span>
          <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-slate-700 tabular-nums">
            Câu {currentIndex + 1} / {questions.length}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
        <div
          className={`h-full rounded-full transition-all duration-300 ${theme.progressBar}`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {direction === "en-to-vi"
              ? "Chọn nghĩa tiếng Việt đúng cho từ sau"
              : "Chọn từ tiếng Anh tương ứng với nghĩa sau"}
          </p>

          {direction === "en-to-vi" ? (
            <div className="space-y-2">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                {currentQuestion.word.word}
              </h2>
              <div className="flex items-center justify-center gap-2.5">
                <span className="font-mono text-sm sm:text-base text-slate-500">
                  {currentQuestion.word.phonetic}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(
                      currentQuestion.word.word,
                      `quiz-${currentQuestion.word.id}`
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    speakingId === `quiz-${currentQuestion.word.id}`
                      ? "bg-indigo-600 text-white"
                      : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Nghe</span>
                </button>
              </div>
            </div>
          ) : (
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug max-w-lg mx-auto">
              &ldquo;{currentQuestion.word.meaning}&rdquo;
            </h2>
          )}
        </div>

        {/* 4 Answer Options */}
        <div className="grid grid-cols-1 gap-3 pt-2">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = selectedOptionId === option.id;
            const isAnswered = selectedOptionId !== null;

            let optionClasses =
              "border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40";
            let badgeClasses = "bg-slate-100 text-slate-600";

            if (isAnswered) {
              if (option.isCorrect) {
                optionClasses =
                  "border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-200/70";
                badgeClasses = "bg-emerald-600 text-white";
              } else if (isSelected && !option.isCorrect) {
                optionClasses =
                  "border-rose-400 bg-rose-50 text-rose-950 ring-2 ring-rose-200/70";
                badgeClasses = "bg-rose-600 text-white";
              } else {
                optionClasses =
                  "border-slate-200/70 bg-slate-50/60 text-slate-400 opacity-75";
                badgeClasses = "bg-slate-100 text-slate-400";
              }
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelectOption(option)}
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
                  isAnswered ? "cursor-default" : "cursor-pointer"
                } ${optionClasses}`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${badgeClasses}`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="text-sm sm:text-base font-semibold leading-snug">
                    {option.label}
                  </span>
                </div>

                {isAnswered && option.isCorrect && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                )}
                {isAnswered && isSelected && !option.isCorrect && (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                )}
              </button>
            );
          })}
        </div>

        {/* Instant Feedback & Next Button */}
        {selectedOptionId !== null && (
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <div
              className={`rounded-2xl p-4 text-sm ${
                currentOptionSelected?.isCorrect
                  ? "bg-emerald-50/80 border border-emerald-200/80 text-emerald-900"
                  : "bg-rose-50/80 border border-rose-200/80 text-rose-900"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <p className="font-bold">
                  {currentOptionSelected?.isCorrect
                    ? "Chính xác!"
                    : `Chưa đúng — Đáp án đúng: ${
                        direction === "en-to-vi"
                          ? currentQuestion.word.meaning
                          : currentQuestion.word.word
                      }`}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(
                      currentQuestion.word.exampleEn,
                      `fb-${currentQuestion.word.id}`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Nghe ví dụ
                </button>
              </div>
              <p className="text-xs sm:text-sm opacity-90">
                <span className="font-semibold">Ví dụ:</span>{" "}
                {currentQuestion.word.exampleEn} —{" "}
                <span className="italic">{currentQuestion.word.exampleVi}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm sm:text-base font-bold shadow-sm transition-all cursor-pointer ${theme.primaryButton}`}
            >
              <span>
                {currentIndex < questions.length - 1
                  ? "Câu tiếp theo"
                  : "Xem kết quả Mini Quiz"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <p className="hidden sm:block text-center text-xs text-slate-400">
        Phím tắt: <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600">1</kbd>–<kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600">4</kbd> chọn đáp án •{" "}
        <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600">Enter</kbd> câu tiếp theo
      </p>
    </div>
  );
}
