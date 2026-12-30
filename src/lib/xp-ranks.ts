import type { KidDifficulty } from "@/types/kids";

export interface XpRankMeta {
  level: number;
  title: string;
  emoji: string;
  minXp: number;
  nextXp: number | null;
  badgeClass: string;
}

export const XP_RANKS: XpRankMeta[] = [
  {
    level: 1,
    title: "Gà Con Tập Nói",
    emoji: "🥚",
    minXp: 0,
    nextXp: 200,
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
  },
  {
    level: 2,
    title: "Chú Chim Khám Phá",
    emoji: "🐣",
    minXp: 200,
    nextXp: 600,
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
  },
  {
    level: 3,
    title: "Nhà Thám Hiểm Nhí",
    emoji: "🦊",
    minXp: 600,
    nextXp: 1500,
    badgeClass: "bg-sky-100 text-sky-800 border-sky-300",
  },
  {
    level: 4,
    title: "Chiến Binh Từ Vựng",
    emoji: "🦁",
    minXp: 1500,
    nextXp: 3500,
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  {
    level: 5,
    title: "Phi Hành Gia Anh Ngữ",
    emoji: "🚀",
    minXp: 3500,
    nextXp: 8000,
    badgeClass: "bg-violet-100 text-violet-800 border-violet-300",
  },
  {
    level: 6,
    title: "Quán Quân Tiếng Anh",
    emoji: "👑",
    minXp: 8000,
    nextXp: null,
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300",
  },
];

export function getXpRank(xp: number): XpRankMeta {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  for (let i = XP_RANKS.length - 1; i >= 0; i--) {
    if (safeXp >= XP_RANKS[i].minXp) return XP_RANKS[i];
  }
  return XP_RANKS[0];
}

export function getXpProgressToNextRank(xp: number): {
  rank: XpRankMeta;
  percent: number;
  remainingXp: number;
} {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  const rank = getXpRank(safeXp);
  if (rank.nextXp === null) {
    return { rank, percent: 100, remainingXp: 0 };
  }
  const span = Math.max(1, rank.nextXp - rank.minXp);
  const earned = safeXp - rank.minXp;
  return {
    rank,
    percent: Math.min(100, Math.max(0, Math.round((earned / span) * 100))),
    remainingXp: Math.max(0, rank.nextXp - safeXp),
  };
}

export function getMaxXpForDifficulty(difficulty: KidDifficulty): number {
  if (difficulty === "hard") return 120;
  if (difficulty === "medium") return 80;
  return 50;
}

export function calculateLessonXpReward(params: {
  difficulty?: KidDifficulty;
  stars: number;
  isFirstCompletion: boolean;
  streakDays?: number;
}): number {
  const clampedStars = Math.max(1, Math.min(3, Math.round(params.stars || 1)));
  if (!params.isFirstCompletion) {
    // Encouraging review bonus XP when replaying completed lessons
    return clampedStars === 3 ? 20 : 15;
  }

  const diff = params.difficulty ?? "easy";
  let base = 30;
  if (diff === "easy") {
    base = clampedStars === 3 ? 50 : clampedStars === 2 ? 40 : 30;
  } else if (diff === "medium") {
    base = clampedStars === 3 ? 80 : clampedStars === 2 ? 65 : 50;
  } else {
    base = clampedStars === 3 ? 120 : clampedStars === 2 ? 95 : 70;
  }

  const streakBonus = Math.min(30, Math.max(0, (params.streakDays ?? 0) * 5));
  return base + streakBonus;
}
