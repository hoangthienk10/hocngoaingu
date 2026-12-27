"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Crown,
  Megaphone,
  PartyPopper,
  Sparkles,
  X,
} from "lucide-react";
import { useKidsAuth } from "@/context/KidsAuthContext";
import type {
  AnnouncementRecord,
  AnnouncementVariant,
} from "@/types/announcement";

const DISMISSED_KEY = "tacb_dismissed_announcements_v1";
export const ANNOUNCEMENTS_REFRESH_EVENT = "tacb-announcements-updated";

const VARIANT_RIBBON_STYLES: Record<
  AnnouncementVariant,
  {
    bar: string;
    badge: string;
    badgeLabel: string;
    cta: string;
    Icon: typeof Megaphone;
  }
> = {
  info: {
    bar: "bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 text-white border-sky-700/40",
    badge: "bg-white/20 text-white border-white/30",
    badgeLabel: "Thông báo",
    cta: "bg-white text-sky-700 hover:bg-sky-50",
    Icon: Megaphone,
  },
  celebration: {
    bar: "bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white border-emerald-700/40",
    badge: "bg-white/20 text-white border-white/30",
    badgeLabel: "Tin vui",
    cta: "bg-white text-emerald-700 hover:bg-emerald-50",
    Icon: PartyPopper,
  },
  promo: {
    bar: "bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white border-orange-600/40",
    badge: "bg-white/20 text-white border-white/30",
    badgeLabel: "Ưu đãi",
    cta: "bg-white text-orange-700 hover:bg-amber-50",
    Icon: Crown,
  },
  warning: {
    bar: "bg-gradient-to-r from-rose-600 via-red-600 to-orange-600 text-white border-rose-700/40",
    badge: "bg-white/20 text-white border-white/30",
    badgeLabel: "Lưu ý",
    cta: "bg-white text-rose-700 hover:bg-rose-50",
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

function saveDismissedIds(ids: string[]): string[] {
  const prev = readDismissedIds();
  const next = Array.from(new Set([...prev, ...ids])).slice(-50);
  try {
    window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

function normalizeInlineText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function FloatingAnnouncementBanner() {
  const { account, isAuthReady } = useKidsAuth();
  const [items, setItems] = useState<AnnouncementRecord[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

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

  // Repeat short announcements inside each half-track so wide screens never show blank gaps,
  // while keeping scrolling speed smooth & consistent (~70 px/sec).
  const { repeatCount, durationSeconds } = useMemo(() => {
    if (visibleItems.length === 0) {
      return { repeatCount: 1, durationSeconds: 24 };
    }
    const singlePassUnits = visibleItems.reduce(
      (sum, item) =>
        sum +
        item.title.length +
        item.message.length +
        (item.ctaLabel?.length ?? 0) +
        24,
      0
    );
    const repeats = Math.max(1, Math.min(6, Math.ceil(260 / Math.max(singlePassUnits, 20))));
    const halfTrackUnits = singlePassUnits * repeats;
    const duration = Math.max(22, Math.min(90, Math.round((halfTrackUnits * 8) / 68)));
    return { repeatCount: repeats, durationSeconds: duration };
  }, [visibleItems]);

  if (visibleItems.length === 0) return null;

  const primary = visibleItems[0];
  const primaryStyle =
    VARIANT_RIBBON_STYLES[primary.variant] ?? VARIANT_RIBBON_STYLES.info;
  const PrimaryIcon = primaryStyle.Icon;

  const handleDismissAll = () => {
    const next = saveDismissedIds(visibleItems.map((i) => i.id));
    setDismissedIds(next);
  };

  const renderTrackItems = (copyKey: string, isDuplicate: boolean) => (
    <div
      key={copyKey}
      aria-hidden={isDuplicate}
      className="flex shrink-0 items-center gap-10 sm:gap-14 pr-10 sm:pr-14"
    >
      {Array.from({ length: repeatCount }).map((_, repIdx) =>
        visibleItems.map((item) => {
          const itemStyle =
            VARIANT_RIBBON_STYLES[item.variant] ?? VARIANT_RIBBON_STYLES.info;
          const inlineMessage = normalizeInlineText(item.message);
          const isFocusable = !isDuplicate && repIdx === 0;

          return (
            <div
              key={`${copyKey}-${repIdx}-${item.id}`}
              className="inline-flex items-center gap-2.5 whitespace-nowrap text-xs sm:text-sm"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-200" />
              <span className="font-black tracking-tight text-white">
                {item.title}
              </span>
              {inlineMessage && (
                <>
                  <span className="text-white/60 font-black">•</span>
                  <span className="font-semibold text-white/95">
                    {inlineMessage}
                  </span>
                </>
              )}

              {item.ctaLabel && item.ctaUrl && (
                item.ctaUrl.startsWith("/") ? (
                  <Link
                    href={item.ctaUrl}
                    tabIndex={isFocusable ? 0 : -1}
                    className={`ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black shadow-xs transition-transform hover:scale-105 ${itemStyle.cta}`}
                  >
                    <span>{item.ctaLabel}</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                ) : (
                  <a
                    href={item.ctaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={isFocusable ? 0 : -1}
                    className={`ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black shadow-xs transition-transform hover:scale-105 ${itemStyle.cta}`}
                  >
                    <span>{item.ctaLabel}</span>
                    <ArrowRight className="h-3 w-3" />
                  </a>
                )
              )}
            </div>
          );
        })
      )}
    </div>
  );

  return (
    <aside
      role="region"
      aria-label="Băng rôn thông báo từ quản trị viên"
      className={`marquee-ribbon relative w-full border-b shadow-xs ${primaryStyle.bar}`}
    >
      <div className="mx-auto flex h-9 sm:h-10 max-w-full items-center">
        {/* Left pinned badge */}
        <div className="relative z-10 flex h-full shrink-0 items-center pl-2.5 sm:pl-4 pr-2 sm:pr-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 sm:px-2.5 py-0.5 text-[11px] font-black backdrop-blur-xs ${primaryStyle.badge}`}
          >
            <PrimaryIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{primaryStyle.badgeLabel}</span>
          </span>
        </div>

        {/* Scrolling marquee viewport */}
        <div className="relative flex-1 overflow-hidden py-1 [mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)]">
          <div
            className="animate-marquee-ticker items-center"
            style={{ animationDuration: `${durationSeconds}s` }}
          >
            {renderTrackItems("a", false)}
            {renderTrackItems("b", true)}
          </div>
        </div>

        {/* Right pinned dismiss button */}
        <div className="relative z-10 flex h-full shrink-0 items-center pl-1.5 pr-2 sm:pr-3">
          <button
            type="button"
            onClick={handleDismissAll}
            aria-label="Ẩn băng rôn thông báo"
            title="Ẩn thông báo này"
            className="inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-white/15 text-white/90 hover:bg-white/25 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
