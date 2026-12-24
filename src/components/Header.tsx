"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  BookOpenCheck,
  Compass,
  Menu,
  Moon,
  Repeat,
  Sun,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useStudyStore } from "@/hooks/use-study-store";
import { AVATAR_COLOR_CLASSES } from "@/types/user";

const NAV_ITEMS = [
  { href: "/roadmap", label: "Lộ trình", icon: Compass },
  { href: "/lessons", label: "Bài học", icon: BookOpen },
  { href: "/review", label: "Ôn tập", icon: Repeat },
  { href: "/dashboard", label: "Tiến độ", icon: BarChart3 },
  { href: "/pricing", label: "Gói học", icon: null },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Header() {
  const pathname = usePathname();
  const { user, isAuthReady } = useAuth();
  const { theme, toggleTheme, isThemeReady } = useTheme();
  const { state, isReady } = useStudyStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-6 min-w-0">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 group focus:outline-none shrink-0"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-200 dark:shadow-none transition-transform group-hover:scale-105">
              <BookOpenCheck className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                Lingo<span className="text-indigo-600 dark:text-indigo-400">Flip</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 hidden sm:block mt-0.5">
                Self-Study English
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  <span>{item.label}</span>
                  {item.href === "/review" &&
                    isReady &&
                    state.notebook.length > 0 && (
                      <span className="ml-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                        {state.notebook.length}
                      </span>
                    )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark"
                ? "Chuyển sang chế độ sáng"
                : "Chuyển sang chế độ tối"
            }
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isThemeReady && theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* User / Guest Auth */}
          {isAuthReady && user ? (
            <Link
              href="/profile"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-1 pr-3 py-1 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-extrabold text-white ${AVATAR_COLOR_CLASSES[user.avatarColor]}`}
              >
                {getInitials(user.name)}
              </span>
              <span className="hidden sm:inline max-w-[110px] truncate">
                {user.name}
              </span>
            </Link>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5">
              <Link
                href="/auth/login"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Đăng nhập
              </Link>
              <Link
                href="/auth/register"
                className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                Đăng ký
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Mở menu điều hướng"
            className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                  active
                    ? "bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300"
                    : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {Icon && <Icon className="h-4 w-4" />}
                  {item.label}
                </span>
                {item.href === "/review" &&
                  isReady &&
                  state.notebook.length > 0 && (
                    <span className="rounded-full bg-indigo-100 dark:bg-indigo-900 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      {state.notebook.length}
                    </span>
                  )}
              </Link>
            );
          })}

          <Link
            href="/about"
            onClick={() => setMobileOpen(false)}
            className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"
          >
            Phương pháp &amp; Minh bạch
          </Link>

          {!user && (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Link
                href="/auth/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 py-2.5 text-center text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Đăng nhập
              </Link>
              <Link
                href="/auth/register"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-indigo-600 py-2.5 text-center text-sm font-semibold text-white"
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
