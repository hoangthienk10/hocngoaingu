"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Sparkles,
  Trash2,
  Volume2,
  Wand2,
} from "lucide-react";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import { speakBilingual } from "@/lib/speech";
import { computeStageUnlockMap } from "@/lib/stage-progression";
import { KID_STAGE_META, type KidLesson, type KidStage } from "@/types/kids";

const TOPIC_SUGGESTIONS = [
  { label: "Khủng long", emoji: "🦕" },
  { label: "Vũ trụ & Các vì sao", emoji: "🚀" },
  { label: "Xe cộ giao thông", emoji: "🚒" },
  { label: "Đại dương xanh", emoji: "🐳" },
  { label: "Trái cây & Món ngon", emoji: "🍓" },
  { label: "Ngày Tết Việt Nam", emoji: "🧧" },
  { label: "Nghề nghiệp mơ ước", emoji: "👩‍⚕️" },
];

export function AiLessonStudioClient() {
  const { account, isAuthReady } = useKidsAuth();
  const { progress, isReady, saveAiLesson, deleteAiLesson } = useKidsProgress();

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

  const [topic, setTopic] = useState("");
  const [stage, setStage] = useState<KidStage>(accountStage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedLesson, setGeneratedLesson] = useState<KidLesson | null>(
    null
  );

  useEffect(() => {
    if (isAuthReady) {
      setStage(account?.stage ?? "preschool");
    }
  }, [account?.stage, isAuthReady]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = topic.trim();
    if (cleaned.length < 2) {
      setError("Bé hoặc phụ huynh hãy nhập hoặc chọn 1 chủ đề nhé!");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/generate-lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: cleaned, stage }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        lesson?: KidLesson;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.lesson) {
        setError(data.error ?? "Chưa tạo được bài học lúc này. Hãy thử lại nhé!");
        return;
      }

      saveAiLesson(data.lesson);
      setGeneratedLesson(data.lesson);
    } catch {
      setError("Có lỗi kết nối khi gọi AI. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Studio Hero */}
      <section className="rounded-[2rem] border-2 border-violet-200 bg-gradient-to-br from-violet-100 via-white to-sky-100 p-6 sm:p-9 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-violet-500 text-4xl text-white border-b-4 border-violet-700 animate-float-slow">
            🐰
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-0.5 text-xs font-black text-white">
              <Sparkles className="h-3.5 w-3.5" />
              Xưởng Tạo Bài Học Bằng AI
            </span>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900">
              Cô Thỏ AI tạo bài học theo sở thích của bé!
            </h1>
            <p className="text-sm sm:text-base font-semibold text-slate-600">
              Chỉ cần chọn độ tuổi và nhập chủ đề bé yêu thích — AI tự động tạo
              bộ thẻ từ phát âm chuẩn, truyện kể song ngữ và trò chơi săn sao
              ngay lập tức.
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleGenerate} className="space-y-5">
          {/* Quick Suggestion Chips */}
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700">
              Chạm nhanh chủ đề bé thích:
            </p>
            <div className="flex flex-wrap gap-2">
              {TOPIC_SUGGESTIONS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setTopic(item.label);
                    setError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                    topic === item.label
                      ? "border-violet-500 bg-violet-600 text-white"
                      : "border-white bg-white/90 text-slate-700 hover:border-violet-300"
                  }`}
                >
                  <span>{item.emoji}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 space-y-1.5">
              <label
                htmlFor="ai-topic"
                className="block text-xs font-extrabold text-slate-700"
              >
                Hoặc tự nhập chủ đề bất kỳ
              </label>
              <input
                id="ai-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ví dụ: Khủng long, Vũ trụ, Ngày Tết, Siêu nhân..."
                className="w-full rounded-2xl border-2 border-violet-200 bg-white px-4 py-3 text-sm sm:text-base font-bold text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label
                htmlFor="ai-stage"
                className="block text-xs font-extrabold text-slate-700"
              >
                Độ tuổi / Lớp của bé
              </label>
              <select
                id="ai-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as KidStage)}
                className="w-full rounded-2xl border-2 border-violet-200 bg-white px-3.5 py-3 text-sm font-extrabold text-slate-800 focus:border-violet-500 focus:outline-none"
              >
                {(["preschool", "primary_1_2", "primary_3_5"] as KidStage[]).map(
                  (key) => {
                    const unlocked = unlockMap[key].unlocked;
                    return (
                      <option key={key} value={key} disabled={!unlocked}>
                        {unlocked ? KID_STAGE_META[key].emoji : "🔒"}{" "}
                        {KID_STAGE_META[key].label}
                        {!unlocked ? " (Chưa mở khóa)" : ""}
                      </option>
                    );
                  }
                )}
              </select>
            </div>

            <div className="md:col-span-3 flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-600 border-b-4 border-violet-800 px-5 py-3 text-sm sm:text-base font-black text-white hover:bg-violet-700 disabled:opacity-60 active:translate-y-0.5 transition-all cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>AI đang tạo...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="h-5 w-5" />
                    <span>Tạo bài AI ✨</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-2xl border-2 border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
              {error}
            </p>
          )}
        </form>
      </section>

      {/* GENERATED LESSON PREVIEW */}
      {generatedLesson && (
        <section className="rounded-[2rem] border-2 border-emerald-300 bg-white p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-3xl">
                {generatedLesson.iconEmoji}
              </div>
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Đã tạo xong &amp; lưu vào kho bài học của bé!
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                  {generatedLesson.title}
                </h2>
              </div>
            </div>

            <Link
              href={`/bai-hoc/${generatedLesson.slug}`}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3 text-sm sm:text-base font-black text-white hover:bg-emerald-600 active:translate-y-0.5 transition-all"
            >
              <span>Vào học bài này ngay! 🚀</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>

          <p className="text-sm font-semibold text-slate-600">
            🐰 {generatedLesson.aiTeacherIntro}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {generatedLesson.vocabCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() =>
                  speakBilingual(card.word, card.meaningVi, { enRate: 0.78 })
                }
                className={`rounded-2xl border-2 p-3 text-center transition-transform hover:scale-105 cursor-pointer ${card.cardBg}`}
              >
                <div className="text-3xl">{card.emoji}</div>
                <p className="text-sm font-black text-slate-900 mt-1 truncate">
                  {card.word}
                </p>
                <p className="text-[11px] font-bold text-slate-600 truncate flex items-center justify-center gap-1">
                  <Volume2 className="h-3 w-3 shrink-0" />
                  {card.meaningVi}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* SAVED AI LESSONS LIST */}
      <section className="space-y-4">
        <h2 className="text-xl font-black text-slate-900">
          Bộ sưu tập bài học AI của bé ({isReady ? progress.aiLessons.length : 0})
        </h2>

        {isReady && progress.aiLessons.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-amber-300 bg-white p-8 text-center text-sm font-bold text-slate-500">
            Chưa có bài học AI nào. Hãy chọn một chủ đề phía trên để Cô Thỏ AI
            tạo bài học đầu tiên cho bé nhé! ✨
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(isReady ? progress.aiLessons : []).map((lesson) => (
              <div
                key={lesson.slug}
                className="flex items-center justify-between gap-3 rounded-3xl border-2 border-violet-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-2xl">
                    {lesson.iconEmoji}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-black text-slate-900 truncate">
                      {lesson.title}
                    </p>
                    <p className="text-xs font-bold text-slate-500">
                      {KID_STAGE_META[lesson.stage].shortLabel} •{" "}
                      {lesson.vocabCards.length} từ vựng
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/bai-hoc/${lesson.slug}`}
                    className="rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-black text-white hover:bg-sky-600"
                  >
                    Học ngay
                  </Link>
                  <button
                    type="button"
                    onClick={() => deleteAiLesson(lesson.slug)}
                    aria-label="Xóa bài học AI"
                    className="rounded-xl border border-slate-200 p-2 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
