"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  Sparkles,
  Star,
  Volume2,
  Wand2,
} from "lucide-react";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import { speakEnglish } from "@/lib/speech";
import {
  KID_STAGE_META,
  MASCOT_META,
  type KidLesson,
  type KidStage,
} from "@/types/kids";

interface KidsHomeClientProps {
  baseLessons: KidLesson[];
}

const SOUND_BOARD_SAMPLES = [
  { word: "Apple", vi: "Quả táo", emoji: "🍎", bg: "bg-rose-100 border-rose-300 text-rose-900" },
  { word: "Dog", vi: "Chú chó", emoji: "🐶", bg: "bg-amber-100 border-amber-300 text-amber-900" },
  { word: "Rainbow", vi: "Cầu vồng", emoji: "🌈", bg: "bg-sky-100 border-sky-300 text-sky-900" },
  { word: "Dinosaur", vi: "Khủng long", emoji: "🦕", bg: "bg-emerald-100 border-emerald-300 text-emerald-900" },
];

const LESSON_THEME_STYLES: Record<
  KidLesson["themeColor"],
  { card: string; badge: string; btn: string }
> = {
  rose: {
    card: "border-rose-200 hover:border-rose-400 bg-white",
    badge: "bg-rose-100 text-rose-700",
    btn: "bg-rose-500 border-rose-700 hover:bg-rose-600",
  },
  amber: {
    card: "border-amber-200 hover:border-amber-400 bg-white",
    badge: "bg-amber-100 text-amber-800",
    btn: "bg-amber-500 border-amber-700 hover:bg-amber-600",
  },
  sky: {
    card: "border-sky-200 hover:border-sky-400 bg-white",
    badge: "bg-sky-100 text-sky-800",
    btn: "bg-sky-500 border-sky-700 hover:bg-sky-600",
  },
  emerald: {
    card: "border-emerald-200 hover:border-emerald-400 bg-white",
    badge: "bg-emerald-100 text-emerald-800",
    btn: "bg-emerald-500 border-emerald-700 hover:bg-emerald-600",
  },
  violet: {
    card: "border-violet-200 hover:border-violet-400 bg-white",
    badge: "bg-violet-100 text-violet-800",
    btn: "bg-violet-500 border-violet-700 hover:bg-violet-600",
  },
  orange: {
    card: "border-orange-200 hover:border-orange-400 bg-white",
    badge: "bg-orange-100 text-orange-800",
    btn: "bg-orange-500 border-orange-700 hover:bg-orange-600",
  },
};

export function KidsHomeClient({ baseLessons }: KidsHomeClientProps) {
  const { account, isAuthReady } = useKidsAuth();
  const { progress, isReady } = useKidsProgress();
  const [selectedStage, setSelectedStage] = useState<KidStage | "all">("all");
  const [activeSoundWord, setActiveSoundWord] = useState<string | null>(null);

  const allLessons = useMemo(
    () => [...(isReady ? progress.aiLessons : []), ...baseLessons],
    [baseLessons, isReady, progress.aiLessons]
  );

  const filteredLessons = useMemo(
    () =>
      selectedStage === "all"
        ? allLessons
        : allLessons.filter((l) => l.stage === selectedStage),
    [allLessons, selectedStage]
  );

  const mascot = account ? MASCOT_META[account.mascot] : MASCOT_META.bunny;
  const firstLesson =
    (account
      ? allLessons.find((l) => l.stage === account.stage)
      : allLessons[0]) ?? allLessons[0];

  const handleTapSound = (word: string) => {
    speakEnglish(word, {
      rate: 0.78,
      onStart: () => setActiveSoundWord(word),
      onEnd: () => setActiveSoundWord((prev) => (prev === word ? null : prev)),
      onError: () => setActiveSoundWord(null),
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-7 sm:py-10 space-y-10">
      {/* HERO BANNER */}
      <section className="relative overflow-hidden rounded-[2rem] border-2 border-amber-200 bg-gradient-to-br from-sky-100 via-amber-50 to-rose-100 p-6 sm:p-10 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-white bg-white/85 px-4 py-1.5 text-xs sm:text-sm font-extrabold text-orange-600 shadow-xs">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span>
                {isAuthReady && account
                  ? `Chào mừng ${account.childName} trở lại cùng ${mascot.name}!`
                  : "Dành cho học sinh Mầm non (3–5 tuổi) & Tiểu học (Lớp 1–5)"}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 leading-[1.15]">
              Học tiếng Anh thật vui mỗi ngày cùng{" "}
              <span className="text-sky-600">Tiếng anh</span>{" "}
              <span className="text-orange-500">cho bé!</span>
            </h1>

            <p className="text-sm sm:text-lg font-semibold text-slate-700 leading-relaxed max-w-2xl">
              Chạm vào hình ảnh để nghe giọng đọc chậm rõ, nghe truyện kể song
              ngữ, chơi trò chơi săn sao vàng ⭐ và tạo bài học mới bằng{" "}
              <strong className="text-violet-700">Cô Thỏ AI</strong> theo đúng
              chủ đề bé yêu thích!
            </p>

            {/* Chunky 3D Kid-Friendly CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Link
                href={`/bai-hoc/${firstLesson.slug}`}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3.5 text-base font-black text-white shadow-sm hover:bg-emerald-600 active:translate-y-0.5 transition-all"
              >
                <span>🚀 Bắt đầu học ngay</span>
                <ArrowRight className="h-5 w-5" />
              </Link>

              <Link
                href="/ai-studio"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-500 border-b-4 border-violet-700 px-6 py-3.5 text-base font-black text-white shadow-sm hover:bg-violet-600 active:translate-y-0.5 transition-all"
              >
                <Wand2 className="h-5 w-5" />
                <span>Tạo bài học bằng AI ✨</span>
              </Link>
            </div>

            {!account && (
              <p className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Phụ huynh có thể{" "}
                  <Link
                    href="/auth/register"
                    className="text-sky-700 underline underline-offset-4 hover:text-sky-900"
                  >
                    đăng ký tài khoản xác thực bằng Email hoặc Số điện thoại
                  </Link>{" "}
                  để lưu sao vàng của bé.
                </span>
              </p>
            )}
          </div>

          {/* Right: Interactive Mini Sound Board "Chạm là nói ngay!" */}
          <div className="lg:col-span-5 rounded-3xl border-2 border-white bg-white/90 p-5 shadow-md space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl shadow-sm animate-float-slow ${mascot.bg}`}
              >
                {mascot.emoji}
              </div>
              <div>
                <p className="text-sm font-black text-slate-900">
                  Chạm hình — Nghe nói ngay! 🔊
                </p>
                <p className="text-xs font-semibold text-slate-500">
                  Bé bấm thử từng thẻ bên dưới nhé
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {SOUND_BOARD_SAMPLES.map((item) => {
                const speaking = activeSoundWord === item.word;
                return (
                  <button
                    key={item.word}
                    type="button"
                    onClick={() => handleTapSound(item.word)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-b-4 p-4 transition-all cursor-pointer active:translate-y-0.5 ${item.bg} ${
                      speaking ? "scale-105 ring-4 ring-amber-300" : ""
                    }`}
                  >
                    <span className="text-4xl">{item.emoji}</span>
                    <span className="text-base font-black mt-1">
                      {item.word}
                    </span>
                    <span className="text-xs font-bold opacity-80 flex items-center gap-1">
                      <Volume2 className="h-3 w-3" />
                      {item.vi}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* AI LESSON CREATOR SPOTLIGHT BANNER */}
      <section className="rounded-3xl border-2 border-violet-200 bg-gradient-to-r from-violet-100/80 via-white to-sky-100/80 p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-500 text-3xl text-white border-b-4 border-violet-700">
            🤖
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-0.5 text-xs font-black text-violet-700">
              <Sparkles className="h-3.5 w-3.5" />
              Hệ thống bài học thông minh bằng AI
            </span>
            <h2 className="text-lg sm:text-2xl font-black text-slate-900">
              Bé thích Khủng long, Vũ trụ hay Xe cứu hỏa? AI tạo bài học riêng
              trong 3 giây!
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-slate-600">
              Tự động sinh thẻ từ có hình minh họa + phát âm chuẩn + truyện kể
              song ngữ + trò chơi săn sao theo đúng độ tuổi của bé.
            </p>
          </div>
        </div>

        <Link
          href="/ai-studio"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-violet-600 border-b-4 border-violet-800 px-5 py-3 text-sm font-black text-white hover:bg-violet-700 active:translate-y-0.5 transition-all"
        >
          <Wand2 className="h-4 w-4" />
          Mở Xưởng Bài Học AI
        </Link>
      </section>

      {/* STAGE FILTER & LESSONS LIBRARY */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Kho bài học vui nhộn ({filteredLessons.length} bài)
            </h2>
            <p className="text-sm font-semibold text-slate-600 mt-1">
              Chọn đúng lứa tuổi để bé học nhẹ nhàng, không áp lực
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedStage("all")}
              className={`rounded-2xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                selectedStage === "all"
                  ? "bg-slate-900 border-slate-900 text-white"
                  : "bg-white border-amber-200 text-slate-700 hover:bg-amber-50"
              }`}
            >
              🌟 Tất cả
            </button>
            {(["preschool", "primary_1_2", "primary_3_5"] as KidStage[]).map(
              (stageKey) => {
                const info = KID_STAGE_META[stageKey];
                return (
                  <button
                    key={stageKey}
                    type="button"
                    onClick={() => setSelectedStage(stageKey)}
                    className={`rounded-2xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                      selectedStage === stageKey
                        ? "bg-sky-500 border-sky-600 text-white"
                        : "bg-white border-amber-200 text-slate-700 hover:bg-amber-50"
                    }`}
                  >
                    {info.emoji} {info.shortLabel}
                  </button>
                );
              }
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredLessons.map((lesson) => {
            const style =
              LESSON_THEME_STYLES[lesson.themeColor] ?? LESSON_THEME_STYLES.sky;
            const stageInfo = KID_STAGE_META[lesson.stage];
            const earnedStars = isReady
              ? progress.starsByLesson[lesson.slug] ?? 0
              : 0;

            return (
              <article
                key={lesson.slug}
                className={`flex flex-col justify-between rounded-3xl border-2 p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-md ${style.card}`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-50 border-2 border-amber-100 text-4xl">
                      {lesson.iconEmoji}
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${stageInfo.badgeClass}`}
                      >
                        {stageInfo.emoji} {stageInfo.shortLabel}
                      </span>
                      {lesson.aiGenerated && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-2.5 py-0.5 text-[10px] font-black text-white">
                          <Sparkles className="h-3 w-3" />
                          Bài học AI
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                      {lesson.englishTitle}
                    </p>
                    <h3 className="text-xl font-black text-slate-900 leading-snug">
                      {lesson.title}
                    </h3>
                    <div className="flex items-center gap-3 pt-1 text-xs font-bold text-slate-500">
                      <span>{lesson.vocabCards.length} thẻ từ</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {lesson.durationMinutes} phút
                      </span>
                    </div>
                  </div>

                  {/* 3-Star Progress Row */}
                  <div className="flex items-center justify-between rounded-2xl bg-amber-50/70 border border-amber-100 px-3.5 py-2">
                    <span className="text-xs font-extrabold text-amber-800">
                      {earnedStars > 0
                        ? `Bé đạt ${earnedStars}/3 sao`
                        : "Chưa săn sao"}
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`h-5 w-5 ${
                            n <= earnedStars
                              ? "fill-amber-400 text-amber-500"
                              : "text-slate-300"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <Link
                  href={`/bai-hoc/${lesson.slug}`}
                  className={`mt-5 w-full inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 px-5 py-3 text-sm font-black text-white active:translate-y-0.5 transition-all ${style.btn}`}
                >
                  <span>{earnedStars > 0 ? "Chơi & học lại" : "Vào học ngay"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
