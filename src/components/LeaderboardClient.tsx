"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Flame,
  Loader2,
  RefreshCw,
  Star,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import { getXpProgressToNextRank, XP_RANKS } from "@/lib/xp-ranks";
import { KID_STAGE_META, MASCOT_META, type KidStage, type MascotId } from "@/types/kids";

interface LeaderboardEntry {
  rank: number;
  userId: string;
  childName: string;
  stage: KidStage;
  mascot: MascotId;
  xp: number;
  totalStars: number;
  completedLessons: number;
  streakDays: number;
  rankTitle: string;
  rankEmoji: string;
  rankLevel: number;
  isCurrentUser: boolean;
}

interface LeaderboardResponse {
  ok: boolean;
  entries: LeaderboardEntry[];
  totalLearners: number;
  myEntry: LeaderboardEntry | null;
  xpToNextRankAbove: number | null;
}

const STAGE_TABS: Array<{ key: KidStage | "all"; label: string; emoji: string }> = [
  { key: "all", label: "Bảng chung tất cả", emoji: "🏆" },
  { key: "preschool", label: "3 – 5 tuổi", emoji: "🐣" },
  { key: "primary_1_2", label: "6 – 7 tuổi", emoji: "🎒" },
  { key: "primary_3_5", label: "8 – 10 tuổi", emoji: "🚀" },
];

export function LeaderboardClient() {
  const { account, isAuthReady } = useKidsAuth();
  const { progress } = useKidsProgress();
  const [stage, setStage] = useState<KidStage | "all">("all");
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadLeaderboard = useCallback(async (targetStage: KidStage | "all") => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/leaderboard?stage=${encodeURIComponent(targetStage)}&limit=50`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as LeaderboardResponse;
      if (res.ok && json.ok) {
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeaderboard(stage);
  }, [loadLeaderboard, stage]);

  const myXpInfo = getXpProgressToNextRank(progress.xp);
  const entries = data?.entries ?? [];
  const top3 = entries.slice(0, 3);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Hero Banner */}
      <section className="rounded-[2rem] border-2 border-amber-300 dark:border-amber-900 bg-gradient-to-br from-amber-100 via-orange-50 to-sky-100 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950/50 p-6 sm:p-9 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 dark:bg-slate-800 border border-amber-300 dark:border-amber-700 px-3.5 py-1 text-xs font-black text-amber-800 dark:text-amber-300">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              Bảng vinh danh học viên toàn hệ thống
            </span>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white leading-tight">
              Bảng Xếp Hạng Thành Tích Chung 🏆
            </h1>
            <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300 max-w-2xl">
              Học thêm nhiều bài từ <strong>Dễ → Trung bình → Nâng cao</strong>{" "}
              để tích lũy <strong>điểm kinh nghiệm (XP)</strong>, thăng danh
              hiệu và ghi tên lên bục vinh quang nhé!
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadLeaderboard(stage)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 hover:bg-amber-50 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              <span>Làm mới</span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-5 py-2.5 text-xs sm:text-sm font-black text-white hover:bg-emerald-600"
            >
              <span>Học kiếm XP</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Logged-in Student Personal Rank & XP Progress Card */}
        {isAuthReady && account && account.role !== "admin" && (
          <div className="rounded-3xl border-2 border-white dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-5 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 flex items-center gap-3.5">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-3xl shadow-xs ${MASCOT_META[account.mascot].bg}`}
              >
                {MASCOT_META[account.mascot].emoji}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
                  Vị trí của bé {account.childName}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                    {data?.myEntry ? `Hạng #${data.myEntry.rank}` : "Chưa xếp hạng"}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${myXpInfo.rank.badgeClass}`}
                  >
                    {myXpInfo.rank.emoji} {myXpInfo.rank.title}
                  </span>
                </div>
                {data?.xpToNextRankAbove && (
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    ⚡ Chỉ cần thêm {data.xpToNextRankAbove} XP nữa để vượt bạn
                    đứng trên!
                  </p>
                )}
              </div>
            </div>

            <div className="md:col-span-7 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black">
                <span className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400">
                  <Zap className="h-4 w-4 fill-amber-400 text-amber-500" />
                  {progress.xp.toLocaleString("vi-VN")} XP
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {myXpInfo.rank.nextXp
                    ? `Còn ${myXpInfo.remainingXp.toLocaleString("vi-VN")} XP lên Cấp ${myXpInfo.rank.level + 1}`
                    : "Đã đạt danh hiệu tối cao 👑"}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 transition-all duration-500"
                  style={{ width: `${myXpInfo.percent}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-600 dark:text-slate-300">
                <span>⭐ {progress.totalStars} sao vàng</span>
                <span>📚 {progress.completedSlugs.length} bài hoàn thành</span>
                <span>🔥 Chuỗi {progress.streakDays} ngày</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Stage Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {STAGE_TABS.map((tab) => {
            const active = stage === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStage(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-2xl border-2 px-4 py-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  active
                    ? "border-amber-500 bg-amber-500 text-white shadow-xs"
                    : "border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-amber-400"
                }`}
              >
                <span>{tab.emoji}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-500 dark:text-slate-400">
          <Users className="h-4 w-4 text-sky-500" />
          Tổng {data?.totalLearners ?? 0} học viên đang đua top
        </span>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="rounded-3xl border-2 border-amber-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
          <p className="text-sm font-bold">Đang tổng hợp bảng xếp hạng...</p>
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-3">
          <p className="text-5xl">🏆</p>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Chưa có học viên nào ở bảng này!
          </h2>
          <p className="text-sm font-semibold text-slate-500">
            Hãy là người đầu tiên hoàn thành bài học để giành ngôi Quán quân nhé!
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-6 py-3 text-sm font-black text-white"
          >
            Bắt đầu học ngay →
          </Link>
        </div>
      ) : (
        <>
          {/* TOP 3 PODIUM */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            {top3.map((entry, idx) => {
              const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : "🥉";
              const mascot = MASCOT_META[entry.mascot] ?? MASCOT_META.bunny;
              const stageInfo = KID_STAGE_META[entry.stage];
              const cardBorder =
                idx === 0
                  ? "border-amber-400 bg-gradient-to-b from-amber-50 to-white dark:from-amber-950/50 dark:to-slate-900 ring-4 ring-amber-200/70 dark:ring-amber-900/50 md:order-2 md:pb-8"
                  : idx === 1
                  ? "border-slate-300 bg-gradient-to-b from-slate-50 to-white dark:from-slate-800/70 dark:to-slate-900 md:order-1"
                  : "border-orange-300 bg-gradient-to-b from-orange-50/70 to-white dark:from-orange-950/40 dark:to-slate-900 md:order-3";

              return (
                <div
                  key={entry.userId}
                  className={`rounded-[2rem] border-2 p-6 text-center shadow-sm space-y-3 ${cardBorder}`}
                >
                  <div className="text-4xl leading-none">{medal}</div>
                  <div
                    className={`mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br text-3xl shadow-sm ${mascot.bg}`}
                  >
                    {mascot.emoji}
                  </div>
                  <div className="space-y-1">
                    <p className="text-lg font-black text-slate-900 dark:text-white truncate">
                      {entry.childName}
                      {entry.isCurrentUser ? " (Bé)" : ""}
                    </p>
                    <p className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                      {stageInfo.emoji} {stageInfo.shortLabel} •{" "}
                      {entry.rankEmoji} {entry.rankTitle}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-1.5 text-sm font-black text-white shadow-xs">
                    <Zap className="h-4 w-4 fill-white" />
                    <span>{entry.xp.toLocaleString("vi-VN")} XP</span>
                  </div>
                  <div className="flex items-center justify-center gap-3 text-xs font-bold text-slate-600 dark:text-slate-300 pt-1">
                    <span>⭐ {entry.totalStars}</span>
                    <span>•</span>
                    <span>📚 {entry.completedLessons} bài</span>
                    <span>•</span>
                    <span>🔥 {entry.streakDays} ngày</span>
                  </div>
                </div>
              );
            })}
          </section>

          {/* FULL RANKING TABLE */}
          <section className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
            <div className="border-b border-amber-100 dark:border-slate-800 px-5 py-4 flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-500" />
                Top {entries.length} học viên dẫn đầu
              </h2>
              <span className="text-xs font-bold text-slate-400">
                Xếp hạng theo Điểm kinh nghiệm (XP) → Sao vàng
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {entries.map((entry) => {
                const mascot = MASCOT_META[entry.mascot] ?? MASCOT_META.bunny;
                const stageInfo = KID_STAGE_META[entry.stage];
                return (
                  <div
                    key={entry.userId}
                    className={`flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 transition-colors ${
                      entry.isCurrentUser
                        ? "bg-sky-50/90 dark:bg-sky-950/50"
                        : "hover:bg-amber-50/40 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-black ${
                          entry.rank === 1
                            ? "bg-amber-400 text-white"
                            : entry.rank === 2
                            ? "bg-slate-300 text-slate-800"
                            : entry.rank === 3
                            ? "bg-orange-400 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        #{entry.rank}
                      </span>

                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl ${mascot.bg}`}
                      >
                        {mascot.emoji}
                      </span>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                            {entry.childName}
                          </p>
                          {entry.isCurrentUser && (
                            <span className="rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-black text-white">
                              Của bé
                            </span>
                          )}
                          <span
                            className={`hidden sm:inline-flex rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${stageInfo.badgeClass}`}
                          >
                            {stageInfo.emoji} {stageInfo.shortLabel}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          {entry.rankEmoji} {entry.rankTitle} •{" "}
                          {entry.completedLessons} bài học
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-5 shrink-0">
                      <span className="hidden md:inline-flex items-center gap-1 text-xs font-extrabold text-amber-600 dark:text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                        {entry.totalStars}
                      </span>
                      <span className="hidden md:inline-flex items-center gap-1 text-xs font-extrabold text-orange-600 dark:text-orange-400">
                        <Flame className="h-3.5 w-3.5 fill-orange-400 text-orange-500" />
                        {entry.streakDays}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-2xl bg-amber-100 dark:bg-amber-950 border border-amber-300 dark:border-amber-800 px-3 py-1.5 text-xs sm:text-sm font-black text-amber-800 dark:text-amber-300">
                        <Zap className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                        {entry.xp.toLocaleString("vi-VN")} XP
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* How to Earn XP & Rank Tiers Guide */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-3xl border-2 border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-500" />
            Cách tích lũy điểm kinh nghiệm (XP)
          </h3>
          <ul className="space-y-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
            <li>
              🌱 Hoàn thành bài <strong>Cấp 1 (Dễ)</strong>: nhận{" "}
              <strong className="text-emerald-600">+30 đến +50 XP</strong>
            </li>
            <li>
              🌿 Hoàn thành bài <strong>Cấp 2 (Trung bình)</strong>: nhận{" "}
              <strong className="text-sky-600">+50 đến +80 XP</strong>
            </li>
            <li>
              🌟 Hoàn thành bài <strong>Cấp 3 (Nâng cao)</strong>: nhận{" "}
              <strong className="text-violet-600">+70 đến +120 XP</strong>
            </li>
            <li>
              🔥 Học đều đặn mỗi ngày: thưởng thêm{" "}
              <strong className="text-orange-600">+5 XP × chuỗi ngày</strong>{" "}
              (tối đa +30 XP/bài) &amp; ôn bài cũ{" "}
              <strong>+15–20 XP</strong>!
            </li>
          </ul>
        </div>

        <div className="rounded-3xl border-2 border-violet-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="h-5 w-5 text-violet-500" />
            6 Cấp bậc danh hiệu học viên
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {XP_RANKS.map((r) => (
              <div
                key={r.level}
                className={`rounded-2xl border px-3 py-2 text-xs font-black ${r.badgeClass}`}
              >
                <p>
                  {r.emoji} {r.title}
                </p>
                <p className="text-[10px] opacity-80">
                  Từ {r.minXp.toLocaleString("vi-VN")} XP
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
