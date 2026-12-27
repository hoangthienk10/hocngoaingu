"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Cloud,
  Edit3,
  Flame,
  History,
  LogOut,
  Mail,
  Phone,
  RotateCcw,
  Sparkles,
  Star,
  UserPlus,
  Wand2,
  X,
} from "lucide-react";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import type { EstimatedCefrLevel } from "@/types/admin";
import type { LearningEventType } from "@/types/learning";
import {
  KID_STAGE_META,
  MASCOT_META,
  type KidStage,
  type MascotId,
} from "@/types/kids";

const MASCOT_IDS: MascotId[] = ["bunny", "bear", "dino", "cat", "fox", "panda"];

const QUICK_PLACEMENT_QUESTIONS = [
  {
    id: "q1",
    prompt: "Con vật nào là 'Elephant'?",
    options: ["🐘 Con voi", "🐱 Con mèo", "🐶 Con chó"],
    answer: "🐘 Con voi",
  },
  {
    id: "q2",
    prompt: "Điền từ đúng: 'She ___ a red apple.'",
    options: ["has", "have", "are"],
    answer: "has",
  },
  {
    id: "q3",
    prompt: "Câu nào hỏi đường lịch sự nhất?",
    options: [
      "Excuse me, where is the library?",
      "Library go where?",
      "You tell me library.",
    ],
    answer: "Excuse me, where is the library?",
  },
];

const EVENT_LABELS: Record<LearningEventType, string> = {
  lesson_completed: "Hoàn thành bài học",
  review_session_completed: "Hoàn thành phiên ôn tập",
  placement_completed: "Hoàn thành kiểm tra trình độ",
};

export function KidsProfileClient() {
  const { account, isAuthReady, logout, updateProfile } = useKidsAuth();
  const {
    progress,
    recentEvents,
    syncSource,
    isReady,
    recordReviewSession,
    recordPlacementResult,
  } = useKidsProgress();

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editStage, setEditStage] = useState<KidStage>("primary_1_2");
  const [editMascot, setEditMascot] = useState<MascotId>("bunny");

  // Quick placement & review state (emits placement_completed & review_session_completed to DB)
  const [showPlacement, setShowPlacement] = useState(false);
  const [placementAnswers, setPlacementAnswers] = useState<
    Record<string, string>
  >({});
  const [activityNotice, setActivityNotice] = useState<string | null>(null);

  if (!isAuthReady) {
    const handleSubmitQuickPlacement = (e: React.FormEvent) => {
    e.preventDefault();
    const correct = QUICK_PLACEMENT_QUESTIONS.filter(
      (q) => placementAnswers[q.id] === q.answer
    ).length;
    const score = Math.round(
      (correct / QUICK_PLACEMENT_QUESTIONS.length) * 100
    );
    const estimatedLevel: Exclude<EstimatedCefrLevel, null> =
      correct === 3 ? "A2" : correct === 2 ? "A1" : "Pre-A1";

    recordPlacementResult({
      estimatedLevel,
      score,
      totalQuestions: QUICK_PLACEMENT_QUESTIONS.length,
    });
    setShowPlacement(false);
    setPlacementAnswers({});
    setActivityNotice(
      `Đã lưu kết quả placement_completed (${estimatedLevel} • ${score}%) vào tài khoản!`
    );
  };

  const handleQuickReview = () => {
    const reviewedCount = Math.max(3, progress.completedSlugs.length * 4);
    recordReviewSession({
      score: 100,
      reviewedCount,
      lessonSlug: progress.completedSlugs[0] ?? null,
    });
    setActivityNotice(
      `Đã ghi nhận review_session_completed (ôn ${reviewedCount} thẻ từ vựng)!`
    );
  };

  return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center font-bold text-slate-500">
        Đang mở Góc của bé...
      </div>
    );
  }

  if (!account) {
    const handleSubmitQuickPlacement = (e: React.FormEvent) => {
    e.preventDefault();
    const correct = QUICK_PLACEMENT_QUESTIONS.filter(
      (q) => placementAnswers[q.id] === q.answer
    ).length;
    const score = Math.round(
      (correct / QUICK_PLACEMENT_QUESTIONS.length) * 100
    );
    const estimatedLevel: Exclude<EstimatedCefrLevel, null> =
      correct === 3 ? "A2" : correct === 2 ? "A1" : "Pre-A1";

    recordPlacementResult({
      estimatedLevel,
      score,
      totalQuestions: QUICK_PLACEMENT_QUESTIONS.length,
    });
    setShowPlacement(false);
    setPlacementAnswers({});
    setActivityNotice(
      `Đã lưu kết quả placement_completed (${estimatedLevel} • ${score}%) vào tài khoản!`
    );
  };

  const handleQuickReview = () => {
    const reviewedCount = Math.max(3, progress.completedSlugs.length * 4);
    recordReviewSession({
      score: 100,
      reviewedCount,
      lessonSlug: progress.completedSlugs[0] ?? null,
    });
    setActivityNotice(
      `Đã ghi nhận review_session_completed (ôn ${reviewedCount} thẻ từ vựng)!`
    );
  };

  return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-[2rem] border-2 border-amber-200 bg-white p-8 text-center shadow-sm space-y-5">
          <div className="text-5xl">🐰</div>
          <h1 className="text-2xl font-black text-slate-900">
            Tạo tài khoản để lưu Sao vàng cho bé!
          </h1>
          <p className="text-sm font-semibold text-slate-600 leading-relaxed">
            Phụ huynh có thể đăng ký nhanh bằng Email và kích hoạt qua đường
            link xác nhận để lưu trữ bộ sưu tập Sao vàng ⭐ và bài học AI riêng
            của bé.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-6 py-3 text-sm font-black text-white hover:bg-sky-600"
            >
              <UserPlus className="h-4 w-4" />
              Đăng ký qua Email
            </Link>
            <Link
              href="/auth/login"
              className="rounded-2xl border-2 border-slate-200 px-6 py-3 text-sm font-extrabold text-slate-700 hover:bg-slate-50"
            >
              Đăng nhập
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const mascot = MASCOT_META[account.mascot];
  const stageMeta = KID_STAGE_META[account.stage];

  const openEdit = () => {
    setEditName(account.childName);
    setEditStage(account.stage);
    setEditMascot(account.mascot);
    setEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await updateProfile({
      childName: editName,
      stage: editStage,
      mascot: editMascot,
    });
    if (res.ok) setEditing(false);
  };

  const handleSubmitQuickPlacement = (e: React.FormEvent) => {
    e.preventDefault();
    const correct = QUICK_PLACEMENT_QUESTIONS.filter(
      (q) => placementAnswers[q.id] === q.answer
    ).length;
    const score = Math.round(
      (correct / QUICK_PLACEMENT_QUESTIONS.length) * 100
    );
    const estimatedLevel: Exclude<EstimatedCefrLevel, null> =
      correct === 3 ? "A2" : correct === 2 ? "A1" : "Pre-A1";

    recordPlacementResult({
      estimatedLevel,
      score,
      totalQuestions: QUICK_PLACEMENT_QUESTIONS.length,
    });
    setShowPlacement(false);
    setPlacementAnswers({});
    setActivityNotice(
      `Đã lưu kết quả placement_completed (${estimatedLevel} • ${score}%) vào tài khoản!`
    );
  };

  const handleQuickReview = () => {
    const reviewedCount = Math.max(3, progress.completedSlugs.length * 4);
    recordReviewSession({
      score: 100,
      reviewedCount,
      lessonSlug: progress.completedSlugs[0] ?? null,
    });
    setActivityNotice(
      `Đã ghi nhận review_session_completed (ôn ${reviewedCount} thẻ từ vựng)!`
    );
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Kid Profile Hero */}
      <section className="rounded-[2rem] border-2 border-amber-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br text-4xl shadow-md ${mascot.bg}`}
            >
              {mascot.emoji}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                  {account.childName}
                </h1>
                <span
                  className={`rounded-full border px-3 py-0.5 text-xs font-extrabold ${stageMeta.badgeClass}`}
                >
                  {stageMeta.emoji} {stageMeta.label}
                </span>
                {account.plan === "vip" ? (
                  <span className="rounded-full border border-amber-300 bg-amber-100 px-3 py-0.5 text-xs font-black text-amber-800">
                    👑 Gói VIP
                  </span>
                ) : account.plan === "pro" ? (
                  <span className="rounded-full border border-violet-300 bg-violet-100 px-3 py-0.5 text-xs font-black text-violet-800">
                    ⭐ Gói Pro
                  </span>
                ) : (
                  <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                    Gói Free
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đã xác thực{" "}
                  {account.contactType === "phone" ? "SĐT" : "Email"}
                </span>
                <span className="inline-flex items-center gap-1">
                  {account.contactType === "phone" ? (
                    <Phone className="h-3.5 w-3.5 text-sky-600" />
                  ) : (
                    <Mail className="h-3.5 w-3.5 text-sky-600" />
                  )}
                  {account.parentContact}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openEdit}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-slate-200 px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Edit3 className="h-4 w-4" />
              Đổi bạn thú bông
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-rose-200 bg-rose-50 px-4 py-2 text-xs sm:text-sm font-extrabold text-rose-700 hover:bg-rose-100 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>
        </div>

        {/* Edit Form */}
        {editing && (
          <form
            onSubmit={handleSaveEdit}
            className="rounded-3xl border-2 border-amber-200 bg-amber-50/60 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">
                Cập nhật hồ sơ của bé
              </h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                minLength={2}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="rounded-2xl border-2 border-white bg-white px-4 py-2.5 text-sm font-bold text-slate-900"
              />
              <select
                value={editStage}
                onChange={(e) => setEditStage(e.target.value as KidStage)}
                className="rounded-2xl border-2 border-white bg-white px-4 py-2.5 text-sm font-bold text-slate-900"
              >
                {(["preschool", "primary_1_2", "primary_3_5"] as KidStage[]).map(
                  (k) => (
                    <option key={k} value={k}>
                      {KID_STAGE_META[k].emoji} {KID_STAGE_META[k].label}
                    </option>
                  )
                )}
              </select>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {MASCOT_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setEditMascot(id)}
                  className={`flex flex-col items-center rounded-2xl border-2 p-2 cursor-pointer ${
                    editMascot === id
                      ? "border-orange-500 bg-white"
                      : "border-transparent bg-white/60"
                  }`}
                >
                  <span className="text-2xl">{MASCOT_META[id].emoji}</span>
                  <span className="text-[10px] font-extrabold text-slate-700">
                    {MASCOT_META[id].name.split(" ")[0]}
                  </span>
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2 text-xs font-black text-white cursor-pointer"
              >
                Lưu hồ sơ bé
              </button>
            </div>
          </form>
        )}

        {/* Kid Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="rounded-3xl border-2 border-amber-200 bg-amber-50 p-4 text-center space-y-1">
            <Star className="h-7 w-7 fill-amber-400 text-amber-500 mx-auto" />
            <p className="text-2xl sm:text-3xl font-black text-amber-800">
              {isReady ? progress.totalStars : 0}
            </p>
            <p className="text-xs font-extrabold text-amber-700">Sao vàng</p>
          </div>

          <div className="rounded-3xl border-2 border-orange-200 bg-orange-50 p-4 text-center space-y-1">
            <Flame className="h-7 w-7 fill-orange-400 text-orange-500 mx-auto" />
            <p className="text-2xl sm:text-3xl font-black text-orange-800">
              {isReady ? progress.streakDays : 0}
            </p>
            <p className="text-xs font-extrabold text-orange-700">Ngày chăm chỉ</p>
          </div>

          <div className="rounded-3xl border-2 border-sky-200 bg-sky-50 p-4 text-center space-y-1">
            <RotateCcw className="h-7 w-7 text-sky-600 mx-auto" />
            <p className="text-2xl sm:text-3xl font-black text-sky-800">
              {isReady ? progress.reviewSessionsCount : 0}
            </p>
            <p className="text-xs font-extrabold text-sky-700">Phiên ôn tập</p>
          </div>

          <div className="rounded-3xl border-2 border-violet-200 bg-violet-50 p-4 text-center space-y-1">
            <Award className="h-7 w-7 text-violet-500 mx-auto" />
            <p className="text-2xl sm:text-3xl font-black text-violet-800">
              {isReady
                ? progress.lastPlacementLevel ?? account.estimatedLevel ?? "—"
                : "—"}
            </p>
            <p className="text-xs font-extrabold text-violet-700">
              Trình độ CEFR
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-bold text-emerald-800">
          <span className="inline-flex items-center gap-1.5">
            <Cloud className="h-4 w-4 text-emerald-600" />
            {syncSource === "supabase"
              ? "Đã đồng bộ dữ liệu học tập lên Supabase theo user_id (bảo vệ bằng RLS)"
              : "Đã đồng bộ dữ liệu học tập lên Server DB theo user_id (sẵn sàng chuyển sang Supabase)"}
          </span>
          <span className="font-mono text-[11px] text-emerald-700">
            {progress.completedSlugs.length} bài hoàn thành •{" "}
            {progress.aiLessons.length} bài AI
          </span>
        </div>

        {activityNotice && (
          <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 px-4 py-2.5 text-xs sm:text-sm font-bold text-sky-800">
            {activityNotice}
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href="/"
            className="flex-1 text-center rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-5 py-3 text-sm font-black text-white hover:bg-emerald-600"
          >
            🚀 Học bài tiếp nào
          </Link>
          <button
            type="button"
            onClick={() => setShowPlacement((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-4 py-3 text-sm font-black text-white hover:bg-sky-600 cursor-pointer"
          >
            <Award className="h-4 w-4" />
            Kiểm tra trình độ
          </button>
          <button
            type="button"
            onClick={handleQuickReview}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-amber-500 border-b-4 border-amber-700 px-4 py-3 text-sm font-black text-white hover:bg-amber-600 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Ôn tập nhanh
          </button>
          <Link
            href="/ai-studio"
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-violet-500 border-b-4 border-violet-700 px-4 py-3 text-sm font-black text-white hover:bg-violet-600"
          >
            <Wand2 className="h-4 w-4" />
            Tạo bài AI
          </Link>
        </div>

        {/* Quick Placement Mini Test */}
        {showPlacement && (
          <form
            onSubmit={handleSubmitQuickPlacement}
            className="rounded-3xl border-2 border-sky-200 bg-sky-50/70 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">
                Kiểm tra nhanh trình độ (3 câu — lưu sự kiện placement_completed)
              </h2>
              <button
                type="button"
                onClick={() => setShowPlacement(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              {QUICK_PLACEMENT_QUESTIONS.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-2xl bg-white p-3.5 border border-sky-100 space-y-2"
                >
                  <p className="text-xs sm:text-sm font-extrabold text-slate-800">
                    {idx + 1}. {q.prompt}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setPlacementAnswers((prev) => ({
                            ...prev,
                            [q.id]: opt,
                          }))
                        }
                        className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                          placementAnswers[q.id] === opt
                            ? "border-sky-500 bg-sky-100 text-sky-900"
                            : "border-slate-200 bg-slate-50 text-slate-700"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={
                  Object.keys(placementAnswers).length <
                  QUICK_PLACEMENT_QUESTIONS.length
                }
                className="rounded-2xl bg-sky-600 border-b-4 border-sky-800 px-5 py-2 text-xs font-black text-white disabled:opacity-50 cursor-pointer"
              >
                Nộp bài & Cập nhật trình độ
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Recent Learning Events Log */}
      <section className="rounded-[2rem] border-2 border-amber-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <History className="h-4 w-4 text-sky-600" />
            Lịch sử hoạt động học tập gần đây
          </h2>
          <span className="text-xs font-bold text-slate-500">
            {recentEvents.length} sự kiện
          </span>
        </div>

        {recentEvents.length === 0 ? (
          <p className="text-xs sm:text-sm font-semibold text-slate-500">
            Chưa có sự kiện nào được ghi nhận. Bé hãy hoàn thành 1 bài học, ôn
            tập hoặc kiểm tra trình độ để bắt đầu lưu lịch sử nhé!
          </p>
        ) : (
          <ul className="divide-y divide-amber-100">
            {recentEvents.slice(0, 8).map((ev) => (
              <li
                key={ev.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-500 shrink-0" />
                  <span className="font-extrabold text-slate-800">
                    {EVENT_LABELS[ev.eventType]}
                  </span>
                  {ev.lessonSlug && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600">
                      {ev.lessonSlug}
                    </span>
                  )}
                  {ev.estimatedLevel && (
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-black text-violet-700">
                      {ev.estimatedLevel}
                    </span>
                  )}
                  {ev.stars !== null && (
                    <span className="font-bold text-amber-600">
                      {"⭐".repeat(ev.stars)}
                    </span>
                  )}
                  {ev.score !== null && (
                    <span className="text-xs font-bold text-emerald-700">
                      {ev.score}%
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold text-slate-400">
                  {new Date(ev.createdAt).toLocaleString("vi-VN")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
