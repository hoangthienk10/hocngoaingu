"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Brain,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Gauge,
  RotateCw,
  Shuffle,
  Sparkles,
  Volume2,
} from "lucide-react";
import { useLearningProgress } from "@/hooks/use-learning-progress";
import { isSpeechSupported, speakEnglish, stopSpeaking } from "@/lib/speech";
import { getTopicTheme } from "@/lib/topic-theme";
import type { VocabTopic, VocabWord } from "@/types/vocab";

interface FlashcardDeckProps {
  topic: VocabTopic;
  onStartQuiz: () => void;
}

type DeckFilter = "all" | "unlearned";

function shuffleWords(items: VocabWord[]): VocabWord[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function FlashcardDeck({ topic, onStartQuiz }: FlashcardDeckProps) {
  const theme = getTopicTheme(topic.color);
  const { isHydrated, getTopicStats, toggleWordLearned } = useLearningProgress();
  const stats = getTopicStats(topic);
  const learnedSet = useMemo(() => new Set(stats.learnedIds), [stats.learnedIds]);

  const [filter, setFilter] = useState<DeckFilter>("all");
  const [orderedWords, setOrderedWords] = useState<VocabWord[]>(topic.words);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const cardTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOrderedWords(topic.words);
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [topic]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const visibleWords = useMemo(() => {
    if (filter === "unlearned") {
      return orderedWords.filter((word) => !learnedSet.has(word.id));
    }
    return orderedWords;
  }, [filter, orderedWords, learnedSet]);

  const safeIndex =
    visibleWords.length > 0 ? Math.min(currentIndex, visibleWords.length - 1) : 0;
  const currentWord = visibleWords[safeIndex];
  const isCurrentLearned = currentWord ? learnedSet.has(currentWord.id) : false;

  const handleSpeak = useCallback(
    (text: string, key: string, rate = 0.95) => {
      if (!isSpeechSupported()) {
        setSpeechNotice(
          "Trình duyệt của bạn chưa hỗ trợ Web Speech API để phát âm."
        );
        return;
      }
      setSpeechNotice(null);
      speakEnglish(text, {
        rate,
        onStart: () => setSpeakingKey(key),
        onEnd: () => setSpeakingKey((prev) => (prev === key ? null : prev)),
        onError: () => setSpeakingKey((prev) => (prev === key ? null : prev)),
      });
    },
    []
  );

  const goPrev = useCallback(() => {
    if (visibleWords.length <= 1) return;
    stopSpeaking();
    setSpeakingKey(null);
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : visibleWords.length - 1));
  }, [visibleWords.length]);

  const goNext = useCallback(() => {
    if (visibleWords.length <= 1) return;
    stopSpeaking();
    setSpeakingKey(null);
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev < visibleWords.length - 1 ? prev + 1 : 0));
  }, [visibleWords.length]);

  const handleShuffle = () => {
    stopSpeaking();
    setSpeakingKey(null);
    setOrderedWords((prev) => shuffleWords(prev));
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleFilterChange = (nextFilter: DeckFilter) => {
    stopSpeaking();
    setSpeakingKey(null);
    setFilter(nextFilter);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const jumpToWord = (wordId: string) => {
    stopSpeaking();
    setSpeakingKey(null);
    setFilter("all");
    const targetIdx = orderedWords.findIndex((w) => w.id === wordId);
    if (targetIdx !== -1) {
      setCurrentIndex(targetIdx);
      setIsFlipped(false);
      cardTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        !currentWord
      ) {
        return;
      }
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (event.code === "Space") {
        if (tag === "BUTTON") return;
        event.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key.toLowerCase() === "s") {
        event.preventDefault();
        handleSpeak(currentWord.word, `word-${currentWord.id}`, 0.95);
      } else if (event.key.toLowerCase() === "m") {
        event.preventDefault();
        toggleWordLearned(topic.id, currentWord.id);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentWord, goNext, goPrev, handleSpeak, toggleWordLearned, topic.id]);

  const unlearnedCount = Math.max(0, topic.words.length - stats.learnedCount);
  const deckProgress =
    visibleWords.length > 0
      ? Math.round(((safeIndex + 1) / visibleWords.length) * 100)
      : 100;

  return (
    <div ref={cardTopRef} className="space-y-8 scroll-mt-24">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => handleFilterChange("all")}
            className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              filter === "all"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Tất cả ({topic.words.length})
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange("unlearned")}
            className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              filter === "unlearned"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Chưa thuộc ({isHydrated ? unlearnedCount : topic.words.length})
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
          >
            <Shuffle className="h-4 w-4 text-slate-500" />
            <span>Trộn thẻ</span>
          </button>

          {visibleWords.length > 0 && (
            <span className="rounded-xl bg-slate-100 px-3 py-2 text-xs sm:text-sm font-bold text-slate-700 tabular-nums">
              {safeIndex + 1} / {visibleWords.length}
            </span>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      {visibleWords.length > 0 && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
          <div
            className={`h-full rounded-full transition-all duration-300 ${theme.progressBar}`}
            style={{ width: `${deckProgress}%` }}
          />
        </div>
      )}

      {speechNotice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {speechNotice}
        </div>
      )}

      {/* Main Flashcard or Completed Empty State */}
      {!currentWord ? (
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 sm:p-12 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
            <Sparkles className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
              Tuyệt vời! Bạn đã thuộc hết tất cả từ trong chủ đề này
            </h3>
            <p className="text-sm sm:text-base text-slate-600 max-w-md mx-auto">
              Hãy thử sức với Mini Quiz ngay bây giờ để kiểm tra trí nhớ và lập
              kỷ lục điểm cao nhất nhé.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onStartQuiz}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-sm transition-all cursor-pointer ${theme.primaryButton}`}
            >
              <Brain className="h-4 w-4" />
              Làm Mini Quiz ngay
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange("all")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Xem lại tất cả từ
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-6">
          {/* 3D Flip Card */}
          <div className="flashcard-scene">
            <div
              role="button"
              tabIndex={0}
              aria-label={
                isFlipped
                  ? `Mặt sau thẻ ${currentWord.word}, nhấn để lật về mặt trước`
                  : `Mặt trước thẻ ${currentWord.word}, nhấn để lật xem nghĩa tiếng Việt`
              }
              onClick={() => setIsFlipped((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setIsFlipped((prev) => !prev);
                }
              }}
              className={`flashcard-inner grid cursor-pointer select-none focus:outline-none ${
                isFlipped ? "is-flipped" : ""
              }`}
            >
              {/* FRONT FACE */}
              <div className="flashcard-face col-start-1 row-start-1 flex min-h-[340px] sm:min-h-[390px] flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-lg shadow-slate-200/60">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${theme.badge}`}
                  >
                    {currentWord.partOfSpeech}
                  </span>
                  {isHydrated && isCurrentLearned ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Đã thuộc
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-slate-400">
                      Mặt trước
                    </span>
                  )}
                </div>

                <div className="my-6 flex flex-col items-center text-center space-y-4">
                  <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 break-words max-w-full">
                    {currentWord.word}
                  </h2>
                  <p className="font-mono text-base sm:text-lg text-slate-500">
                    {currentWord.phonetic}
                  </p>

                  {/* Pronunciation Buttons */}
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSpeak(
                          currentWord.word,
                          `word-${currentWord.id}`,
                          0.95
                        );
                      }}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                        speakingKey === `word-${currentWord.id}`
                          ? "bg-indigo-600 text-white ring-4 ring-indigo-200 scale-105"
                          : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/80"
                      }`}
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>Phát âm</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSpeak(
                          currentWord.word,
                          `slow-${currentWord.id}`,
                          0.65
                        );
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                        speakingKey === `slow-${currentWord.id}`
                          ? "bg-slate-800 text-white ring-4 ring-slate-200"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                      }`}
                      title="Nghe phát âm chậm hơn để dễ luyện theo"
                    >
                      <Gauge className="h-4 w-4" />
                      <span>Chậm 0.7x</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-400">
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Chạm vào thẻ để lật xem nghĩa tiếng Việt</span>
                </div>
              </div>

              {/* BACK FACE */}
              <div className="flashcard-face flashcard-back col-start-1 row-start-1 flex min-h-[340px] sm:min-h-[390px] flex-col justify-between rounded-3xl border border-indigo-200/90 bg-gradient-to-b from-white to-slate-50/90 p-6 sm:p-8 shadow-lg shadow-indigo-100/60">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-slate-900 truncate">
                      {currentWord.word}
                    </span>
                    <span className="font-mono text-xs text-slate-400 hidden sm:inline">
                      {currentWord.phonetic}
                    </span>
                    <button
                      type="button"
                      aria-label={`Phát âm từ ${currentWord.word}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSpeak(
                          currentWord.word,
                          `back-word-${currentWord.id}`,
                          0.95
                        );
                      }}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors cursor-pointer"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
                    Nghĩa &amp; Ví dụ
                  </span>
                </div>

                <div className="my-5 space-y-5">
                  <div className="text-center space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-indigo-500">
                      Nghĩa tiếng Việt
                    </p>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                      {currentWord.meaning}
                    </h3>
                  </div>

                  {/* Example Sentence Box */}
                  <div className={`rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-2.5 ${theme.softBg}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Câu ví dụ
                        </p>
                        <p className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                          &ldquo;{currentWord.exampleEn}&rdquo;
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Nghe câu ví dụ"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSpeak(
                            currentWord.exampleEn,
                            `example-${currentWord.id}`,
                            0.92
                          );
                        }}
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all cursor-pointer ${
                          speakingKey === `example-${currentWord.id}`
                            ? "bg-indigo-600 text-white ring-4 ring-indigo-200"
                            : "bg-white text-indigo-600 border border-slate-200 hover:bg-indigo-50"
                        }`}
                        title="Nghe phát âm câu ví dụ"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-200/70 pt-2">
                      {currentWord.exampleVi}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-400">
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Chạm vào thẻ để quay lại mặt trước</span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation & Learned Controls */}
          <div className="grid grid-cols-[auto_1fr_auto] gap-2 sm:gap-3">
            <button
              type="button"
              onClick={goPrev}
              disabled={visibleWords.length <= 1}
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-2xl border border-slate-200 bg-white px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4 shrink-0" />
              <span>Trước</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWordLearned(topic.id, currentWord.id)}
              className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl px-3 sm:px-4 py-3 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                isHydrated && isCurrentLearned
                  ? "bg-emerald-600 text-white shadow-sm shadow-emerald-200 hover:bg-emerald-700"
                  : "border-2 border-emerald-500/80 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100/80"
              }`}
            >
              {isHydrated && isCurrentLearned ? (
                <>
                  <Check className="h-4 w-4 shrink-0" />
                  <span>Đã thuộc</span>
                </>
              ) : (
                <>
                  <Circle className="h-4 w-4 shrink-0" />
                  <span>Đánh dấu thuộc</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={goNext}
              disabled={visibleWords.length <= 1}
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-2xl border border-slate-200 bg-white px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <span>Tiếp</span>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>
          </div>

          {/* Keyboard Hints (Desktop) */}
          <p className="hidden sm:block text-center text-xs text-slate-400">
            Phím tắt: <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600">Space</kbd> lật thẻ •{" "}
            <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600">←</kbd>{" "}
            <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600">→</kbd> chuyển thẻ •{" "}
            <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600">S</kbd> phát âm •{" "}
            <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600">M</kbd> đánh dấu đã thuộc
          </p>

          {/* Quiz CTA Banner */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <div className="text-center sm:text-left">
              <p className="text-sm font-bold text-slate-900">
                {safeIndex === visibleWords.length - 1
                  ? "Bạn đã xem đến thẻ cuối cùng!"
                  : "Sẵn sàng kiểm tra trí nhớ?"}
              </p>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Làm Mini Quiz 4 đáp án để củng cố {topic.words.length} từ vựng và
                lưu điểm cao nhất.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartQuiz}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm transition-all cursor-pointer ${theme.primaryButton}`}
            >
              <Brain className="h-4 w-4" />
              <span>Làm Mini Quiz</span>
            </button>
          </div>
        </div>
      )}

      {/* Full Word List Preview */}
      <section className="space-y-4 pt-4 border-t border-slate-200/80">
        <div className="flex items-center justify-between">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">
            Danh sách từ vựng trong chủ đề ({topic.words.length})
          </h3>
          <span className="text-xs font-medium text-slate-500">
            Nhấn vào từ để mở nhanh Flashcard
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {topic.words.map((item) => {
            const learned = isHydrated && learnedSet.has(item.id);
            const isActive = currentWord?.id === item.id;
            return (
              <div
                key={item.id}
                onClick={() => jumpToWord(item.id)}
                className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all cursor-pointer ${
                  isActive
                    ? "border-indigo-300 bg-indigo-50/40 ring-2 ring-indigo-100"
                    : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 truncate">
                      {item.word}
                    </span>
                    <span className="font-mono text-xs text-slate-400 truncate">
                      {item.phonetic}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 truncate">
                    {item.meaning}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`Phát âm ${item.word}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSpeak(item.word, `list-${item.id}`, 0.95);
                    }}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                      speakingKey === `list-${item.id}`
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-indigo-100 hover:text-indigo-700"
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={
                      learned
                        ? `Bỏ đánh dấu đã thuộc cho ${item.word}`
                        : `Đánh dấu đã thuộc cho ${item.word}`
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWordLearned(topic.id, item.id);
                    }}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                      learned
                        ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                        : "bg-slate-100 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600"
                    }`}
                    title={learned ? "Đã thuộc" : "Đánh dấu đã thuộc"}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
