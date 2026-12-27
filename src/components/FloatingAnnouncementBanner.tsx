"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  Megaphone,
  PartyPopper,
  X,
} from "lucide-react";
import { useKidsAuth } from "@/context/KidsAuthContext";
import type {
  AnnouncementRecord,
  AnnouncementVariant,
} from "@/types/announcement";

const DISMISSED_KEY = "tacb_dismissed_announcements_v1";
export const ANNOUNCEMENTS_REFRESH_EVENT = "tacb-announcements-updated";

const VARIANT_STYLES: Record<
  AnnouncementVariant,
  {
    wrapper: string;
    badge: string;
    badgeLabel: string;
    button: string;
    Icon: typeof Megaphone;
  }
> = {
  info: {
    wrapper:
      "border-sky-300 dark:border-sky-700 bg-white/95 dark:bg-slate-900/95 shadow-sky-200/50 dark:shadow-black/50",
    badge:
      "bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
    badgeLabel: "Thông báo mới",
    button: "bg-sky-500 border-sky-700 hover:bg-sky-600 text-white",
    Icon: Megaphone,
  },
  celebration: {
    wrapper:
      "border-emerald-300 dark:border-emerald-700 bg-white/95 dark:bg-slate-900/95 shadow-emerald-200/50 dark:shadow-black/50",
    badge:
      "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    badgeLabel: "Tin vui",
    button: "bg-emerald-500 border-emerald-700 hover:bg-emerald-600 text-white",
    Icon: PartyPopper,
  },
  promo: {
    wrapper:
      "border-amber-300 dark:border-amber-700 bg-gradient-to-br from-white via-amber-50/60 to-violet-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/60 shadow-amber-200/50 dark:shadow-black/50",
    badge:
      "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    badgeLabel: "Ưu đãi Pro / VIP",
    button: "bg-violet-600 border-violet-800 hover:bg-violet-700 text-white",
    Icon: Crown,
  },
  warning: {
    wrapper:
      "border-rose-300 dark:border-rose-700 bg-white/95 dark:bg-slate-900/95 shadow-rose-200/50 dark:shadow-black/50",
    badge:
      "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    badgeLabel: "Lưu ý quan trọng",
    button: "bg-rose-500 border-rose-700 hover:bg-rose-600 text-white",
    Icon: AlertTriangle,
  },
};

function readDismissedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DISMISSED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function saveDismissedId(id: string): string[] {
  const prev = readDismissedIds();
  const next = Array.from(new Set([...prev, id])).slice(-50);
  try {
    window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function FloatingAnnouncementBanner() {
  const { account, isAuthReady } = useKidsAuth();
  const [items, setItems] = useState<AnnouncementRecord[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [index, setIndex] = useState(0);

  const loadAnnouncements = useCallback(async () => {
    try {
      const res = await fetch("/api/announcements", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok: boolean;
        announcements?: AnnouncementRecord[];
      };
      if (data.ok && Array.isArray(data.announcements)) {
        setItems(data.announcements);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    setDismissedIds(readDismissedIds());
  }, []);

  useEffect(() => {
    if (!isAuthReady) return;
    void loadAnnouncements();

    const handleRefresh = () => void loadAnnouncements();
    window.addEventListener("focus", handleRefresh);
    window.addEventListener(ANNOUNCEMENTS_REFRESH_EVENT, handleRefresh);
    const interval = setInterval(handleRefresh, 60_000);

    return () => {
      window.removeEventListener("focus", handleRefresh);
      window.removeEventListener(ANNOUNCEMENTS_REFRESH_EVENT, handleRefresh);
      clearInterval(interval);
    };
  }, [account?.id, account?.plan, isAuthReady, loadAnnouncements]);

  const visibleItems = useMemo(
    () => items.filter((item) => !dismissedIds.includes(item.id)),
    [dismissedIds, items]
  );

  useEffect(() => {
    if (index >= visibleItems.length && visibleItems.length > 0) {
      setIndex(0);
    }
  }, [index, visibleItems.length]);

  if (visibleItems.length === 0) return null;

  const current = visibleItems[index] ?? visibleItems[0];
  const style = VARIANT_STYLES[current.variant] ?? VARIANT_STYLES.info;
  const Icon = style.Icon;

  const handleDismiss = () => {
    const next = saveDismissedId(current.id);
    setDismissedIds(next);
  };

  return (
    <aside
      role="region"
      aria-label="Thông báo nổi từ quản trị viên"
      className={`fixed bottom-4 right-4 z-50 w-[calc(100%-2rem)] max-w-sm rounded-3xl border-2 p-4 sm:p-5 shadow-xl backdrop-blur-md transition-all ${style.wrapper}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${style.badge}`}
        >
          <Icon className="h-3.5 w-3.5" />
          {style.badgeLabel}
        </span>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Đóng thông báo"
          className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2.5 space-y-1.5">
        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
          {current.title}
        </h3>
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
          {current.message}
        </p>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2">
        {current.ctaLabel && current.ctaUrl ? (
          current.ctaUrl.startsWith("/") ? (
            <Link
              href={current.ctaUrl}
              onClick={handleDismiss}
              className={`inline-flex items-center gap-1.5 rounded-2xl border-b-4 px-3.5 py-2 text-xs font-black transition-all active:translate-y-0.5 ${style.button}`}
            >
              <span>{current.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <a
              href={current.ctaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleDismiss}
              className={`inline-flex items-center gap-1.5 rounded-2xl border-b-4 px-3.5 py-2 text-xs font-black transition-all active:translate-y-0.5 ${style.button}`}
            >
              <span>{current.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          )
        ) : (
          <button
            type="button"
            onClick={handleDismiss}
            className="text-xs font-extrabold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
          >
            Đã hiểu ✓
          </button>
        )}

        {visibleItems.length > 1 && (
          <div className="flex items-center gap-1 text-[11px] font-black text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={() =>
                setIndex(
                  (prev) => (prev - 1 + visibleItems.length) % visibleItems.length
                )
              }
              aria-label="Thông báo trước"
              className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span>
              {index + 1}/{visibleItems.length}
            </span>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % visibleItems.length)}
              aria-label="Thông báo sau"
              className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
