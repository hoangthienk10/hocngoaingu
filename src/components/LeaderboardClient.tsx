"use client";

import { useMemo, useState } from "react";
import {
  Award,
  BookOpenCheck,
  Crown,
  Flame,
  HeartHandshake,
  Medal,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useSocialStore } from "@/hooks/use-social-store";
import {
  AUDIENCE_LABELS,
  AVATAR_COLOR_CLASSES,
  type AudienceGroup,
} from "@/types/user";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function LeaderboardClient() {
  const { user } = useAuth();
  const { leaderboard, cheerStudent } = useSocialStore();

  const [audienceFilter, setAudienceFilter] = useState<AudienceGroup | "all">(
    "all"
  );
  const [sortBy, setSortBy] = useState<"xp" | "streak" | "lessons">("xp");

  const filtered = useMemo(() => {
    const base =
      audienceFilter === "all"
        ? leaderboard
        : leaderboard.filter((item) => item.audienceGroup === audienceFilter);

    return [...base].sort((a, b) => {
      if (sortBy === "streak") return b.streakDays - a.streakDays || b.xp - a.xp;
      if (sortBy === "lessons")
        return b.lessonsPassed - a.lessonsPassed || b.xp - a.xp;
      return b.xp - a.xp || b.streakDays - a.streakDays;
    });
  }, [audienceFilter, leaderboard, sortBy]);

  const topThree = filtered.slice(0, 3);
  const honoredStudents = useMemo(
    () => leaderboard.filter((item) => Boolean(item.honoredTitle)).slice(0, 4),
    [leaderboard]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3.5 py-1 text-xs font-extrabold text-amber-700 dark:text-amber-300">
          <Trophy className="h-3.5 w-3.5" />
          Bảng vàng thành tích &amp; Tuyên dương học viên
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Vinh danh nỗ lực tự học mỗi ngày
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Vượt bài kiểm tra, duy trì bài ôn nhanh đầu ngày và tích lũy điểm XP
          để ghi tên mình lên bảng xếp hạng &amp; nhận danh hiệu tuyên dương.
        </p>
      </div>

      {/* HALL OF FAME / HONORED SPOTLIGHT */}
      {honoredStudents.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
              Góc Tuyên dương Học viên Tiêu biểu
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {honoredStudents.map((student) => (
              <div
                key={student.userId}
                className="rounded-3xl border border-amber-200/90 dark:border-amber-800/70 bg-gradient-to-b from-amber-50/70 to-white dark:from-amber-950/25 dark:to-slate-900 p-5 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-extrabold text-white ${AVATAR_COLOR_CLASSES[student.avatarColor]}`}
                    >
                      {getInitials(student.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                        {student.name}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {AUDIENCE_LABELS[student.audienceGroup]} • CEFR{" "}
                        {student.cefrLevel}
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 dark:bg-amber-900/60 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:text-amber-200">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>{student.honoredTitle}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-amber-100 dark:border-amber-900/40">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    {student.xp} XP • {student.streakDays}d streak
                  </span>
                  <button
                    type="button"
                    onClick={() => cheerStudent(student.userId)}
                    className="inline-flex items-center gap-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-700 px-2.5 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-50 cursor-pointer"
                  >
                    <HeartHandshake className="h-3.5 w-3.5" />
                    <span>Chúc mừng ({student.cheersCount})</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TOP 3 PODIUM */}
      {topThree.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((entry, idx) => {
            const medalColors = [
              "border-amber-400 bg-amber-50/50 dark:bg-amber-950/20 text-amber-600",
              "border-slate-300 dark:border-slate-600 bg-slate-50/60 dark:bg-slate-900 text-slate-500",
              "border-orange-300 dark:border-orange-800 bg-orange-50/40 dark:bg-orange-950/20 text-orange-600",
            ];
            const rankLabels = ["Hạng 1 • Quán quân", "Hạng 2 • Á quân", "Hạng 3 • Quý quân"];

            return (
              <div
                key={entry.userId}
                className={`rounded-3xl border-2 p-6 text-center space-y-3 shadow-xs ${medalColors[idx]}`}
              >
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-900 px-3 py-1 text-xs font-extrabold shadow-xs">
                  <Medal className="h-4 w-4" />
                  <span>{rankLabels[idx]}</span>
                </div>

                <div
                  className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-base font-extrabold text-white shadow-sm ${AVATAR_COLOR_CLASSES[entry.avatarColor]}`}
                >
                  {getInitials(entry.name)}
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {entry.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {AUDIENCE_LABELS[entry.audienceGroup]} • CEFR{" "}
                    {entry.cefrLevel}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-4 pt-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-indigo-500" />
                    {entry.xp} XP
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-amber-500" />
                    {entry.streakDays} ngày
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <BookOpenCheck className="h-3.5 w-3.5 text-emerald-500" />
                    {entry.lessonsPassed} bài
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* FULL RANKING TABLE + FILTERS */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                "all",
                "primary",
                "middle",
                "high",
                "university",
                "working",
              ] as const
            ).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setAudienceFilter(grp)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  audienceFilter === grp
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {grp === "all" ? "Tất cả" : AUDIENCE_LABELS[grp]}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 p-1 gap-1 self-start">
            {(
              [
                { id: "xp", label: "Điểm XP" },
                { id: "streak", label: "Streak" },
                { id: "lessons", label: "Bài vượt qua" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
                  sortBy === opt.id
                    ? "bg-slate-900 dark:bg-indigo-600 text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                <th className="py-3 px-2">#</th>
                <th className="py-3 px-2">Học viên</th>
                <th className="py-3 px-2">Đối tượng</th>
                <th className="py-3 px-2">CEFR</th>
                <th className="py-3 px-2 text-right">Bài vượt</th>
                <th className="py-3 px-2 text-right">Streak</th>
                <th className="py-3 px-2 text-right">Điểm XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((row, idx) => {
                const isMe = user && row.userId === user.id;
                return (
                  <tr
                    key={row.userId}
                    className={
                      isMe
                        ? "bg-indigo-50/70 dark:bg-indigo-950/40 font-semibold"
                        : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    }
                  >
                    <td className="py-3.5 px-2 font-extrabold text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-extrabold text-white ${AVATAR_COLOR_CLASSES[row.avatarColor]}`}
                        >
                          {getInitials(row.name)}
                        </span>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">
                            {row.name}{" "}
                            {isMe && (
                              <span className="text-xs text-indigo-600 dark:text-indigo-400">
                                (Bạn)
                              </span>
                            )}
                          </p>
                          {row.honoredTitle && (
                            <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                              ★ {row.honoredTitle}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-2 text-xs text-slate-600 dark:text-slate-300">
                      {AUDIENCE_LABELS[row.audienceGroup]}
                    </td>
                    <td className="py-3.5 px-2">
                      <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                        {row.cefrLevel} ({row.cefrScore})
                      </span>
                    </td>
                    <td className="py-3.5 px-2 text-right font-semibold text-slate-700 dark:text-slate-300">
                      {row.lessonsPassed}
                    </td>
                    <td className="py-3.5 px-2 text-right font-semibold text-amber-600 dark:text-amber-400">
                      {row.streakDays}d
                    </td>
                    <td className="py-3.5 px-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">
                      {row.xp} XP
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
