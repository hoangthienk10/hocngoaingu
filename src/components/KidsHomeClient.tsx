"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Headphones,
  Lock,
  ShieldCheck,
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
  speakVietnamese,
} from "@/lib/speech";
import {
  computeStageUnlockMap,
  getStageCompletion,
  STAGE_ORDER,
} from "@/lib/stage-progression";
import {
  KID_STAGE_META,
  MASCOT_META,
  type KidLesson,
  type KidStage,
} from "@/types/kids";

interface KidsHomeClientProps {
  baseLessons: KidLesson[];
}

const SOUND_SPOTLIGHT_SAMPLES = [
  {
    word: "Apple",
    vi: "Quả táo",
    emoji: "🍎",
    bg: "bg-rose-50 border-rose-200 text-rose-900",
  },
  {
    word: "Dog",
    vi: "Chú chó con",
    emoji: "🐶",
    bg: "bg-amber-50 border-amber-200 text-amber-900",
  },
  {
    word: "Rainbow",
    vi: "Cầu vồng",
    emoji: "🌈",
    bg: "bg-sky-50 border-sky-200 text-sky-900",
  },
  {
    word: "Dinosaur",
    vi: "Khủng long",
    emoji: "🦕",
    bg: "bg-emerald-50 border-emerald-200 text-emerald-900",
  },
];

const LESSON_THEME_STYLES: Record<
  KidLesson["themeColor"],
  { card: string; badge: string; btn: string }
> = {
  rose: {
    card: "border-rose-200 dark:border-slate-700 hover:border-rose-400 bg-white dark:bg-slate-900",
    badge: "bg-rose-100 text-rose-700",
    btn: "bg-rose-500 border-rose-700 hover:bg-rose-600",
  },
  amber: {
    card: "border-amber-200 dark:border-slate-700 hover:border-amber-400 bg-white dark:bg-slate-900",
    badge: "bg-amber-100 text-amber-800",
    btn: "bg-amber-500 border-amber-700 hover:bg-amber-600",
  },
  sky: {
    card: "border-sky-200 dark:border-slate-700 hover:border-sky-400 bg-white dark:bg-slate-900",
    badge: "bg-sky-100 text-sky-800",
    btn: "bg-sky-500 border-sky-700 hover:bg-sky-600",
  },
  emerald: {
    card: "border-emerald-200 dark:border-slate-700 hover:border-emerald-400 bg-white dark:bg-slate-900",
    badge: "bg-emerald-100 text-emerald-800",
    btn: "bg-emerald-500 border-emerald-700 hover:bg-emerald-600",
  },
  violet: {
    card: "border-violet-200 dark:border-slate-700 hover:border-violet-400 bg-white dark:bg-slate-900",
    badge: "bg-violet-100 text-violet-800",
    btn: "bg-violet-500 border-violet-700 hover:bg-violet-600",
  },
  orange: {
    card: "border-orange-200 dark:border-slate-700 hover:border-orange-400 bg-white dark:bg-slate-900",
    badge: "bg-orange-100 text-orange-800",
    btn: "bg-orange-500 border-orange-700 hover:bg-orange-600",
  },
};

export function KidsHomeClient({ baseLessons }: KidsHomeClientProps) {
  const { account, isAuthReady, updateProfile } = useKidsAuth();
  const { progress, isReady, recordPlacementResult } = useKidsProgress();

  // Strictly personalized to child's own stage (preschool by default for guest)
  const accountStage: KidStage = account?.stage ?? "preschool";
  const [selectedStage, setSelectedStage] = useState<KidStage>(accountStage);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [speakingSpotlight, setSpeakingSpotlight] = useState(false);
  const [levelUpTarget, setLevelUpTarget] = useState<Exclude<
    KidStage,
    "preschool"
  > | null>(null);
  const [levelUpBanner, setLevelUpBanner] = useState<string | null>(null);

  // Sync default stage strictly to logged-in account's stage
  useEffect(() => {
    if (isAuthReady) {
      setSelectedStage(account?.stage ?? "preschool");
    }
  }, [account?.stage, isAuthReady]);

  const unlockMap = useMemo(
    () =>
      computeStageUnlockMap({
        accountStage,
        progress,
        accountEstimatedLevel: account?.estimatedLevel,
      }),
    [account?.estimatedLevel, accountStage, progress]
  );

  const allLessons = useMemo(
    () => [...(isReady ? progress.aiLessons : []), ...baseLessons],
    [baseLessons, isReady, progress.aiLessons]
  );

  // ONLY lessons belonging to the currently selected stage (never mixed!)
  const stageLessons = useMemo(
    () => allLessons.filter((l) => l.stage === selectedStage),
    [allLessons, selectedStage]
  );

  const currentStageMeta = KID_STAGE_META[selectedStage];
  const selectedGate = unlockMap[selectedStage];
  const currentStageCompletion = useMemo(
    () => getStageCompletion(selectedStage, progress.completedSlugs),
    [progress.completedSlugs, selectedStage]
  );

  // Next locked stage above account's current unlocked progress
  const nextLockedStage = useMemo<Exclude<KidStage, "preschool"> | null>(() => {
    if (!unlockMap.primary_1_2.unlocked) return "primary_1_2";
    if (!unlockMap.primary_3_5.unlocked) return "primary_3_5";
    return null;
  }, [unlockMap]);

  const mascot = account ? MASCOT_META[account.mascot] : MASCOT_META.bunny;
  const firstUnlockedLesson =
    allLessons.find((l) => l.stage === accountStage) ?? allLessons[0];
  const spotlightItem = SOUND_SPOTLIGHT_SAMPLES[spotlightIdx];

  const handlePlayHeroIntro = () => {
    const intro = account
      ? `Chào bé ${account.childName}! Hôm nay chúng mình cùng học tiếng Anh cấp ${KID_STAGE_META[accountStage].label} thật vui nhé!`
      : "Chào bé yêu! Chào mừng bé đến với Tiếng anh cho bé. Hãy chạm vào hình để nghe tiếng Anh và tiếng Việt nhé!";
    speakVietnamese(intro);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-7 sm:py-10 space-y-10">
      {/* HERO BANNER */}
      <section className="relative overflow-hidden rounded-[2rem] border-2 border-amber-200 dark:border-slate-800 bg-gradient-to-br from-sky-100 via-amber-50 to-rose-100 dark:from-slate-900 dark:via-slate-900 dark:to-sky-950 p-6 sm:p-10 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-white dark:border-slate-700 bg-white/85 dark:bg-slate-800 px-4 py-1.5 text-xs sm:text-sm font-extrabold text-orange-600 dark:text-amber-300 shadow-xs">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>
                  {isAuthReady && account
                    ? `Chương trình riêng cho ${account.childName} • ${KID_STAGE_META[accountStage].emoji} ${KID_STAGE_META[accountStage].shortLabel}`
                    : "Chương trình cá thể hóa cho Mầm non & Tiểu học"}
                </span>
              </div>

              <button
                type="button"
                onClick={handlePlayHeroIntro}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-white/90 dark:bg-slate-800 px-3.5 py-1.5 text-xs font-black text-amber-800 dark:text-amber-300 hover:bg-amber-50 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                🇻🇳 Nghe lời chào
              </button>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.15]">
              Học tiếng Anh thật vui mỗi ngày cùng{" "}
              <span className="text-sky-600 dark:text-sky-400">Tiếng anh</span>{" "}
              <span className="text-orange-500">cho bé!</span>
            </h1>

            <p className="text-sm sm:text-lg font-semibold text-slate-700 dark:text-slate-300 leading-relaxed max-w-2xl">
              Mỗi màn hình chỉ tập trung <strong>1 hình ảnh lớn — 1 từ vựng</strong>{" "}
              kèm giọng đọc <strong>Tiếng Anh &amp; Tiếng Việt</strong> chậm rõ,
              giúp các bé Mầm non &amp; Tiểu học dễ nhớ, không rối mắt!
            </p>

            {/* Chunky 3D Kid-Friendly CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Link
                href={`/bai-hoc/${firstUnlockedLesson.slug}`}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3.5 text-base font-black text-white shadow-sm hover:bg-emerald-600 active:translate-y-0.5 transition-all"
              >
                <span>
                  🚀 Vào học {KID_STAGE_META[accountStage].shortLabel} ngay
                </span>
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
              <p className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Phụ huynh có thể{" "}
                  <Link
                    href="/auth/register"
                    className="text-sky-700 dark:text-sky-400 underline underline-offset-4 hover:text-sky-900"
                  >
                    đăng ký tài khoản xác nhận qua đường link Email
                  </Link>{" "}
                  để lưu lộ trình riêng và sao vàng của bé.
                </span>
              </p>
            )}
          </div>

          {/* Right: SINGLE-FOCUS 1-WORD / 1-PICTURE SOUND CARD */}
          <div className="lg:col-span-5 rounded-3xl border-2 border-white dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-5 shadow-md space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl shadow-sm ${mascot.bg}`}
                >
                  {mascot.emoji}
                </div>
                <div>
                  <p className="text-sm font-black text-slate-900 dark:text-white">
                    Chạm 1 hình — Nghe nói ngay!
                  </p>
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Từ thử {spotlightIdx + 1}/{SOUND_SPOTLIGHT_SAMPLES.length}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Từ trước"
                  onClick={() =>
                    setSpotlightIdx(
                      (prev) =>
                        (prev - 1 + SOUND_SPOTLIGHT_SAMPLES.length) %
                        SOUND_SPOTLIGHT_SAMPLES.length
                    )
                  }
                  className="rounded-xl border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Từ tiếp theo"
                  onClick={() =>
                    setSpotlightIdx(
                      (prev) => (prev + 1) % SOUND_SPOTLIGHT_SAMPLES.length
                    )
                  }
                  className="rounded-xl border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                speakBilingual(spotlightItem.word, spotlightItem.vi, {
                  enRate: 0.78,
                  onStart: () => setSpeakingSpotlight(true),
                  onEnd: () => setSpeakingSpotlight(false),
                  onError: () => setSpeakingSpotlight(false),
                })
              }
              className={`w-full rounded-3xl border-2 border-b-4 p-6 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99] ${
                spotlightItem.bg
              } ${speakingSpotlight ? "ring-4 ring-sky-300 scale-[1.01]" : ""}`}
            >
              <span className="text-7xl leading-none">{spotlightItem.emoji}</span>
              <span className="text-2xl font-black text-slate-900 mt-1">
                {spotlightItem.word}
              </span>
              <span className="text-base font-extrabold text-orange-700">
                {spotlightItem.vi}
              </span>
            </button>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() =>
                  speakEnglish(spotlightItem.word, { rate: 0.76 })
                }
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-sky-500 border-b-4 border-sky-700 py-2 text-xs font-black text-white hover:bg-sky-600 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Anh
              </button>
              <button
                type="button"
                onClick={() => speakVietnamese(spotlightItem.vi)}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-500 border-b-4 border-amber-700 py-2 text-xs font-black text-white hover:bg-amber-600 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Việt
              </button>
              <button
                type="button"
                onClick={() =>
                  speakBilingual(spotlightItem.word, spotlightItem.vi, {
                    enRate: 0.78,
                  })
                }
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 py-2 text-xs font-black text-white hover:bg-emerald-600 cursor-pointer"
              >
                <Headphones className="h-3.5 w-3.5" />
                Anh-Việt
              </button>
            </div>
          </div>
        </div>
      </section>

      {levelUpBanner && (
        <div className="rounded-3xl border-2 border-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-5 py-4 flex items-center gap-3 text-sm font-black text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>{levelUpBanner}</span>
        </div>
      )}

      {/* PERSONALIZED 3-STAGE CURRICULUM ROADMAP */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Lộ trình học cá thể hóa theo cấp độ
            </h2>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
              Bé học tập trung đúng cấp độ hiện tại — hoàn thành hết bài hoặc
              vượt qua bài kiểm tra để mở khóa cấp cao hơn!
            </p>
          </div>

          {nextLockedStage && (
            <button
              type="button"
              onClick={() => setLevelUpTarget(nextLockedStage)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-amber-500 border-b-4 border-amber-700 px-4 py-2.5 text-xs sm:text-sm font-black text-white hover:bg-amber-600 active:translate-y-0.5 cursor-pointer"
            >
              <Award className="h-4 w-4" />
              <span>
                Thi vượt cấp lên {KID_STAGE_META[nextLockedStage].shortLabel}
              </span>
            </button>
          )}
        </div>

        {/* 3 Distinct Stage Stepper Cards (No Mixed "All" Tab!) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {STAGE_ORDER.map((stageKey, idx) => {
            const info = KID_STAGE_META[stageKey];
            const gate = unlockMap[stageKey];
            const comp = getStageCompletion(stageKey, progress.completedSlugs);
            const active = selectedStage === stageKey;

            return (
              <button
                key={stageKey}
                type="button"
                onClick={() => setSelectedStage(stageKey)}
                className={`text-left rounded-3xl border-2 p-4 transition-all cursor-pointer ${
                  active
                    ? gate.unlocked
                      ? "border-sky-500 bg-sky-50 dark:bg-sky-950/60 ring-4 ring-sky-100 dark:ring-sky-950"
                      : "border-amber-400 bg-amber-50 dark:bg-amber-950/40 ring-4 ring-amber-100 dark:ring-amber-950"
                    : gate.unlocked
                    ? "border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-sky-300"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 opacity-85 hover:opacity-100"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                    Cấp {idx + 1}
                  </span>
                  {gate.unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950 px-2.5 py-0.5 text-[11px] font-black text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      {comp.completed}/{comp.total} bài
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950 px-2.5 py-0.5 text-[11px] font-black text-amber-800 dark:text-amber-300">
                      <Lock className="h-3 w-3" />
                      Đang khóa
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>{info.emoji}</span>
                  <span>{info.label}</span>
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 line-clamp-2">
                  {gate.unlocked ? info.description : gate.reason}
                </p>
              </button>
            );
          })}
        </div>

        {/* STAGE CONTENT: LOCKED PANEL OR PERSONALIZED LESSONS GRID */}
        {!selectedGate.unlocked ? (
          <div className="rounded-[2rem] border-2 border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 p-7 sm:p-10 text-center shadow-xs space-y-5">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
              <Lock className="h-10 w-10" />
            </div>
            <div className="space-y-2 max-w-xl mx-auto">
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                Chương trình {currentStageMeta.emoji} {currentStageMeta.label}{" "}
                đang được khóa
              </h3>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                Để bé học vững từng cấp độ mà không bị quá sức, bé có thể mở
                khóa cấp <strong>{currentStageMeta.shortLabel}</strong> bằng 1
                trong 2 cách:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto text-left">
              <div className="rounded-2xl border-2 border-sky-100 dark:border-slate-800 bg-sky-50/60 dark:bg-slate-950 p-4 space-y-1">
                <p className="text-xs font-black text-sky-700 dark:text-sky-400">
                  Cách 1: Học hết cấp trước đó
                </p>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Tiến độ hiện tại: {selectedGate.prereqCompletedCount}/
                  {selectedGate.prereqTotalCount} bài học cơ bản. Hoàn thành đủ
                  sẽ tự động mở khóa!
                </p>
              </div>
              <div className="rounded-2xl border-2 border-emerald-100 dark:border-slate-800 bg-emerald-50/60 dark:bg-slate-950 p-4 space-y-1">
                <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                  Cách 2: Vượt qua bài kiểm tra lên cấp
                </p>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Làm nhanh 5 câu hỏi nghe &amp; nhìn hình (có giọng tiếng Việt).
                  Đạt ≥ 4/5 câu sẽ mở khóa ngay!
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              {selectedStage !== "preschool" && (
                <button
                  type="button"
                  onClick={() =>
                    setLevelUpTarget(
                      selectedStage as Exclude<KidStage, "preschool">
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3 text-sm font-black text-white hover:bg-emerald-600 cursor-pointer"
                >
                  <Award className="h-4 w-4" />
                  Làm bài kiểm tra mở khóa {currentStageMeta.shortLabel}
                </button>
              )}
              {selectedGate.prerequisiteStage && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedStage(selectedGate.prerequisiteStage!)
                  }
                  className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-5 py-3 text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  Quay lại học{" "}
                  {KID_STAGE_META[selectedGate.prerequisiteStage].shortLabel}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-800 px-4 py-3 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
              <span>
                Đang hiển thị riêng chương trình{" "}
                <strong className="text-sky-700 dark:text-sky-400">
                  {currentStageMeta.emoji} {currentStageMeta.label}
                </strong>{" "}
                ({stageLessons.length} bài)
              </span>
              <span className="text-emerald-700 dark:text-emerald-400 font-black">
                Tiến độ cơ bản: {currentStageCompletion.completed}/
                {currentStageCompletion.total} bài
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {stageLessons.map((lesson) => {
                const style =
                  LESSON_THEME_STYLES[lesson.themeColor] ??
                  LESSON_THEME_STYLES.sky;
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
                        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-50 dark:bg-slate-800 border-2 border-amber-100 dark:border-slate-700 text-4xl">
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
                        <h3 className="text-xl font-black text-slate-900 dark:text-white leading-snug">
                          {lesson.title}
                        </h3>
                        <div className="flex items-center gap-3 pt-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                          <span>{lesson.vocabCards.length} từ (học từng từ)</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {lesson.durationMinutes} phút
                          </span>
                        </div>
                      </div>

                      {/* 3-Star Progress Row */}
                      <div className="flex items-center justify-between rounded-2xl bg-amber-50/70 dark:bg-slate-800/80 border border-amber-100 dark:border-slate-700 px-3.5 py-2">
                        <span className="text-xs font-extrabold text-amber-800 dark:text-amber-300">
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
                                  : "text-slate-300 dark:text-slate-600"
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
                      <span>
                        {earnedStars > 0 ? "Ôn lại bài này" : "Vào học ngay"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* AI LESSON CREATOR SPOTLIGHT BANNER */}
      <section className="rounded-3xl border-2 border-violet-200 dark:border-slate-800 bg-gradient-to-r from-violet-100/80 via-white to-sky-100/80 dark:from-violet-950/60 dark:via-slate-900 dark:to-sky-950/60 p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-500 text-3xl text-white border-b-4 border-violet-700">
            🤖
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950 px-3 py-0.5 text-xs font-black text-violet-700 dark:text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              Hệ thống bài học thông minh bằng AI
            </span>
            <h2 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white">
              Tạo bài học AI theo đúng cấp {currentStageMeta.shortLabel} trong 3
              giây!
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
              AI tự sinh thẻ từ tập trung 1 hình — 1 từ, có giọng đọc Tiếng Anh
              + Tiếng Việt, truyện kể song ngữ và trò chơi săn sao phù hợp lứa
              tuổi.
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

      {/* LEVEL-UP TEST MODAL */}
      {levelUpTarget && (
        <StageLevelUpModal
          targetStage={levelUpTarget}
          onClose={() => setLevelUpTarget(null)}
          onPassed={({ targetStage, estimatedLevel, score }) => {
            recordPlacementResult({
              estimatedLevel,
              score,
              totalQuestions: 5,
            });
            if (account) {
              void updateProfile({ stage: targetStage });
            }
            setSelectedStage(targetStage);
            setLevelUpBanner(
              `🎉 Chúc mừng bé đã vượt qua bài kiểm tra và mở khóa chương trình ${KID_STAGE_META[targetStage].label}!`
            );
          }}
        />
      )}
    </div>
  );
}
