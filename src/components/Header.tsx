"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, CheckCircle2, Sparkles } from "lucide-react";
import { useLearningProgress } from "@/hooks/use-learning-progress";
import type { VocabTopic } from "@/types/vocab";

interface HeaderProps {
  topics: VocabTopic[];
}

export function Header({ topics }: HeaderProps) {
  const pathname = usePathname();
  const { isHydrated, getOverallStats } = useLearningProgress();
  const stats = getOverallStats(topics);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 group focus:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-200 transition-transform group-hover:scale-105">
            <BookOpenCheck className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 leading-none">
              Lingo<span className="text-indigo-600">Flip</span>
            </span>
            <span className="text-[11px] font-medium text-slate-500 hidden sm:block mt-0.5">
              Học tiếng Anh thông minh
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          {pathname !== "/" && (
            <Link
              href="/"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              Chủ đề
            </Link>
          )}
          <div
            className="flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 text-xs sm:text-sm font-semibold text-emerald-700"
            title="Tổng số từ vựng bạn đã đánh dấu thuộc"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              {isHydrated ? stats.totalLearned : 0}/{stats.totalWords}
            </span>
            <span className="hidden sm:inline font-medium text-emerald-600/90">
              từ đã thuộc
            </span>
          </div>
          {isHydrated && stats.overallPercentage === 100 && stats.totalWords > 0 && (
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
              <Sparkles className="h-3.5 w-3.5" />
              Hoàn thành!
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
