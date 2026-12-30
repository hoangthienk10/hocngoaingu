"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  BookOpenCheck,
  Flame,
  Gift,
  Globe,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Shield,
  Sparkles,
  Star,
  Sun,
  Trophy,
  UserPlus,
  X,
  Zap,
} from "lucide-react";
import {
  FACEBOOK_COMMUNITY_URL,
  FacebookIcon,
} from "@/components/FacebookCommunityButton";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import { MASCOT_META } from "@/types/kids";

export function KidsHeader() {
  const pathname = usePathname();
  const { account, isAuthReady, logout } = useKidsAuth();
  const { theme, isThemeReady, toggleTheme } = useTheme();
  const { progress, isReady } = useKidsProgress();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isLoggedIn = isAuthReady && Boolean(account);
  const isAdmin = isAuthReady && account?.role === "admin";
  const mascotInfo = account ? MASCOT_META[account.mascot] : MASCOT_META.bunny;

  // Separate navigation completely for Admin Operations vs Learner vs Guest
  const navItems = isAdmin
    ? [
        { href: "/admin", label: "Trung tâm Quản trị", icon: Shield, locked: false },
        {
          href: "/admin?tab=lessons",
          label: "Quản lý bài học",
          icon: BookOpenCheck,
          locked: false,
        },
        {
          href: "/admin?tab=announcements",
          label: "Thông báo",
          icon: Megaphone,
          locked: false,
        },
        { href: "/", label: "Tổng quan web", icon: Globe, locked: false },
      ]
    : isLoggedIn
    ? [
        { href: "/", label: "Bài học của bé", icon: BookOpen, locked: false },
        {
          href: "/bang-xep-hang",
          label: "Bảng xếp hạng",
          icon: Trophy,
          locked: false,
        },
        {
          href: "/ai-studio",
          label: "Tạo bài AI",
          icon: Sparkles,
          locked: false,
        },
      ]
    : [
        { href: "/", label: "Giới thiệu", icon: BookOpen, locked: false },
        {
          href: "/#hoc-thu",
          label: "Học thử",
          icon: Gift,
          locked: false,
        },
        {
          href: "/bang-xep-hang",
          label: "Xếp hạng",
          icon: Trophy,
          locked: false,
        },
        { href: "/ai-studio", label: "Tạo bài AI", icon: Sparkles, locked: true },
      ];

  return (
    <header className="relative border-b-2 border-amber-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 sm:h-18 max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <Link
            href={isAdmin ? "/admin" : "/"}
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 sm:gap-2.5 group min-w-0"
          >
            <div
              className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl text-xl sm:text-2xl shadow-sm border-b-4 transition-transform group-hover:scale-105 ${
                isAdmin
                  ? "bg-gradient-to-br from-violet-500 to-indigo-600 border-indigo-800 text-white"
                  : "bg-gradient-to-br from-amber-400 via-orange-400 to-rose-400 border-orange-500"
              }`}
            >
              {isAdmin ? <Shield className="h-5 w-5 sm:h-6 sm:w-6" /> : "🐣"}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[15px] sm:text-xl font-black tracking-tight text-slate-900 dark:text-white leading-none whitespace-nowrap">
                Tiếng anh <span className="text-orange-500">cho bé</span>
              </span>
              <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 hidden sm:block mt-0.5">
                {isAdmin
                  ? "Cổng Quản trị & Điều hành hệ thống"
                  : "Mầm non & Tiểu học • Học cùng AI"}
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const basePath = item.href.split("?")[0];
              const active =
                !item.href.includes("?") &&
                (pathname === basePath ||
                  (basePath !== "/" && pathname.startsWith(basePath)));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-sm font-extrabold transition-all whitespace-nowrap ${
                    active
                      ? isAdmin
                        ? "bg-violet-100 dark:bg-violet-950 text-violet-800 dark:text-violet-300 border-2 border-violet-300 dark:border-violet-700"
                        : "bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border-2 border-sky-300 dark:border-sky-700"
                      : "text-slate-600 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white border-2 border-transparent"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.locked && (
                    <Lock className="h-3.5 w-3.5 text-amber-500" />
                  )}
                </Link>
              );
            })}

            {/* Facebook Community Link (desktop xl+ for admin, lg+ for learners/guests) */}
            <a
              href={FACEBOOK_COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`${
                isAdmin ? "hidden xl:inline-flex" : "hidden lg:inline-flex"
              } items-center gap-1.5 rounded-2xl border-2 border-[#1877F2]/25 bg-[#1877F2]/10 dark:bg-blue-950/60 px-3.5 py-2 text-sm font-extrabold text-[#1877F2] dark:text-blue-300 hover:bg-[#1877F2] hover:text-white transition-all whitespace-nowrap`}
            >
              <FacebookIcon className="h-4 w-4" />
              <span>Cộng đồng</span>
            </a>
          </nav>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark"
                ? "Chuyển sang giao diện sáng"
                : "Chuyển sang giao diện tối"
            }
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl border-2 border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isThemeReady && theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Stars, XP & Streak Counter: ONLY for learners & guests (NEVER for Admin!) */}
          {!isAdmin && (
            <Link
              href="/bang-xep-hang"
              title="Xem bảng xếp hạng điểm kinh nghiệm (XP)"
              className="flex items-center gap-1.5 sm:gap-2 rounded-2xl border-2 border-amber-200 dark:border-slate-700 bg-amber-50 dark:bg-slate-900 px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-black text-amber-700 dark:text-amber-300 hover:border-amber-400 transition-colors"
            >
              <span className="inline-flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 fill-amber-400 text-orange-500" />
                {isReady ? progress.xp : 0}
              </span>
              <span className="inline-flex items-center gap-1 border-l border-amber-200 dark:border-slate-700 pl-1.5 sm:pl-2">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                {isReady ? progress.totalStars : 0}
              </span>
              {isReady && progress.streakDays > 0 && (
                <span className="hidden sm:inline-flex items-center gap-0.5 text-orange-600 dark:text-orange-400 border-l border-amber-200 dark:border-slate-700 pl-2">
                  <Flame className="h-4 w-4 fill-orange-400 text-orange-500" />
                  {progress.streakDays}
                </span>
              )}
            </Link>
          )}

          {isAuthReady && account ? (
            isAdmin ? (
              /* Admin Operator Badge + Quick Logout */
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-2 rounded-2xl border-2 border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/60 px-3 py-1.5 text-xs sm:text-sm font-black text-violet-800 dark:text-violet-200 hover:bg-violet-100 transition-colors"
                >
                  <Shield className="h-4 w-4 text-violet-600 dark:text-violet-400 shrink-0" />
                  <span className="max-w-[110px] truncate">
                    {account.childName}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Đăng xuất tài khoản quản trị"
                  aria-label="Đăng xuất"
                  className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl border-2 border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              /* Regular Learner Profile Pill */
              <Link
                href="/ho-so"
                className="hidden sm:inline-flex items-center gap-2 rounded-2xl border-2 border-sky-200 dark:border-slate-700 bg-sky-50 dark:bg-slate-900 pl-1.5 pr-3 py-1 text-xs sm:text-sm font-extrabold text-sky-900 dark:text-slate-100 hover:bg-sky-100 dark:hover:bg-slate-800 transition-colors"
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br text-base ${mascotInfo.bg}`}
                >
                  {mascotInfo.emoji}
                </span>
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {account.childName}
                </span>
              </Link>
            )
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/auth/login"
                className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Đăng nhập
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-1.5 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-4 py-2 text-xs sm:text-sm font-extrabold text-white hover:bg-sky-600 active:translate-y-0.5 transition-all"
              >
                <UserPlus className="h-4 w-4" />
                Đăng ký
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Mở menu"
            className="md:hidden flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl border-2 border-amber-200 dark:border-slate-700 bg-amber-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t-2 border-amber-100 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-extrabold text-slate-800 dark:text-slate-100 hover:bg-amber-50 dark:hover:bg-slate-900"
              >
                <Icon
                  className={`h-4 w-4 ${
                    isAdmin
                      ? "text-violet-600 dark:text-violet-400"
                      : "text-sky-600 dark:text-sky-400"
                  }`}
                />
                <span>{item.label}</span>
                {item.locked && (
                  <Lock className="h-3.5 w-3.5 text-amber-500 ml-auto" />
                )}
              </Link>
            );
          })}

          <a
            href={FACEBOOK_COMMUNITY_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 rounded-2xl bg-[#1877F2]/10 dark:bg-blue-950/60 border border-[#1877F2]/25 px-4 py-3 text-sm font-extrabold text-[#1877F2] dark:text-blue-300 hover:bg-[#1877F2]/15"
          >
            <FacebookIcon className="h-4 w-4 shrink-0" />
            <span>Tham gia Cộng đồng Facebook</span>
          </a>

          {account ? (
            isAdmin ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void logout();
                }}
                className="w-full flex items-center gap-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 px-4 py-3 text-sm font-extrabold text-rose-700 dark:text-rose-300 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Đăng xuất ({account.childName})</span>
              </button>
            ) : (
              <Link
                href="/ho-so"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-2xl bg-sky-50 dark:bg-slate-900 px-4 py-3 text-sm font-extrabold text-sky-800 dark:text-sky-300"
              >
                <span>{mascotInfo.emoji}</span>
                Góc của {account.childName}
              </Link>
            )
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-amber-100 dark:border-slate-800">
              <Link
                href="/auth/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 py-2.5 text-center text-sm font-extrabold text-slate-700 dark:text-slate-200"
              >
                Đăng nhập
              </Link>
              <Link
                href="/auth/register"
                onClick={() => setMobileOpen(false)}
                className="rounded-2xl bg-sky-500 border-b-4 border-sky-700 py-2.5 text-center text-sm font-extrabold text-white"
              >
                Đăng ký Email
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
