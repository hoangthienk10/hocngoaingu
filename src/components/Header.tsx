"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenCheck,
  CheckCircle2,
  Compass,
  LogIn,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLearningProgress } from "@/hooks/use-learning-progress";
import { AVATAR_COLOR_CLASSES } from "@/types/user";
import type { VocabTopic } from "@/types/vocab";

interface HeaderProps {
  topics: VocabTopic[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Header({ topics }: HeaderProps) {
  const pathname = usePathname();
  const { user, isAuthReady } = useAuth();
  const { isHydrated, getOverallStats } = useLearningProgress();
  const stats = getOverallStats(topics);

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
      active
        ? "bg-indigo-50 text-indigo-700"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-6 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 group focus:outline-none shrink-0"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-200 transition-transform group-hover:scale-105">
              <BookOpenCheck className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 leading-none">
                Lingo<span className="text-indigo-600">Flip</span>
              </span>
              <span className="text-[11px] font-medium text-slate-500 hidden md:block mt-0.5">
                Học tiếng Anh thông minh
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-1">
            <Link href="/" className={navLinkClass(pathname === "/")}>
              Chủ đề
            </Link>
            <Link
              href="/roadmap"
              className={navLinkClass(pathname === "/roadmap")}
            >
              <Compass className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Lộ trình</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div
            className="hidden sm:flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 text-xs font-semibold text-emerald-700"
            title="Tổng số từ vựng bạn đã đánh dấu thuộc"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>
              {isHydrated ? stats.totalLearned : 0}/{stats.totalWords}
            </span>
            <span className="hidden lg:inline font-medium text-emerald-600/90">
              từ đã thuộc
            </span>
          </div>

          {isAuthReady && user ? (
            <Link
              href="/profile"
              className={`inline-flex items-center gap-2 rounded-full border pl-1 pr-3 py-1 text-xs sm:text-sm font-semibold transition-all ${
                pathname === "/profile"
                  ? "border-indigo-300 bg-indigo-50 text-indigo-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-extrabold text-white ${AVATAR_COLOR_CLASSES[user.avatarColor]}`}
              >
                {getInitials(user.name)}
              </span>
              <span className="max-w-[90px] sm:max-w-[130px] truncate">
                {user.name}
              </span>
            </Link>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                href="/auth?tab=login"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <LogIn className="h-3.5 w-3.5 hidden sm:block" />
                <span>Đăng nhập</span>
              </Link>
              <Link
                href="/auth?tab=register"
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
              >
                <UserPlus className="h-3.5 w-3.5 hidden sm:block" />
                <span>Đăng ký</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
