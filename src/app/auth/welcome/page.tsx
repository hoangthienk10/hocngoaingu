"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Home,
  Sparkles,
  Star,
  UserCircle2,
} from "lucide-react";
import {
  FACEBOOK_COMMUNITY_URL,
  FacebookIcon,
} from "@/components/FacebookCommunityButton";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { KID_STAGE_META, MASCOT_META } from "@/types/kids";

const REDIRECT_SECONDS = 5;

export default function RegistrationWelcomePage() {
  const router = useRouter();
  const { account, isAuthReady } = useKidsAuth();
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (secondsLeft === 0) {
      router.replace("/");
    }
  }, [secondsLeft, router]);

  const mascot = account ? MASCOT_META[account.mascot] : MASCOT_META.bunny;
  const stageMeta = account
    ? KID_STAGE_META[account.stage]
    : KID_STAGE_META.primary_1_2;
  const progressPercent = Math.round(
    ((REDIRECT_SECONDS - secondsLeft) / REDIRECT_SECONDS) * 100
  );

  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6 py-10 sm:py-16">
      <div className="relative overflow-hidden rounded-[2.25rem] border-2 border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-7 sm:p-10 text-center shadow-lg space-y-6">
        {/* Festive top glow */}
        <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 h-32 w-72 rounded-full bg-gradient-to-r from-emerald-200/70 via-amber-200/70 to-sky-200/70 dark:from-emerald-900/40 dark:via-amber-900/30 dark:to-sky-900/40 blur-2xl" />

        {/* Celebratory Mascot & Badge */}
        <div className="relative space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 px-4 py-1 text-xs font-black text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>Xác nhận Email thành công</span>
          </div>

          <div className="flex items-center justify-center gap-3 pt-1">
            <span className="text-3xl animate-bounce">🎉</span>
            <div
              className={`flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br text-5xl shadow-md border-4 border-white dark:border-slate-800 ${mascot.bg}`}
            >
              {mascot.emoji}
            </div>
            <span className="text-3xl animate-bounce">⭐</span>
          </div>
        </div>

        {/* Heading & Greeting */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight">
            Chúc mừng{" "}
            <span className="text-emerald-600 dark:text-emerald-400">
              {isAuthReady && account ? account.childName : "bé yêu"}
            </span>{" "}
            đã đăng ký tài khoản thành công!
          </h1>
          <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
            Tài khoản của bé đã được kích hoạt hoàn tất cùng bạn đồng hành{" "}
            <strong>{mascot.name}</strong> ({stageMeta.emoji}{" "}
            {stageMeta.shortLabel}). Bé đã sẵn sàng khám phá kho bài học vui và
            săn thật nhiều Sao vàng!
          </p>
        </div>

        {/* Highlights */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl border border-amber-200 dark:border-slate-800 bg-amber-50/70 dark:bg-slate-800/60 p-3 space-y-1">
            <Star className="h-5 w-5 fill-amber-400 text-amber-500 mx-auto" />
            <p className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
              Lưu Sao vàng tự động
            </p>
          </div>
          <div className="rounded-2xl border border-sky-200 dark:border-slate-800 bg-sky-50/70 dark:bg-slate-800/60 p-3 space-y-1">
            <Sparkles className="h-5 w-5 text-sky-600 dark:text-sky-400 mx-auto" />
            <p className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
              Tạo bài học bằng AI
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 dark:border-slate-800 bg-emerald-50/70 dark:bg-slate-800/60 p-3 space-y-1">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <p className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
              Đồng bộ mọi thiết bị
            </p>
          </div>
        </div>

        {/* Auto-redirect countdown progress */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-2.5">
          <p className="text-xs sm:text-sm font-extrabold text-slate-600 dark:text-slate-300">
            {secondsLeft > 0 ? (
              <>
                Đang tự động điều hướng về Trang chủ sau{" "}
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white font-black text-xs">
                  {secondsLeft}
                </span>{" "}
                giây...
              </>
            ) : (
              "Đang chuyển tới Trang chủ..."
            )}
          </p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 transition-all duration-700"
              style={{ width: `${Math.max(15, progressPercent)}%` }}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <Link
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-5 py-3.5 text-base font-black text-white hover:bg-emerald-600 active:translate-y-0.5 transition-all"
          >
            <Home className="h-5 w-5" />
            <span>Về Trang chủ học ngay</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/ho-so"
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-5 py-3.5 text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <UserCircle2 className="h-4 w-4" />
            <span>Góc của bé</span>
          </Link>
        </div>

        {/* Invite parents to join Facebook community right after signup */}
        <div className="pt-1">
          <a
            href={FACEBOOK_COMMUNITY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1877F2]/10 dark:bg-blue-950/60 border border-[#1877F2]/25 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#1877F2] dark:text-blue-300 hover:bg-[#1877F2] hover:text-white transition-all"
          >
            <FacebookIcon className="h-4 w-4" />
            <span>Tham gia Cộng đồng Phụ huynh Tiếng anh cho bé trên Facebook</span>
          </a>
        </div>
      </div>
    </div>
  );
}
