"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Layers,
  RefreshCw,
  RotateCw,
  Sparkles,
  Trash2,
  Volume2,
  XCircle,
} from "lucide-react";
import { useStudyStore } from "@/hooks/use-study-store";
import { speakEnglish } from "@/lib/speech";
import { SKILL_LABELS, type SrsRating } from "@/types/study";

export function ReviewCenterClient() {
  const {
    state,
    isReady,
    rateNotebookCard,
    removeFromNotebook,
    completeReviewSession,
    resolveWrongAnswer,
  } = useStudyStore();

  const [activeTab, setActiveTab] = useState<"flashcard" | "mistakes">(
    "flashcard"
  );

  // Flashcard session state
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionStats, setSessionStats] = useState({
    reviewed: 0,
    remembered: 0,
    vague: 0,
    forgot: 0,
  });
  const [sessionCompleted, setSessionCompleted] = useState(false);

  // Mistake retry state
  const [retryInputs, setRetryInputs] = useState<Record<string, string>>({});
  const [retryFeedback, setRetryFeedback] = useState<
    Record<string, "correct" | "wrong">
  >({});

  const cards = state.notebook;
  const unresolvedMistakes = state.wrongAnswers.filter((w) => !w.resolved);

  const safeIndex =
    cards.length > 0 ? Math.min(cardIndex, cards.length - 1) : 0;
  const currentCard = cards[safeIndex];

  const handleRateCard = (rating: SrsRating) => {
    if (!currentCard) return;
    rateNotebookCard(currentCard.id, rating);

    const nextStats = {
      reviewed: sessionStats.reviewed + 1,
      remembered: sessionStats.remembered + (rating === "remembered" ? 1 : 0),
      vague: sessionStats.vague + (rating === "vague" ? 1 : 0),
      forgot: sessionStats.forgot + (rating === "forgot" ? 1 : 0),
    };
    setSessionStats(nextStats);
    setIsFlipped(false);

    if (safeIndex + 1 >= cards.length) {
      completeReviewSession({
        cardsReviewed: nextStats.reviewed,
        remembered: nextStats.remembered,
        vague: nextStats.vague,
        forgot: nextStats.forgot,
      });
      setSessionCompleted(true);
    } else {
      setCardIndex(safeIndex + 1);
    }
  };

  const handleRestartFlashcards = () => {
    setCardIndex(0);
    setIsFlipped(false);
    setSessionStats({ reviewed: 0, remembered: 0, vague: 0, forgot: 0 });
    setSessionCompleted(false);
  };

  const handleRetryMistakeOption = (
    wrongId: string,
    selected: string,
    correctAnswer: string
  ) => {
    const ok =
      selected.trim().toLowerCase() === correctAnswer.trim().toLowerCase();
    setRetryFeedback((prev) => ({
      ...prev,
      [wrongId]: ok ? "correct" : "wrong",
    }));
    if (ok) {
      setTimeout(() => resolveWrongAnswer(wrongId), 900);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Trung tâm ôn tập SRS
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Nhớ sâu từ vựng &amp; sửa lỗi sai
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:inline-flex rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("flashcard")}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeTab === "flashcard"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Flashcard ({isReady ? cards.length : 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("mistakes")}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeTab === "mistakes"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <AlertCircle className="h-4 w-4" />
            <span>
              Câu sai gần đây ({isReady ? unresolvedMistakes.length : 0})
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: FLASHCARD (Nhớ / Mơ hồ / Quên) */}
      {activeTab === "flashcard" && (
        <>
          {!isReady ? (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-slate-500">
              Đang tải sổ tay từ vựng...
            </div>
          ) : cards.length === 0 ? (
            /* Empty state -> /lessons */
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 sm:p-12 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                <BookOpen className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Sổ tay Flashcard của bạn đang trống
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Hãy mở một bài học, chạm vào từ vựng mới trên transcript hoặc
                  mục Từ vựng trọng tâm rồi nhấn{" "}
                  <strong>&ldquo;Lưu vào sổ tay&rdquo;</strong> để bắt đầu ôn
                  tập SRS.
                </p>
              </div>
              <Link
                href="/lessons"
                className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700 transition-colors"
              >
                <BookOpen className="h-4 w-4" />
                Khám phá thư viện bài học
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : sessionCompleted ? (
            <div className="rounded-3xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-8 sm:p-10 text-center space-y-6 shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                <Sparkles className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  Hoàn thành phiên ôn tập SRS!
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Lịch ôn tiếp theo đã được cập nhật và ghi nhận vào Telemetry &amp;
                  Dashboard.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 p-3.5">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Nhớ
                  </p>
                  <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                    {sessionStats.remembered}
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 p-3.5">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    Mơ hồ
                  </p>
                  <p className="text-2xl font-extrabold text-amber-700 dark:text-amber-300">
                    {sessionStats.vague}
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 p-3.5">
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                    Quên
                  </p>
                  <p className="text-2xl font-extrabold text-rose-700 dark:text-rose-300">
                    {sessionStats.forgot}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleRestartFlashcards}
                  className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  Ôn lại lần nữa
                </button>
                <Link
                  href="/lessons"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Học thêm bài mới
                </Link>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-6">
              <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400">
                <span>
                  Thẻ {safeIndex + 1} / {cards.length}
                </span>
                <button
                  type="button"
                  onClick={() => removeFromNotebook(currentCard.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Xóa khỏi sổ tay
                </button>
              </div>

              {/* 3D Flip Card */}
              <div className="flashcard-scene">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setIsFlipped((prev) => !prev)}
                  onKeyDown={(e) => {
                    if (e.key === " " || e.key === "Enter") {
                      e.preventDefault();
                      setIsFlipped((prev) => !prev);
                    }
                  }}
                  className={`flashcard-inner grid cursor-pointer select-none ${
                    isFlipped ? "is-flipped" : ""
                  }`}
                >
                  {/* Front */}
                  <div className="flashcard-face col-start-1 row-start-1 flex min-h-[300px] sm:min-h-[340px] flex-col justify-between rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-md">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                        {currentCard.partOfSpeech}
                      </span>
                      {currentCard.lessonTitle && (
                        <span className="text-xs text-slate-400 truncate max-w-[200px]">
                          {currentCard.lessonTitle}
                        </span>
                      )}
                    </div>

                    <div className="text-center space-y-3 my-6">
                      <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                        {currentCard.term}
                      </h2>
                      {currentCard.ipa && (
                        <p className="font-mono text-sm sm:text-base text-slate-500 dark:text-slate-400">
                          {currentCard.ipa}
                        </p>
                      )}
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakEnglish(currentCard.term, { rate: 0.92 });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 px-4 py-2 text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 cursor-pointer"
                        >
                          <Volume2 className="h-4 w-4" />
                          Nghe phát âm
                        </button>
                      </div>
                    </div>

                    <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                      <RotateCw className="h-3.5 w-3.5" />
                      Chạm vào thẻ để lật xem nghĩa &amp; tự chấm mức độ nhớ
                    </p>
                  </div>

                  {/* Back */}
                  <div className="flashcard-face flashcard-back col-start-1 row-start-1 flex min-h-[300px] sm:min-h-[340px] flex-col justify-between rounded-3xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {currentCard.term}
                      </span>
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        Đánh giá mức nhớ
                      </span>
                    </div>

                    <div className="text-center space-y-4 my-4">
                      <h3 className="text-xl sm:text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
                        {currentCard.meaningVi}
                      </h3>
                      <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                        &ldquo;{currentCard.exampleEn}&rdquo;
                      </div>
                    </div>

                    <p className="text-center text-xs text-slate-400">
                      Chọn mức độ ghi nhớ của bạn bên dưới
                    </p>
                  </div>
                </div>
              </div>

              {/* 3 SRS Rating Buttons: Quên / Mơ hồ / Nhớ */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => handleRateCard("forgot")}
                  className="flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 py-3.5 px-2 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-extrabold">
                    Quên
                  </span>
                  <span className="text-[11px] opacity-80">Ôn lại ngay</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRateCard("vague")}
                  className="flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 py-3.5 px-2 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/60 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-extrabold">
                    Mơ hồ
                  </span>
                  <span className="text-[11px] opacity-80">Ôn sau 1 ngày</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRateCard("remembered")}
                  className="flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 py-3.5 px-2 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-extrabold">
                    Nhớ
                  </span>
                  <span className="text-[11px] opacity-80">
                    Ôn sau 3–7 ngày
                  </span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: RECENT MISTAKES */}
      {activeTab === "mistakes" && (
        <>
          {!isReady ? (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-slate-500">
              Đang tải danh sách câu sai...
            </div>
          ) : unresolvedMistakes.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 sm:p-12 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Không còn câu sai nào tồn đọng!
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Mỗi khi bạn trả lời nhầm trong bài tập Active Recall hoặc bài
                  Placement Test, câu hỏi sẽ tự động xuất hiện tại đây để bạn
                  làm lại đến khi nắm chắc.
                </p>
              </div>
              <Link
                href="/lessons"
                className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700 transition-colors"
              >
                <BookOpen className="h-4 w-4" />
                Quay về thư viện bài học
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {unresolvedMistakes.map((item) => {
                const fb = retryFeedback[item.id];
                return (
                  <div
                    key={item.id}
                    className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-rose-50 dark:bg-rose-950 px-2.5 py-0.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                          {SKILL_LABELS[item.skill]}
                        </span>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Nguồn: {item.sourceTitle}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => resolveWrongAnswer(item.id)}
                        className="text-xs font-semibold text-slate-400 hover:text-emerald-600 cursor-pointer"
                      >
                        Đánh dấu đã hiểu
                      </button>
                    </div>

                    <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      {item.prompt}
                    </p>

                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      Lần trước bạn chọn:{" "}
                      <span className="line-through font-semibold">
                        {item.userAnswer}
                      </span>
                    </p>

                    {item.options && item.options.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {item.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              handleRetryMistakeOption(
                                item.id,
                                opt,
                                item.correctAnswer
                              )
                            }
                            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-left text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={retryInputs[item.id] ?? ""}
                          onChange={(e) =>
                            setRetryInputs((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder="Gõ lại đáp án đúng..."
                          className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleRetryMistakeOption(
                              item.id,
                              retryInputs[item.id] ?? "",
                              item.correctAnswer
                            )
                          }
                          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          Kiểm tra lại
                        </button>
                      </div>
                    )}

                    {fb === "correct" && (
                      <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        Chính xác! Câu này đã được gỡ khỏi danh sách sai.
                      </div>
                    )}

                    {fb === "wrong" && (
                      <div className="space-y-1 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200">
                        <p className="font-bold flex items-center gap-1.5">
                          <XCircle className="h-4 w-4" />
                          Chưa đúng — Đáp án chuẩn: &ldquo;{item.correctAnswer}
                          &rdquo;
                        </p>
                        <p>{item.explanationVi}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
