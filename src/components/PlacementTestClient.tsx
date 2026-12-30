"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Volume2,
  Zap,
} from "lucide-react";
import { KidVocabVisual } from "@/components/KidVocabVisual";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import { speakEnglish, speakVietnamese } from "@/lib/speech";
import type { EstimatedCefrLevel } from "@/types/admin";

interface PlacementQuestion {
  id: string;
  skill: "listening" | "vocabulary" | "sentence";
  promptVi: string;
  audioEn?: string;
  visualWord?: string;
  visualEmoji?: string;
  options: Array<{ label: string; emoji?: string }>;
  correctLabel: string;
}

const QUESTIONS: PlacementQuestion[] = [
  {
    id: "p1",
    skill: "listening",
    promptVi: "Bấm loa nghe từ tiếng Anh và chọn đúng dải màu nhé!",
    audioEn: "Red",
    options: [
      { label: "Red", emoji: "🟥" },
      { label: "Blue", emoji: "🟦" },
      { label: "Green", emoji: "🟩" },
    ],
    correctLabel: "Red",
  },
  {
    id: "p2",
    skill: "vocabulary",
    promptVi: "Hình con vật này trong tiếng Anh là từ nào?",
    visualWord: "Elephant",
    visualEmoji: "🐘",
    options: [
      { label: "Cat", emoji: "🐱" },
      { label: "Elephant", emoji: "🐘" },
      { label: "Rabbit", emoji: "🐰" },
    ],
    correctLabel: "Elephant",
  },
  {
    id: "p3",
    skill: "listening",
    promptVi: "Nghe thật kỹ và chọn đúng số đếm nhé!",
    audioEn: "Five",
    options: [
      { label: "Three", emoji: "3️⃣" },
      { label: "Five", emoji: "5️⃣" },
      { label: "Nine", emoji: "9️⃣" },
    ],
    correctLabel: "Five",
  },
  {
    id: "p4",
    skill: "vocabulary",
    promptVi: "Đồ dùng học tập nào giúp bé viết chữ vào vở?",
    visualWord: "Pencil",
    visualEmoji: "✏️",
    options: [
      { label: "Pencil", emoji: "✏️" },
      { label: "Ruler", emoji: "📏" },
      { label: "School bag", emoji: "🎒" },
    ],
    correctLabel: "Pencil",
  },
  {
    id: "p5",
    skill: "listening",
    promptVi: "Nghe câu tiếng Anh và chọn đúng thời tiết nhé!",
    audioEn: "Today is sunny.",
    options: [
      { label: "Sunny", emoji: "🌤️" },
      { label: "Rainy", emoji: "🌧️" },
      { label: "Snowy", emoji: "🌨️" },
    ],
    correctLabel: "Sunny",
  },
  {
    id: "p6",
    skill: "sentence",
    promptVi: "Điền từ đúng vào chỗ trống: 'I ___ a happy student.'",
    options: [{ label: "am" }, { label: "is" }, { label: "are" }],
    correctLabel: "am",
  },
  {
    id: "p7",
    skill: "vocabulary",
    promptVi: "Nơi mọi người đến đọc sách yên tĩnh gọi là gì?",
    visualWord: "Library",
    visualEmoji: "🏛️",
    options: [
      { label: "Library", emoji: "🏛️" },
      { label: "Supermarket", emoji: "🛒" },
      { label: "Airport", emoji: "🛫" },
    ],
    correctLabel: "Library",
  },
  {
    id: "p8",
    skill: "listening",
    promptVi: "Nghe câu tiếng Anh và chọn đúng nghề nghiệp nhé!",
    audioEn: "A kind doctor helps sick people.",
    options: [
      { label: "Doctor", emoji: "👩‍⚕️" },
      { label: "Pilot", emoji: "👨‍✈️" },
      { label: "Chef", emoji: "👨‍🍳" },
    ],
    correctLabel: "Doctor",
  },
  {
    id: "p9",
    skill: "sentence",
    promptVi: "Chọn câu hỏi thăm sức khỏe lịch sự nhất:",
    options: [
      { label: "How are you today?" },
      { label: "You how today?" },
      { label: "Are how you?" },
    ],
    correctLabel: "How are you today?",
  },
  {
    id: "p10",
    skill: "sentence",
    promptVi: "Chọn câu nói đúng về bảo vệ môi trường:",
    options: [
      { label: "We recycle paper to keep Earth clean." },
      { label: "We recycling clean Earth paper." },
      { label: "Paper Earth is recycle clean." },
    ],
    correctLabel: "We recycle paper to keep Earth clean.",
  },
];

export function PlacementTestClient() {
  const { recordPlacementResult } = useKidsProgress();
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);

  const current = QUESTIONS[idx];
  const progressPct = Math.round(((idx + (finished ? 1 : 0)) / QUESTIONS.length) * 100);

  const handleChoose = (label: string) => {
    const nextAnswers = { ...answers, [current.id]: label };
    setAnswers(nextAnswers);

    if (idx + 1 < QUESTIONS.length) {
      setTimeout(() => setIdx((p) => p + 1), 180);
    } else {
      const correctCount = QUESTIONS.filter(
        (q) => nextAnswers[q.id] === q.correctLabel
      ).length;
      const score = Math.round((correctCount / QUESTIONS.length) * 100);
      const level: Exclude<EstimatedCefrLevel, null> =
        correctCount >= 8 ? "A2" : correctCount >= 5 ? "A1" : "Pre-A1";

      recordPlacementResult({
        estimatedLevel: level,
        score,
        totalQuestions: QUESTIONS.length,
      });
      setFinished(true);
    }
  };

  const correctTotal = QUESTIONS.filter(
    (q) => answers[q.id] === q.correctLabel
  ).length;
  const scorePct = Math.round((correctTotal / QUESTIONS.length) * 100);
  const estimatedLevel: Exclude<EstimatedCefrLevel, null> =
    correctTotal >= 8 ? "A2" : correctTotal >= 5 ? "A1" : "Pre-A1";

  const skillBreakdown = (["listening", "vocabulary", "sentence"] as const).map(
    (sk) => {
      const list = QUESTIONS.filter((q) => q.skill === sk);
      const ok = list.filter((q) => answers[q.id] === q.correctLabel).length;
      return {
        key: sk,
        label:
          sk === "listening"
            ? "Nghe hiểu"
            : sk === "vocabulary"
            ? "Từ vựng hình ảnh"
            : "Câu giao tiếp",
        ok,
        total: list.length,
        pct: Math.round((ok / list.length) * 100),
      };
    }
  );

  const recommendedDifficulty =
    estimatedLevel === "A2"
      ? "Cấp 3 • Nâng cao"
      : estimatedLevel === "A1"
      ? "Cấp 2 • Trung bình"
      : "Cấp 1 • Cơ bản (Dễ)";

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <section className="rounded-[2rem] border-2 border-sky-200 dark:border-slate-800 bg-gradient-to-br from-sky-50 via-white to-amber-50 dark:from-slate-900 dark:to-sky-950/40 p-6 sm:p-8 space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 dark:bg-sky-950 px-3.5 py-1 text-xs font-black text-sky-800 dark:text-sky-300">
          <Award className="h-4 w-4" />
          Đánh giá năng lực 3 phút • Chuẩn CEFR (Pre-A1 → A2)
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          Kiểm Tra Đầu Vào Cho Bé 🎯
        </h1>
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
          10 câu hỏi ngắn gồm Nghe hiểu, Từ vựng và Câu giao tiếp giúp xác định
          chính xác năng lực hiện tại và đề xuất lộ trình bài học phù hợp nhất
          (+40 XP).
        </p>

        <div className="pt-2 space-y-1">
          <div className="flex items-center justify-between text-xs font-black text-sky-700 dark:text-sky-300">
            <span>
              {finished
                ? "Hoàn thành 10/10 câu"
                : `Câu ${idx + 1} / ${QUESTIONS.length}`}
            </span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-sky-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {finished ? (
        <section className="rounded-[2rem] border-2 border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="text-center space-y-2">
            <div className="text-5xl">🏆</div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950 px-3 py-0.5 text-xs font-black text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Đã lưu kết quả &amp; thưởng +40 XP
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Trình độ ước lượng: {estimatedLevel} ({scorePct}%)
            </h2>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Bé trả lời đúng <strong>{correctTotal}/{QUESTIONS.length}</strong>{" "}
              câu. Lộ trình đề xuất bắt đầu từ:{" "}
              <strong className="text-sky-600 dark:text-sky-400">
                {recommendedDifficulty}
              </strong>
              .
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {skillBreakdown.map((sk) => (
              <div
                key={sk.key}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-center space-y-1"
              >
                <p className="text-xs font-extrabold text-slate-500">
                  {sk.label}
                </p>
                <p className="text-2xl font-black text-slate-900 dark:text-white">
                  {sk.ok}/{sk.total}
                </p>
                <p className="text-xs font-black text-emerald-600">{sk.pct}%</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/#bai-hoc-cua-be"
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3.5 text-sm font-black text-white hover:bg-emerald-600"
            >
              <Sparkles className="h-4 w-4" />
              Vào lộ trình học đề xuất
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/phu-huynh"
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 border-b-4 border-amber-700 px-5 py-3.5 text-sm font-black text-white"
            >
              <Zap className="h-4 w-4" />
              Xem báo cáo Phụ huynh
            </Link>
            <button
              type="button"
              onClick={() => {
                setIdx(0);
                setAnswers({});
                setFinished(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-4 py-3 text-sm font-extrabold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Làm lại
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-[2rem] border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="text-center space-y-4">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {current.promptVi}
            </h2>

            {current.visualWord && (
              <div className="flex justify-center">
                <KidVocabVisual
                  word={current.visualWord}
                  emoji={current.visualEmoji}
                  visualSeed={`placement-${current.id}`}
                  size="md"
                />
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => speakVietnamese(current.promptVi)}
                className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-300 bg-amber-50 dark:bg-amber-950 px-4 py-2 text-xs font-black text-amber-800 dark:text-amber-300 cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
                🇻🇳 Nghe câu hỏi
              </button>
              {current.audioEn && (
                <button
                  type="button"
                  onClick={() => speakEnglish(current.audioEn!)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2.5 text-sm font-black text-white cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" />
                  🔊 Nghe Tiếng Anh
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {current.options.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => handleChoose(opt.label)}
                className="flex flex-col items-center justify-center gap-2 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-5 text-center hover:border-sky-400 hover:bg-sky-50 dark:hover:bg-slate-800 active:translate-y-0.5 transition-all cursor-pointer"
              >
                {opt.emoji && (
                  <KidVocabVisual
                    word={opt.label}
                    emoji={opt.emoji}
                    size="sm"
                  />
                )}
                <span className="text-base font-black text-slate-900 dark:text-white">
                  {opt.label}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
