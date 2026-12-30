"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Volume2,
  Zap,
} from "lucide-react";
import { VoiceRepeatButton } from "@/components/KidInteractiveExtras";
import { KidVocabVisual } from "@/components/KidVocabVisual";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import {
  addStudiedCardsToSrs,
  gradeSrsWord,
  readSmartStudyStore,
  type SrsWordItem,
} from "@/lib/smart-review";
import { speakEnglish, speakVietnamese } from "@/lib/speech";
import { KID_STAGE_META, type KidStage } from "@/types/kids";

const STARTER_REVIEW_BY_STAGE: Record<
  KidStage,
  Array<{ word: string; ipa: string; emoji: string; meaningVi: string }>
> = {
  preschool: [
    { word: "Red", ipa: "/red/", emoji: "🟥", meaningVi: "Màu đỏ" },
    { word: "Blue", ipa: "/bluː/", emoji: "🟦", meaningVi: "Màu xanh dương" },
    { word: "Yellow", ipa: "/ˈjel.oʊ/", emoji: "🟨", meaningVi: "Màu vàng" },
    { word: "Dog", ipa: "/dɒɡ/", emoji: "🐶", meaningVi: "Con chó" },
    { word: "Apple", ipa: "/ˈæp.əl/", emoji: "🍎", meaningVi: "Quả táo" },
    { word: "Star", ipa: "/stɑːr/", emoji: "⭐", meaningVi: "Hình ngôi sao" },
  ],
  primary_1_2: [
    { word: "Mother", ipa: "/ˈmʌð.ər/", emoji: "👩‍💼", meaningVi: "Mẹ" },
    { word: "Father", ipa: "/ˈfɑː.ðər/", emoji: "👨‍💼", meaningVi: "Bố" },
    { word: "Pencil", ipa: "/ˈpen.səl/", emoji: "✏️", meaningVi: "Bút chì" },
    { word: "School bag", ipa: "/skuːl bæɡ/", emoji: "🎒", meaningVi: "Cặp sách" },
    { word: "Sunny", ipa: "/ˈsʌn.i/", emoji: "🌤️", meaningVi: "Trời nắng" },
    { word: "Monday", ipa: "/ˈmʌn.deɪ/", emoji: "📅", meaningVi: "Thứ Hai" },
  ],
  primary_3_5: [
    { word: "Spring", ipa: "/sprɪŋ/", emoji: "🌷", meaningVi: "Mùa xuân" },
    { word: "Rainbow", ipa: "/ˈreɪn.boʊ/", emoji: "🌈", meaningVi: "Cầu vồng" },
    { word: "Library", ipa: "/ˈlaɪ.brer.i/", emoji: "🏛️", meaningVi: "Thư viện" },
    { word: "Astronaut", ipa: "/ˈæs.trə.nɔːt/", emoji: "👩‍🚀", meaningVi: "Phi hành gia" },
    { word: "Exercise", ipa: "/ˈek.sər.saɪz/", emoji: "🏋️", meaningVi: "Tập thể dục" },
    { word: "Recycle", ipa: "/ˌriːˈsaɪ.kəl/", emoji: "♻️", meaningVi: "Tái chế" },
  ],
};

export function SmartReviewClient() {
  const { account, isAuthReady } = useKidsAuth();
  const { recordReviewSession } = useKidsProgress();
  const scope = account ? account.id : "guest";
  const stage: KidStage = account?.stage ?? "preschool";

  const [words, setWords] = useState<SrsWordItem[]>([]);
  const [filterTab, setFilterTab] = useState<"due" | "weak" | "mastered">("due");
  const [sessionIdx, setSessionIdx] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const [reviewedInSession, setReviewedInSession] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);

  useEffect(() => {
    if (!isAuthReady) return;
    const store = readSmartStudyStore(scope);
    setWords(store.srsWords);
  }, [isAuthReady, scope]);

  const nowMs = Date.now();
  const dueWords = useMemo(
    () =>
      words
        .filter((w) => w.box === 1 || new Date(w.nextReviewAt).getTime() <= nowMs)
        .sort((a, b) => b.wrongCount - a.wrongCount || a.box - b.box),
    [nowMs, words]
  );

  const weakWords = useMemo(
    () =>
      words
        .filter((w) => w.wrongCount > 0 || w.box === 1)
        .sort((a, b) => b.wrongCount - a.wrongCount),
    [words]
  );

  const masteredWords = useMemo(
    () => words.filter((w) => w.box === 3),
    [words]
  );

  const activeDeck =
    filterTab === "due"
      ? dueWords
      : filterTab === "weak"
      ? weakWords
      : masteredWords;

  const currentWord = activeDeck[sessionIdx] ?? activeDeck[0] ?? null;

  const handleSeedStarterWords = () => {
    const starter = STARTER_REVIEW_BY_STAGE[stage].map((item, idx) => ({
      id: `starter-${stage}-${idx}`,
      word: item.word,
      ipa: item.ipa,
      emoji: item.emoji,
      visualSeed: `srs-${stage}-${item.word}`,
      meaningVi: item.meaningVi,
      exampleEn: "",
      exampleVi: "",
      cardBg: "",
    }));
    addStudiedCardsToSrs(scope, stage, "starter-review", starter);
    const updated = readSmartStudyStore(scope);
    setWords(updated.srsWords);
    setFilterTab("due");
    setSessionIdx(0);
    setSessionDone(false);
  };

  const handleGrade = (rating: "forgot" | "fuzzy" | "known") => {
    if (!currentWord) return;
    const updated = gradeSrsWord(scope, currentWord.id, rating);
    setWords(updated.srsWords);
    setShowMeaning(false);

    const nextReviewed = reviewedInSession + 1;
    setReviewedInSession(nextReviewed);

    if (sessionIdx + 1 >= activeDeck.length || nextReviewed >= 8) {
      setSessionDone(true);
      recordReviewSession({
        score: rating === "forgot" ? 70 : 100,
        reviewedCount: nextReviewed,
        lessonSlug: currentWord.lessonSlug,
      });
    } else {
      setSessionIdx((prev) => prev + 1);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10 space-y-7">
      {/* Header */}
      <section className="rounded-[2rem] border-2 border-emerald-200 dark:border-slate-800 bg-gradient-to-br from-emerald-50 via-white to-sky-50 dark:from-slate-900 dark:to-emerald-950/40 p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950 px-3.5 py-1 text-xs font-black text-emerald-800 dark:text-emerald-300">
              <Brain className="h-4 w-4" />
              Lặp lại ngắt quãng SRS • Nhắc đúng từ bé hay quên
            </span>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white">
              Ôn Tập Thông Minh 🧠
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
              Tự động gom từ vựng bé vừa học và các từ từng chọn nhầm để nhắc ôn
              lại theo chu kỳ 1 ngày – 4 ngày (+15 XP mỗi phiên ôn!).
            </p>
          </div>
          <Link
            href="/phu-huynh"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl border-2 border-emerald-300 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-black text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50"
          >
            Xem báo cáo tuần →
          </Link>
        </div>

        {/* SRS Counters */}
        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => {
              setFilterTab("due");
              setSessionIdx(0);
              setSessionDone(false);
            }}
            className={`rounded-2xl border-2 p-3.5 text-center transition-all cursor-pointer ${
              filterTab === "due"
                ? "border-rose-500 bg-rose-500 text-white shadow-xs"
                : "border-rose-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-white"
            }`}
          >
            <p className="text-2xl font-black">{dueWords.length}</p>
            <p className="text-xs font-extrabold">Cần ôn hôm nay</p>
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterTab("weak");
              setSessionIdx(0);
              setSessionDone(false);
            }}
            className={`rounded-2xl border-2 p-3.5 text-center transition-all cursor-pointer ${
              filterTab === "weak"
                ? "border-amber-500 bg-amber-500 text-white shadow-xs"
                : "border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-white"
            }`}
          >
            <p className="text-2xl font-black">{weakWords.length}</p>
            <p className="text-xs font-extrabold">Từ bé hay quên</p>
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterTab("mastered");
              setSessionIdx(0);
              setSessionDone(false);
            }}
            className={`rounded-2xl border-2 p-3.5 text-center transition-all cursor-pointer ${
              filterTab === "mastered"
                ? "border-emerald-500 bg-emerald-500 text-white shadow-xs"
                : "border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-white"
            }`}
          >
            <p className="text-2xl font-black">{masteredWords.length}</p>
            <p className="text-xs font-extrabold">Đã nhớ rất rõ</p>
          </button>
        </div>
      </section>

      {/* Active Review Stage */}
      {sessionDone ? (
        <section className="rounded-[2rem] border-2 border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 p-8 text-center space-y-5 shadow-xs">
          <div className="text-6xl">🎉</div>
          <div className="space-y-1.5">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              Hoan hô! Bé hoàn thành phiên Ôn tập thông minh!
            </h2>
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
              Đã ôn {reviewedInSession} từ vựng và cộng thêm +15 XP kinh nghiệm!
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-1.5 text-sm font-black text-white">
            <Zap className="h-4 w-4 fill-white" /> +15 XP
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setSessionIdx(0);
                setReviewedInSession(0);
                setSessionDone(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-5 py-3 text-sm font-black text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Ôn thêm lượt nữa
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-6 py-3 text-sm font-black text-white"
            >
              Học bài mới
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      ) : !currentWord ? (
        <section className="rounded-[2rem] border-2 border-dashed border-amber-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-9 text-center space-y-4">
          <div className="text-5xl">✨</div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            {words.length === 0
              ? "Chưa có từ nào trong sổ tay Ôn tập thông minh"
              : "Tuyệt vời! Bé đã ôn hết các từ trong mục này rồi!"}
          </h2>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Mỗi khi bé học một bài mới hoặc chọn nhầm trong trò chơi, hệ thống
            sẽ tự động thêm từ vào đây để nhắc ôn thông minh.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            {words.length === 0 && (
              <button
                type="button"
                onClick={handleSeedStarterWords}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3 text-sm font-black text-white cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Nạp 6 từ chuẩn {KID_STAGE_META[stage].shortLabel} để ôn ngay
              </button>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-6 py-3 text-sm font-black text-white"
            >
              Vào kho bài học →
            </Link>
          </div>
        </section>
      ) : (
        <section className="rounded-[2.25rem] border-2 border-b-4 border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="rounded-full bg-sky-100 dark:bg-sky-950 px-3 py-1 text-sky-800 dark:text-sky-300">
              Thẻ {Math.min(sessionIdx + 1, activeDeck.length)} /{" "}
              {activeDeck.length}
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              {currentWord.wrongCount > 0
                ? `⚠️ Từng nhầm ${currentWord.wrongCount} lần`
                : `Hộp nhớ #${currentWord.box}`}
            </span>
          </div>

          {/* 1-Picture Focused Visual */}
          <div className="flex flex-col items-center justify-center gap-4 py-2">
            <button
              type="button"
              onClick={() => speakEnglish(currentWord.word)}
              className="cursor-pointer transition-transform active:scale-95"
            >
              <KidVocabVisual
                word={currentWord.word}
                emoji={currentWord.emoji}
                visualSeed={currentWord.visualSeed}
                label={currentWord.meaningVi}
                size="lg"
              />
            </button>

            <div className="text-center space-y-1">
              <h2 className="text-4xl font-black text-slate-900 dark:text-white">
                {currentWord.word}
              </h2>
              <p className="font-mono text-sm font-bold text-slate-400">
                {currentWord.ipa}
              </p>

              {showMeaning ? (
                <p className="text-2xl font-black text-orange-600 dark:text-orange-400 pt-1">
                  {currentWord.meaningVi}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowMeaning(true);
                    speakVietnamese(currentWord.meaningVi);
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50 dark:bg-amber-950/40 px-4 py-2 text-sm font-black text-amber-800 dark:text-amber-300 cursor-pointer"
                >
                  👀 Chạm để xem nghĩa Tiếng Việt
                </button>
              )}
            </div>
          </div>

          {/* 2 Instant Audio Buttons (English / Vietnamese) */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => speakEnglish(currentWord.word)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 py-3.5 text-sm sm:text-base font-black text-white hover:bg-sky-600 cursor-pointer"
            >
              <Volume2 className="h-5 w-5" />
              🔊 Tiếng Anh
            </button>
            <button
              type="button"
              onClick={() => {
                setShowMeaning(true);
                speakVietnamese(currentWord.meaningVi);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500 border-b-4 border-amber-700 py-3.5 text-sm sm:text-base font-black text-white hover:bg-amber-600 cursor-pointer"
            >
              <Volume2 className="h-5 w-5" />
              🇻🇳 Tiếng Việt
            </button>
          </div>

          {/* AI Pronunciation Check */}
          <VoiceRepeatButton word={currentWord.word} speechRate={0.82} />

          {/* 3 SRS Mastery Buttons */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-center text-xs font-extrabold text-slate-500 dark:text-slate-400">
              Bé tự đánh giá mức độ ghi nhớ từ này nhé:
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => handleGrade("forgot")}
                className="rounded-2xl border-2 border-rose-300 bg-rose-50 dark:bg-rose-950/50 py-3 px-2 text-xs sm:text-sm font-black text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
              >
                🔴 Chưa nhớ
                <span className="block text-[10px] font-bold opacity-80">
                  Ôn lại ngay
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleGrade("fuzzy")}
                className="rounded-2xl border-2 border-amber-300 bg-amber-50 dark:bg-amber-950/50 py-3 px-2 text-xs sm:text-sm font-black text-amber-800 dark:text-amber-300 hover:bg-amber-100 cursor-pointer"
              >
                🟡 Hơi nhớ
                <span className="block text-[10px] font-bold opacity-80">
                  Nhắc sau 1 ngày
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleGrade("known")}
                className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 py-3 px-2 text-xs sm:text-sm font-black text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Nhớ rất rõ
                </span>
                <span className="block text-[10px] font-bold opacity-80">
                  Nhắc sau 4 ngày
                </span>
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
