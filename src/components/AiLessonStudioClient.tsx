"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Gift,
  Loader2,
  Lock,
  Shield,
  Sparkles,
  Trash2,
  UserPlus,
  Volume2,
  Wand2,
} from "lucide-react";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import { speakBilingual } from "@/lib/speech";
import { KID_STAGE_META, type KidLesson, type KidStage } from "@/types/kids";

const TOPIC_SUGGESTIONS = [
  { label: "Khủng long", emoji: "🦕" },
  { label: "Công chúa & Cổ tích", emoji: "👑" },
  { label: "Siêu nhân & Robot", emoji: "🦸" },
  { label: "Bóng đá & Thể thao", emoji: "⚽" },
  { label: "Vũ trụ & Các vì sao", emoji: "🚀" },
  { label: "Rừng xanh kỳ thú", emoji: "🦁" },
  { label: "Bãi biển mùa hè", emoji: "🏖️" },
  { label: "Bữa tiệc Âm nhạc", emoji: "🎵" },
  { label: "Rau củ vườn nhà", emoji: "🥕" },
  { label: "Xe cộ giao thông", emoji: "🚒" },
  { label: "Đại dương xanh", emoji: "🐳" },
  { label: "Ngày Tết Việt Nam", emoji: "🧧" },
];

export function AiLessonStudioClient() {
  const { account, isAuthReady } = useKidsAuth();
  const { progress, isReady, saveAiLesson, deleteAiLesson } = useKidsProgress();

  const isAdmin = account?.role === "admin";
  const accountStage: KidStage = account?.stage ?? "preschool";

  const [topic, setTopic] = useState("");
  const [stage, setStage] = useState<KidStage>(accountStage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedLesson, setGeneratedLesson] = useState<KidLesson | null>(
    null
  );

  useEffect(() => {
    if (isAuthReady && account) {
      setStage(account.stage);
    }
  }, [account, isAuthReady]);

  // Strict age isolation: regular learners only see AI lessons matching their own age group
  const visibleAiLessons = useMemo(() => {
    if (!isReady) return [];
    if (isAdmin) return progress.aiLessons;
    return progress.aiLessons.filter((l) => l.stage === accountStage);
  }, [accountStage, isAdmin, isReady, progress.aiLessons]);

  if (!isAuthReady) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-slate-500 font-bold">
        Đang mở Xưởng bài học AI...
      </div>
    );
  }

  // GUEST GATE: Must register / login to unlock AI Lesson Studio
  if (!account) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-[2rem] border-2 border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 p-7 sm:p-10 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400">
            <Lock className="h-10 w-10" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 dark:bg-violet-950 px-3 py-0.5 text-xs font-black text-violet-700 dark:text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              Tính năng dành cho thành viên
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Đăng ký tài khoản để mở Xưởng Bài Học AI!
            </h1>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
              Cô Thỏ AI sẽ tự tạo bài học theo sở thích của bé (Khủng long, Vũ
              trụ, Công chúa, Xe cộ...) chuẩn đúng độ tuổi với giọng đọc nữ /
              trẻ em đáng yêu ngay sau khi phụ huynh đăng ký tài khoản miễn phí!
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/auth/register?next=/ai-studio"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-600 border-b-4 border-violet-800 px-5 py-3.5 text-sm font-black text-white hover:bg-violet-700"
            >
              <UserPlus className="h-4 w-4" />
              Đăng ký miễn phí ngay
            </Link>
            <Link
              href="/auth/login?next=/ai-studio"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-5 py-3.5 text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
            >
              Đăng nhập
            </Link>
          </div>

          <div className="pt-1">
            <Link
              href="/#hoc-thu"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              <Gift className="h-3.5 w-3.5" />
              Hoặc học thử 1 bài miễn phí trên trang chủ trước
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ADMIN SEPARATION: Admin manages official lessons via /admin?tab=lessons (CMS),
  // NOT via the learner personal AI Studio!
  if (isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-[2rem] border-2 border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 p-7 sm:p-10 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400">
            <Shield className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 dark:bg-violet-950 px-3 py-0.5 text-xs font-black text-violet-700 dark:text-violet-300">
              Dành riêng cho Quản trị viên
            </span>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              Tạo &amp; Xuất bản bài học chính thức trong CMS
            </h1>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
              Khu vực này là Xưởng AI cá nhân dành cho học viên. Với tài khoản{" "}
              <strong>Admin</strong>, hãy sử dụng mục{" "}
              <strong>Quản lý bài học (CMS)</strong> để dùng Gemini AI soạn
              nháp, biên tập và xuất bản bài học mới cho toàn bộ người dùng theo
              từng độ tuổi.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
            <Link
              href="/admin?tab=lessons"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3.5 text-sm font-black text-white hover:bg-emerald-600"
            >
              <BookOpenCheck className="h-4 w-4" />
              Mở Quản lý bài học (CMS)
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-5 py-3.5 text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
            >
              Về Trung tâm Quản trị
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const lockedStageMeta = KID_STAGE_META[accountStage];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = topic.trim();
    if (cleaned.length < 2) {
      setError("Bé hoặc phụ huynh hãy nhập hoặc chọn 1 chủ đề nhé!");
      return;
    }

    const effectiveStage = isAdmin ? stage : accountStage;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/generate-lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: cleaned, stage: effectiveStage }),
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
      <section className="rounded-[2rem] border-2 border-violet-200 dark:border-slate-800 bg-gradient-to-br from-violet-100 via-white to-sky-100 dark:from-violet-950/60 dark:via-slate-900 dark:to-sky-950/60 p-6 sm:p-9 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-violet-500 text-4xl text-white border-b-4 border-violet-700 animate-float-slow">
            🐰
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-0.5 text-xs font-black text-white">
              <Sparkles className="h-3.5 w-3.5" />
              Xưởng Tạo Bài Học Bằng AI
            </span>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white">
              Cô Thỏ AI tạo bài học theo sở thích của {account.childName}!
            </h1>
            <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300">
              Nhập chủ đề bé yêu thích — AI tự động tạo bộ thẻ 1 hình – 1 từ,
              truyện kể song ngữ và trò chơi săn sao chuẩn độ tuổi{" "}
              <strong>{lockedStageMeta.ageRange}</strong>.
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleGenerate} className="space-y-5">
          {/* Quick Suggestion Chips */}
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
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
                      : "border-white dark:border-slate-700 bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-violet-300"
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
                className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
              >
                Hoặc tự nhập chủ đề bất kỳ
              </label>
              <input
                id="ai-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ví dụ: Khủng long, Vũ trụ, Ngày Tết, Siêu nhân..."
                className="w-full rounded-2xl border-2 border-violet-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm sm:text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label
                htmlFor="ai-stage"
                className="block text-xs font-extrabold text-slate-700 dark:text-slate-300"
              >
                Độ tuổi của bé
              </label>
              {isAdmin ? (
                <select
                  id="ai-stage"
                  value={stage}
                  onChange={(e) => setStage(e.target.value as KidStage)}
                  className="w-full rounded-2xl border-2 border-violet-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-3 text-sm font-extrabold text-slate-800 dark:text-white focus:border-violet-500 focus:outline-none"
                >
                  {(["preschool", "primary_1_2", "primary_3_5"] as KidStage[]).map(
                    (key) => (
                      <option key={key} value={key}>
                        {KID_STAGE_META[key].emoji} {KID_STAGE_META[key].label}
                      </option>
                    )
                  )}
                </select>
              ) : (
                <div
                  id="ai-stage"
                  className="flex h-[50px] items-center gap-2 rounded-2xl border-2 border-violet-200 dark:border-slate-700 bg-violet-50/70 dark:bg-slate-900 px-3.5 text-sm font-black text-violet-900 dark:text-violet-200"
                >
                  <span>{lockedStageMeta.emoji}</span>
                  <span className="truncate">{lockedStageMeta.label}</span>
                </div>
              )}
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
        <section className="rounded-[2rem] border-2 border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-3xl">
                {generatedLesson.iconEmoji}
              </div>
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Đã tạo xong &amp; lưu vào kho bài học của bé!
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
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

          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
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
        <h2 className="text-xl font-black text-slate-900 dark:text-white">
          Bộ sưu tập bài học AI độ tuổi {lockedStageMeta.ageRange} (
          {visibleAiLessons.length})
        </h2>

        {isReady && visibleAiLessons.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-amber-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-sm font-bold text-slate-500 dark:text-slate-400">
            Chưa có bài học AI nào cho độ tuổi {lockedStageMeta.ageRange}. Hãy
            chọn một chủ đề phía trên để Cô Thỏ AI tạo bài học đầu tiên cho bé
            nhé! ✨
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleAiLessons.map((lesson) => (
              <div
                key={lesson.slug}
                className="flex items-center justify-between gap-3 rounded-3xl border-2 border-violet-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-50 dark:bg-violet-950 text-2xl">
                    {lesson.iconEmoji}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                      {lesson.title}
                    </p>
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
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
                    className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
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
