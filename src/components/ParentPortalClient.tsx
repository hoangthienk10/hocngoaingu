"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  Bot,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  KeyRound,
  Lock,
  Mail,
  Printer,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  WifiOff,
  Zap,
} from "lucide-react";
import {
  FACEBOOK_COMMUNITY_URL,
  FacebookIcon,
} from "@/components/FacebookCommunityButton";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import { computeAchievementBadges } from "@/lib/badges";
import {
  listOfflineLessons,
  removeOfflineLesson,
  type OfflineLessonRecord,
} from "@/lib/offline-lessons";
import {
  getLast7DaysReport,
  getTodayMinutesStudied,
  readSmartStudyStore,
  writeSmartStudyStore,
  type StudyTelemetryStore,
} from "@/lib/smart-review";
import { getXpProgressToNextRank } from "@/lib/xp-ranks";
import { KID_STAGE_META } from "@/types/kids";

interface ParentControlsState {
  hasParentPin: boolean;
  dailyLimitMinutes: number;
  aiDailyLimit: number;
  parentalConsentAccepted: boolean;
  parentalConsentAt: string;
  lockChildProfileEdits: boolean;
}

interface SecurityLogEntry {
  id: string;
  eventType: string;
  deviceLabel: string;
  ipMasked: string;
  isUnusual: boolean;
  details: string | null;
  createdAt: string;
}

const EVENT_LABELS: Record<string, string> = {
  login: "Đăng nhập tài khoản",
  parent_controls_updated: "Cập nhật cài đặt Phụ huynh",
  parent_pin_failed: "Nhập sai mã PIN Phụ huynh",
  ai_topic_blocked: "Chặn chủ đề AI không phù hợp lứa tuổi",
};

export function ParentPortalClient() {
  const { account, isAuthReady } = useKidsAuth();
  const { progress } = useKidsProgress();
  const scope = account ? account.id : "guest";

  const [controls, setControls] = useState<ParentControlsState>({
    hasParentPin: false,
    dailyLimitMinutes: 30,
    aiDailyLimit: 3,
    parentalConsentAccepted: true,
    parentalConsentAt: new Date().toISOString(),
    lockChildProfileEdits: true,
  });
  const [aiQuota, setAiQuota] = useState<{
    usedToday: number;
    limit: number;
    remaining: number;
  }>({ usedToday: 0, limit: 3, remaining: 3 });
  const [logs, setLogs] = useState<SecurityLogEntry[]>([]);
  const [unusualCount, setUnusualCount] = useState(0);
  const [loadingControls, setLoadingControls] = useState(true);

  // Parent verification gate
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [verifiedPin, setVerifiedPin] = useState("");
  const [mathAnswer, setMathAnswer] = useState("");
  const [gateError, setGateError] = useState<string | null>(null);

  // Active tab
  const [tab, setTab] = useState<"report" | "limits" | "security">("report");

  // Settings form state
  const [dailyLimitMinutes, setDailyLimitMinutes] = useState(30);
  const [aiDailyLimit, setAiDailyLimit] = useState(3);
  const [lockChildProfileEdits, setLockChildProfileEdits] = useState(true);
  const [newPin, setNewPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Local smart study + offline records
  const [studyStore, setStudyStore] = useState<StudyTelemetryStore | null>(null);
  const [offlineLessons, setOfflineLessons] = useState<OfflineLessonRecord[]>([]);

  const loadParentData = useCallback(async () => {
    setLoadingControls(true);
    try {
      const res = await fetch("/api/account/parent-controls", {
        cache: "no-store",
      });
      const json = (await res.json()) as {
        ok?: boolean;
        controls?: ParentControlsState;
        aiQuota?: { usedToday: number; limit: number; remaining: number };
        logs?: SecurityLogEntry[];
        unusualAlertCount?: number;
      };
      if (res.ok && json.ok && json.controls) {
        setControls(json.controls);
        setDailyLimitMinutes(json.controls.dailyLimitMinutes);
        setAiDailyLimit(json.controls.aiDailyLimit);
        setLockChildProfileEdits(json.controls.lockChildProfileEdits);
        if (json.aiQuota) setAiQuota(json.aiQuota);
        if (Array.isArray(json.logs)) setLogs(json.logs);
        setUnusualCount(json.unusualAlertCount ?? 0);
      }
    } finally {
      setLoadingControls(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthReady) return;
    setStudyStore(readSmartStudyStore(scope));
    setOfflineLessons(listOfflineLessons());
    if (account) {
      void loadParentData();
    } else {
      setLoadingControls(false);
    }
  }, [account, isAuthReady, loadParentData, scope]);

  const weekData = useMemo(() => getLast7DaysReport(scope), [scope, studyStore]);
  const totalWeekMinutes = weekData.reduce((s, d) => s + d.minutes, 0);
  const totalWeekLessons = weekData.reduce((s, d) => s + d.lessons, 0);
  const maxDayMinutes = Math.max(15, ...weekData.map((d) => d.minutes));
  const todayMinutes = getTodayMinutesStudied(scope);

  const avgPronunciation = useMemo(() => {
    const arr = studyStore?.pronunciationScores ?? [];
    if (arr.length === 0) return null;
    return Math.round(arr.reduce((s, v) => s + v, 0) / arr.length);
  }, [studyStore]);

  const weakWords = useMemo(
    () =>
      (studyStore?.srsWords ?? [])
        .filter((w) => w.wrongCount > 0 || w.box === 1)
        .sort((a, b) => b.wrongCount - a.wrongCount)
        .slice(0, 8),
    [studyStore]
  );

  const masteredSrsWords = useMemo(
    () => (studyStore?.srsWords ?? []).filter((w) => w.box === 3).length,
    [studyStore]
  );

  const badges = useMemo(
    () =>
      computeAchievementBadges({
        progress,
        offlineCount: offlineLessons.length,
        avgPronunciation,
        masteredSrsWords,
      }),
    [avgPronunciation, masteredSrsWords, offlineLessons.length, progress]
  );

  const xpInfo = getXpProgressToNextRank(progress.xp);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);

    if (controls.hasParentPin) {
      const res = await fetch("/api/account/parent-controls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify_pin", pin: pinInput.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setGateError(data.error ?? "Mã PIN không chính xác.");
        return;
      }
      setVerifiedPin(pinInput.trim());
      setUnlocked(true);
      return;
    }

    if (mathAnswer.trim() !== "42") {
      setGateError("Chưa đúng! Gợi ý dành cho phụ huynh: 7 × 6 = 42.");
      return;
    }
    setUnlocked(true);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/account/parent-controls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_controls",
          currentPin: verifiedPin,
          newPin: newPin.trim() ? newPin.trim() : undefined,
          dailyLimitMinutes,
          aiDailyLimit,
          lockChildProfileEdits,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        controls?: ParentControlsState;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "Không thể lưu cài đặt.",
        });
        return;
      }
      if (newPin.trim()) {
        setVerifiedPin(newPin.trim());
        setNewPin("");
      }
      setFeedback({
        type: "success",
        text: "Đã lưu cài đặt kiểm soát & bảo mật Phụ huynh thành công!",
      });
      void loadParentData();
    } finally {
      setSaving(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: account
        ? {
            childName: account.childName,
            stage: account.stage,
            email: account.parentContact,
          }
        : null,
      progress,
      smartStudy: readSmartStudyStore(scope),
      offlineSlugs: offlineLessons.map((o) => o.slug),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tieng-anh-cho-be-backup-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({
      type: "success",
      text: "Đã tải xuống tệp sao lưu tiến độ học tập (.json) về máy!",
    });
  };

  const handleImportBackup = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        smartStudy?: StudyTelemetryStore;
        progress?: typeof progress;
      };
      if (parsed.smartStudy) {
        writeSmartStudyStore(scope, parsed.smartStudy);
        setStudyStore(parsed.smartStudy);
      }
      if (parsed.progress && account) {
        await fetch("/api/learning/progress", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ progress: parsed.progress, mode: "merge" }),
        });
      }
      setFeedback({
        type: "success",
        text: "Đã phục hồi dữ liệu từ tệp sao lưu thành công!",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Tệp sao lưu không hợp lệ. Vui lòng chọn đúng file .json đã xuất.",
      });
    }
  };

  const handleSendRecoveryEmail = async () => {
    if (!account?.email && !account?.parentContact?.includes("@")) return;
    const email = account.email || account.parentContact;
    const res = await fetch("/api/auth/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      message?: string;
      error?: string;
    };
    setFeedback({
      type: res.ok && data.ok ? "success" : "error",
      text: data.message ?? data.error ?? "Đã gửi yêu cầu khôi phục.",
    });
  };

  if (!isAuthReady || loadingControls) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center font-bold text-slate-500">
        Đang mở Cổng Phụ huynh...
      </div>
    );
  }

  if (!account) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-[2rem] border-2 border-sky-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-sky-100 dark:bg-sky-950 text-sky-600">
            <ShieldCheck className="h-9 w-9" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Đăng nhập dành cho Phụ huynh
          </h1>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
            Phụ huynh đăng nhập bằng tài khoản Email để xem{" "}
            <strong>Báo cáo tiến độ tuần</strong>, cài đặt{" "}
            <strong>Mã PIN &amp; Giới hạn thời gian học</strong>, theo dõi{" "}
            <strong>Nhật ký bảo mật</strong> và sao lưu dữ liệu của bé.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
            <Link
              href="/auth/login?next=/phu-huynh"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-6 py-3.5 text-sm font-black text-white hover:bg-sky-600"
            >
              <Lock className="h-4 w-4" />
              Đăng nhập Phụ huynh
            </Link>
            <Link
              href="/auth/register"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-6 py-3.5 text-sm font-extrabold text-slate-700 dark:text-slate-200"
            >
              <UserPlus className="h-4 w-4" />
              Tạo tài khoản mới
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // PARENT VERIFICATION GATE (prevents children from altering settings)
  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <form
          onSubmit={handleUnlock}
          className="rounded-[2rem] border-2 border-amber-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-8 shadow-sm space-y-5 text-center"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-100 dark:bg-amber-950 text-amber-600">
            <KeyRound className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <span className="inline-flex rounded-full bg-amber-100 dark:bg-amber-950 px-3 py-0.5 text-xs font-black text-amber-800 dark:text-amber-300">
              Cổng xác thực dành riêng cho Phụ huynh
            </span>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">
              {controls.hasParentPin
                ? "Nhập Mã PIN Phụ huynh"
                : "Xác nhận bạn là Phụ huynh"}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
              {controls.hasParentPin
                ? "Lớp khóa này giúp bé không tự ý thay đổi giới hạn học tập hoặc thông tin tài khoản."
                : "Trả lời nhanh phép tính sau để vào Cổng Phụ huynh (sau đó ba mẹ có thể đặt Mã PIN 4 số riêng):"}
            </p>
          </div>

          {gateError && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-300">
              {gateError}
            </div>
          )}

          {controls.hasParentPin ? (
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Nhập mã PIN (4–6 số)"
              className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-center text-lg font-black tracking-[0.4em] text-slate-900 dark:text-white"
            />
          ) : (
            <div className="space-y-2">
              <p className="text-2xl font-black text-sky-600 dark:text-sky-400">
                7 × 6 = ?
              </p>
              <input
                type="number"
                required
                value={mathAnswer}
                onChange={(e) => setMathAnswer(e.target.value)}
                placeholder="Nhập kết quả..."
                className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-center text-lg font-black text-slate-900 dark:text-white"
              />
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-2xl bg-sky-500 border-b-4 border-sky-700 py-3.5 text-sm font-black text-white hover:bg-sky-600 cursor-pointer"
          >
            Mở Cổng Phụ huynh →
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <section className="rounded-[2rem] border-2 border-sky-200 dark:border-slate-800 bg-gradient-to-br from-sky-50 via-white to-emerald-50 dark:from-slate-900 dark:to-sky-950/40 p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 dark:bg-sky-950 px-3.5 py-1 text-xs font-black text-sky-800 dark:text-sky-300">
              <ShieldCheck className="h-4 w-4" />
              Cổng Phụ huynh • Bảo vệ trẻ 3–10 tuổi
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Đồng hành cùng bé {account.childName} ({KID_STAGE_META[account.stage].shortLabel})
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
              Theo dõi báo cáo tiến độ tuần, quản lý thời gian sử dụng, giới hạn
              AI, khóa PIN bảo vệ tài khoản và sao lưu dữ liệu.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl border-2 border-sky-300 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-black text-sky-800 dark:text-sky-300 hover:bg-sky-50 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            In / Lưu Báo cáo tuần
          </button>
        </div>

        {/* Unusual login alert banner if any */}
        {unusualCount > 0 && (
          <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-rose-800 dark:text-rose-200">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              Phát hiện {unusualCount} lượt đăng nhập từ thiết bị mới lạ. Ba mẹ
              hãy kiểm tra tab Bảo mật &amp; Nhật ký!
            </span>
            <button
              type="button"
              onClick={() => setTab("security")}
              className="shrink-0 rounded-xl bg-rose-600 px-3 py-1 text-xs font-black text-white cursor-pointer"
            >
              Xem ngay
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            { id: "report" as const, label: "📊 Báo cáo tiến độ tuần", icon: BarChart3 },
            { id: "limits" as const, label: "⏱️ Thời gian, AI & Ngoại tuyến", icon: Clock },
            { id: "security" as const, label: "🔒 Mã PIN, Nhật ký & Sao lưu", icon: Shield },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-2xl border-2 py-3 px-4 text-xs sm:text-sm font-black transition-all cursor-pointer ${
                tab === t.id
                  ? "border-sky-500 bg-sky-500 text-white shadow-xs"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {feedback && (
        <div
          className={`rounded-2xl border-2 px-4 py-3 text-xs sm:text-sm font-bold ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-rose-300 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 1: WEEKLY PARENT PROGRESS REPORT                               */}
      {/* ================================================================== */}
      {tab === "report" && (
        <div className="space-y-6">
          {/* Weekly KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-3xl border-2 border-sky-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
              <p className="text-xs font-extrabold text-slate-500">
                Thời lượng tuần này
              </p>
              <p className="text-2xl font-black text-sky-600 dark:text-sky-400">
                {totalWeekMinutes} phút
              </p>
              <p className="text-[11px] font-bold text-slate-400">
                Hôm nay: {todayMinutes}/{controls.dailyLimitMinutes} phút
              </p>
            </div>
            <div className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
              <p className="text-xs font-extrabold text-slate-500">
                Kinh nghiệm &amp; Danh hiệu
              </p>
              <p className="text-2xl font-black text-amber-600 dark:text-amber-400">
                {progress.xp.toLocaleString("vi-VN")} XP
              </p>
              <p className="text-[11px] font-bold text-slate-400">
                {xpInfo.rank.emoji} {xpInfo.rank.title}
              </p>
            </div>
            <div className="rounded-3xl border-2 border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
              <p className="text-xs font-extrabold text-slate-500">
                Độ chuẩn phát âm AI
              </p>
              <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {avgPronunciation !== null ? `${avgPronunciation}%` : "Chưa thử"}
              </p>
              <p className="text-[11px] font-bold text-slate-400">
                Trình độ CEFR: {progress.lastPlacementLevel ?? account.estimatedLevel ?? "Chưa đo"}
              </p>
            </div>
            <div className="rounded-3xl border-2 border-violet-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
              <p className="text-xs font-extrabold text-slate-500">
                Từ vựng SRS đã nhớ
              </p>
              <p className="text-2xl font-black text-violet-600 dark:text-violet-400">
                {masteredSrsWords} / {(studyStore?.srsWords ?? []).length}
              </p>
              <p className="text-[11px] font-bold text-slate-400">
                Bài tuần này: {totalWeekLessons} bài • Tổng {progress.completedSlugs.length}
              </p>
            </div>
          </div>

          {/* 7-Day Activity Bar Chart */}
          <section className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                Biểu đồ thời lượng học 7 ngày gần nhất (phút / ngày)
              </h2>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                🔥 Chuỗi hiện tại: {progress.streakDays} ngày
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
              {weekData.map((day) => {
                const heightPct = Math.max(
                  8,
                  Math.round((day.minutes / maxDayMinutes) * 100)
                );
                return (
                  <div
                    key={day.dateKey}
                    className="flex flex-col items-center justify-end h-full gap-1.5"
                  >
                    <span className="text-[11px] font-black text-sky-700 dark:text-sky-300">
                      {day.minutes > 0 ? `${day.minutes}p` : "0"}
                    </span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-xl transition-all ${
                          day.minutes > 0
                            ? "bg-gradient-to-t from-sky-500 to-emerald-400"
                            : "bg-slate-100 dark:bg-slate-800"
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-xs font-black text-slate-600 dark:text-slate-300">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Words needing Smart SRS Review + Coaching Recommendation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="rounded-3xl border-2 border-rose-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Từ bé hay quên (Cần ôn SRS)
                </h2>
                <Link
                  href="/on-tap"
                  className="text-xs font-black text-emerald-600 hover:underline"
                >
                  Ôn tập ngay →
                </Link>
              </div>
              {weakWords.length === 0 ? (
                <p className="text-xs sm:text-sm font-semibold text-slate-500 py-4">
                  Tuyệt vời! Hiện chưa có từ nào bé hay quên. Bé hãy tiếp tục
                  học bài mới hoặc làm Kiểm tra đầu vào nhé!
                </p>
              ) : (
                <ul className="space-y-2">
                  {weakWords.map((w) => (
                    <li
                      key={w.id}
                      className="flex items-center justify-between rounded-2xl border border-rose-100 dark:border-slate-800 bg-rose-50/50 dark:bg-slate-950 px-3.5 py-2 text-xs"
                    >
                      <span className="font-black text-slate-900 dark:text-white">
                        {w.emoji} {w.word}{" "}
                        <span className="font-semibold text-slate-500">
                          — {w.meaningVi}
                        </span>
                      </span>
                      <span className="rounded-full bg-rose-100 dark:bg-rose-950 px-2 py-0.5 text-[10px] font-black text-rose-700 dark:text-rose-300">
                        {w.wrongCount > 0
                          ? `Nhầm ${w.wrongCount} lần`
                          : "Mới học"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Achievement Badges */}
            <section className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-amber-500" />
                  Huy hiệu thành tích ({badges.filter((b) => b.unlocked).length}/
                  {badges.length})
                </h2>
                <Link
                  href="/bang-xep-hang"
                  className="text-xs font-black text-amber-600 hover:underline"
                >
                  Bảng xếp hạng →
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {badges.map((b) => (
                  <div
                    key={b.id}
                    className={`rounded-2xl border p-2.5 text-center space-y-0.5 ${
                      b.unlocked
                        ? "border-amber-300 bg-amber-50/80 dark:bg-amber-950/40"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 opacity-55"
                    }`}
                  >
                    <span className="text-2xl">{b.emoji}</span>
                    <p className="text-[11px] font-black text-slate-900 dark:text-white leading-tight">
                      {b.title}
                    </p>
                    <p className="text-[10px] font-bold text-slate-500">
                      {b.progressText}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 2: SCREEN-TIME LIMIT, AI QUOTA & OFFLINE LESSON PACK           */}
      {/* ================================================================== */}
      {tab === "limits" && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveSettings}
            className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
          >
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="h-5 w-5 text-sky-600" />
              Kiểm soát thời gian học &amp; Giới hạn sử dụng AI
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <p className="text-sm font-black text-slate-900 dark:text-white">
                  1. Giới hạn thời lượng học mỗi ngày (bảo vệ mắt bé)
                </p>
                <div className="flex flex-wrap gap-2">
                  {[15, 20, 30, 45, 60].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDailyLimitMinutes(m)}
                      className={`rounded-xl border-2 px-3.5 py-2 text-xs font-black cursor-pointer ${
                        dailyLimitMinutes === m
                          ? "border-sky-500 bg-sky-500 text-white"
                          : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      {m} phút
                    </button>
                  ))}
                </div>
                <p className="text-xs font-semibold text-slate-500">
                  Hôm nay bé đã học:{" "}
                  <strong>
                    {todayMinutes} / {dailyLimitMinutes} phút
                  </strong>
                  . Hết giờ hệ thống sẽ hiện lời nhắc bé nghỉ ngơi.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <p className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Bot className="h-4 w-4 text-violet-600" />
                  2. Giới hạn tạo bài học AI mỗi ngày
                </p>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setAiDailyLimit(n)}
                      className={`rounded-xl border-2 px-3.5 py-2 text-xs font-black cursor-pointer ${
                        aiDailyLimit === n
                          ? "border-violet-500 bg-violet-500 text-white"
                          : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      {n} bài / ngày
                    </button>
                  ))}
                </div>
                <p className="text-xs font-semibold text-slate-500">
                  Đã dùng hôm nay:{" "}
                  <strong>
                    {aiQuota.usedToday} / {aiDailyLimit} bài
                  </strong>
                  . Bộ lọc nội dung an toàn cho trẻ 3–10 tuổi luôn BẬT.
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3 text-sm font-black text-white hover:bg-emerald-600 cursor-pointer disabled:opacity-50"
            >
              {saving ? "Đang lưu..." : "Lưu giới hạn thời gian & AI"}
            </button>
          </form>

          {/* Offline Lessons Manager */}
          <section className="rounded-3xl border-2 border-sky-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <WifiOff className="h-5 w-5 text-sky-600" />
                Kho bài học ngoại tuyến trên thiết bị này ({offlineLessons.length})
              </h2>
              <Link
                href="/"
                className="text-xs font-black text-sky-600 hover:underline"
              >
                + Lưu thêm bài từ kho học
              </Link>
            </div>

            {offlineLessons.length === 0 ? (
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Chưa có bài học nào được tải ngoại tuyến. Khi mở bất kỳ bài học
                nào, ba mẹ bấm nút <strong>&ldquo;Lưu học ngoại tuyến&rdquo;</strong>{" "}
                để tải sẵn nội dung và âm thanh MP3 cho bé học khi không có
                Internet!
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {offlineLessons.map((item) => (
                  <div
                    key={item.slug}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900 dark:text-white truncate">
                        {item.lesson.iconEmoji} {item.lesson.title}
                      </p>
                      <p className="text-xs font-semibold text-slate-500">
                        Đã lưu {item.audioCount} file âm thanh MP3 •{" "}
                        {new Date(item.savedAt).toLocaleString("vi-VN")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/bai-hoc/${item.slug}`}
                        className="inline-flex items-center gap-1 rounded-xl bg-sky-50 dark:bg-sky-950 border border-sky-200 px-3 py-1.5 text-xs font-black text-sky-700 dark:text-sky-300"
                      >
                        Mở bài
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          setOfflineLessons(removeOfflineLesson(item.slug))
                        }
                        className="rounded-xl border border-rose-200 bg-rose-50 p-1.5 text-rose-600 cursor-pointer"
                        aria-label="Xóa bản ngoại tuyến"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 3: PARENT PIN, CHILD LOCK, SECURITY AUDIT LOGS & BACKUP        */}
      {/* ================================================================== */}
      {tab === "security" && (
        <div className="space-y-6">
          {/* PIN & Child Profile Lock */}
          <form
            onSubmit={handleSaveSettings}
            className="rounded-3xl border-2 border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
          >
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Lock className="h-5 w-5 text-emerald-600" />
              Mã PIN Phụ huynh &amp; Khóa chỉnh sửa tài khoản trẻ em
            </h2>

            <label className="flex items-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={lockChildProfileEdits}
                onChange={(e) => setLockChildProfileEdits(e.target.checked)}
                className="mt-1 h-4 w-4 accent-emerald-600"
              />
              <div className="space-y-0.5">
                <p className="text-sm font-black text-slate-900 dark:text-white">
                  Không cho trẻ tự thay đổi thông tin tài khoản quan trọng
                </p>
                <p className="text-xs font-semibold text-slate-500">
                  Khóa sửa tên gọi, độ tuổi và mật khẩu ở trang Góc của bé; chỉ
                  phụ huynh sau khi xác thực mới được điều chỉnh.
                </p>
              </div>
            </label>

            <div className="max-w-sm space-y-1.5">
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
                {controls.hasParentPin
                  ? "Đổi Mã PIN Phụ huynh mới (để trống nếu giữ nguyên)"
                  : "Đặt Mã PIN Phụ huynh (4–6 chữ số)"}
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="VD: 2468"
                className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm font-black tracking-widest text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3 text-sm font-black text-white hover:bg-emerald-600 cursor-pointer"
              >
                {saving ? "Đang lưu..." : "Lưu cài đặt bảo mật"}
              </button>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Đồng thuận Phụ huynh đã ghi nhận ngày{" "}
                {new Date(controls.parentalConsentAt).toLocaleDateString("vi-VN")}
              </span>
            </div>
          </form>

          {/* Data Backup & Account Recovery */}
          <section className="rounded-3xl border-2 border-sky-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Download className="h-5 w-5 text-sky-600" />
              Sao lưu dữ liệu học tập &amp; Phục hồi tài khoản
            </h2>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2.5 text-xs sm:text-sm font-black text-white cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Tải bản sao lưu (.json)
              </button>
              <label className="inline-flex items-center gap-2 rounded-2xl border-2 border-sky-300 bg-sky-50 dark:bg-sky-950 px-5 py-2.5 text-xs sm:text-sm font-black text-sky-800 dark:text-sky-300 cursor-pointer">
                <Upload className="h-4 w-4" />
                Phục hồi từ tệp sao lưu
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() => void handleSendRecoveryEmail()}
                className="inline-flex items-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 dark:bg-amber-950 px-5 py-2.5 text-xs sm:text-sm font-black text-amber-800 dark:text-amber-300 cursor-pointer"
              >
                <Mail className="h-4 w-4" />
                Gửi Email đặt lại mật khẩu
              </button>
            </div>
          </section>

          {/* Security Activity Logs & Unusual Login Alerts */}
          <section className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="h-5 w-5 text-orange-500" />
              Nhật ký hoạt động &amp; Cảnh báo đăng nhập bất thường ({logs.length})
            </h2>
            {logs.length === 0 ? (
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Chưa có nhật ký bảo mật nào gần đây.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {logs.map((log) => (
                  <li
                    key={log.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-900 dark:text-white">
                          {EVENT_LABELS[log.eventType] ?? log.eventType}
                        </span>
                        {log.isUnusual && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-700">
                            <AlertTriangle className="h-3 w-3" />
                            Thiết bị mới lạ
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-slate-500">
                        {log.deviceLabel} • IP: {log.ipMasked}
                        {log.details ? ` • ${log.details}` : ""}
                      </p>
                    </div>
                    <span className="font-bold text-slate-400">
                      {new Date(log.createdAt).toLocaleString("vi-VN")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Direct Support */}
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
            <span className="text-slate-600 dark:text-slate-300">
              Cần hỗ trợ phụ huynh hoặc yêu cầu xóa dữ liệu trẻ em?
            </span>
            <div className="flex flex-wrap gap-2">
              <a
                href={FACEBOOK_COMMUNITY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-3.5 py-2 text-white font-black"
              >
                <FacebookIcon className="h-3.5 w-3.5" />
                Hỗ trợ Facebook
              </a>
              <Link
                href="/quyen-rieng-tu"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white dark:bg-slate-900 px-3.5 py-2 text-emerald-700 dark:text-emerald-300 font-black"
              >
                <Zap className="h-3.5 w-3.5" />
                Chính sách trẻ em
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
