"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  CheckCircle2,
  MessagesSquare,
  Pin,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useSocialStore } from "@/hooks/use-social-store";
import {
  getAdminCustomLessons,
  saveAdminCustomLesson,
} from "@/lib/content";
import {
  AUDIENCE_LABELS,
  AUDIENCE_META,
  type AudienceGroup,
} from "@/types/user";
import type { CefrLevel, LearningTrack, Lesson } from "@/types/study";

interface AdminDashboardClientProps {
  tracks: LearningTrack[];
  baseLessons: Lesson[];
}

export function AdminDashboardClient({
  tracks,
  baseLessons,
}: AdminDashboardClientProps) {
  const {
    user,
    allUsers,
    isAuthReady,
    quickDemoLogin,
    adminUpdateUserRole,
    adminSetHonoredTitle,
  } = useAuth();
  const { posts, leaderboard, deletePost, togglePinPost } = useSocialStore();

  const [activeTab, setActiveTab] = useState<
    "users" | "curriculum" | "community"
  >("users");
  const [audienceFilter, setAudienceFilter] = useState<AudienceGroup | "all">(
    "all"
  );
  const [honorDrafts, setHonorDrafts] = useState<Record<string, string>>({});
  const [customLessons, setCustomLessons] = useState<Lesson[]>([]);
  const [savedLessonNotice, setSavedLessonNotice] = useState<string | null>(
    null
  );

  // Quick Add Lesson form
  const [newTitle, setNewTitle] = useState("");
  const [newAudience, setNewAudience] = useState<AudienceGroup>("working");
  const [newLevel, setNewLevel] = useState<CefrLevel>("B1");
  const [newObjective, setNewObjective] = useState("");

  useEffect(() => {
    setCustomLessons(getAdminCustomLessons());
  }, []);

  if (!isAuthReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-slate-500">
        Đang kiểm tra quyền quản trị...
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-lg px-4 py-14">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400">
            <Shield className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Khu vực dành cho Quản trị viên
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Vui lòng đăng nhập bằng tài khoản Quản trị viên (
              <code className="text-xs font-semibold">admin@lingoflip.vn</code>{" "}
              / <code className="text-xs font-semibold">admin123</code>) để quản
              lý học viên, chương trình học 5 đối tượng và kiểm duyệt cộng đồng.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row justify-center gap-2.5">
            <button
              type="button"
              onClick={() => quickDemoLogin("admin")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-700 cursor-pointer"
            >
              <Shield className="h-4 w-4" />
              Đăng nhập nhanh Quản trị viên mẫu
            </button>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const allLessons = [...customLessons, ...baseLessons];
  const filteredUsers =
    audienceFilter === "all"
      ? allUsers
      : allUsers.filter((u) => u.audienceGroup === audienceFilter);
  const honoredCount = allUsers.filter((u) => Boolean(u.honoredTitle)).length;

  const handleAddCustomLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const slug =
      newTitle
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || `bai-hoc-${Date.now()}`;

    const trackSlug = AUDIENCE_META[newAudience].trackSlug;
    const created: Lesson = {
      slug,
      title: newTitle.trim(),
      subtitle: `Admin Added Lesson (${newLevel})`,
      trackSlug,
      audienceGroup: newAudience,
      orderInTrack: allLessons.length + 1,
      topic: AUDIENCE_LABELS[newAudience],
      level: newLevel,
      skills: ["listening", "reading", "vocabulary"],
      durationMinutes: 8,
      passScorePercent: 70,
      objective:
        newObjective.trim() ||
        "Bài học mới do Quản trị viên khởi tạo trong hệ thống CMS.",
      isFreePreview: true,
      published: true,
      audio: {
        src: null,
        durationSec: 20,
        fallbackLabel: "Giọng đọc Web Speech API",
      },
      transcript: [
        {
          id: "adm-s1",
          speaker: "Instructor",
          text: "Welcome to this new lesson created from the admin dashboard.",
          translation:
            "Chào mừng bạn đến với bài học mới được tạo từ trang quản trị.",
          startSec: 0,
          endSec: 10,
        },
      ],
      glossary: [],
      keyItems: [],
      exercises: [],
      nextLessonSlug: null,
    };

    const next = saveAdminCustomLesson(created);
    setCustomLessons(next);
    setNewTitle("");
    setNewObjective("");
    setSavedLessonNotice(`Đã lưu bài học "${created.title}" vào kho học liệu CMS.`);
    setTimeout(() => setSavedLessonNotice(null), 3500);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            <Shield className="h-4 w-4" />
            <span>Trang Quản trị viên (Admin Portal)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Quản lý Học viên, Chương trình &amp; Cộng đồng
          </h1>
        </div>

        <div className="grid grid-cols-3 sm:inline-flex rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold cursor-pointer ${
              activeTab === "users"
                ? "bg-violet-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Học viên ({allUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("curriculum")}
            className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold cursor-pointer ${
              activeTab === "curriculum"
                ? "bg-violet-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Học liệu ({allLessons.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("community")}
            className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold cursor-pointer ${
              activeTab === "community"
                ? "bg-violet-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Cộng đồng ({posts.length})
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Tổng tài khoản <Users className="h-4 w-4 text-indigo-500" />
          </span>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {allUsers.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Chương trình / Bài học <BookOpen className="h-4 w-4 text-emerald-500" />
          </span>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tracks.length} / {allLessons.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Học viên tuyên dương <Award className="h-4 w-4 text-amber-500" />
          </span>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {honoredCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Bài đăng cộng đồng <MessagesSquare className="h-4 w-4 text-violet-500" />
          </span>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {posts.length}
          </p>
        </div>
      </div>

      {/* TAB 1: USERS & HONORS */}
      {activeTab === "users" && (
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Danh sách học viên &amp; Cấp danh hiệu tuyên dương
            </h2>
            <select
              value={audienceFilter}
              onChange={(e) =>
                setAudienceFilter(e.target.value as AudienceGroup | "all")
              }
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="all">Tất cả đối tượng</option>
              {(
                Object.entries(AUDIENCE_LABELS) as [AudienceGroup, string][]
              ).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs uppercase text-slate-400">
                  <th className="py-3 px-2">Tài khoản</th>
                  <th className="py-3 px-2">Đối tượng</th>
                  <th className="py-3 px-2">CEFR / XP</th>
                  <th className="py-3 px-2">Vai trò</th>
                  <th className="py-3 px-2">Danh hiệu tuyên dương</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((acc) => {
                  const lb = leaderboard.find((l) => l.userId === acc.id);
                  const draft =
                    honorDrafts[acc.id] !== undefined
                      ? honorDrafts[acc.id]
                      : acc.honoredTitle ?? "";

                  return (
                    <tr key={acc.id}>
                      <td className="py-3.5 px-2">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {acc.name}
                        </p>
                        <p className="text-xs text-slate-400">{acc.email}</p>
                      </td>
                      <td className="py-3.5 px-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {AUDIENCE_LABELS[acc.audienceGroup]}
                      </td>
                      <td className="py-3.5 px-2 text-xs">
                        <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 font-bold text-indigo-700 dark:text-indigo-300">
                          {lb?.cefrLevel ?? "A1"} • {lb?.xp ?? 0} XP
                        </span>
                      </td>
                      <td className="py-3.5 px-2">
                        <select
                          value={acc.role}
                          disabled={acc.id === user.id}
                          onChange={(e) =>
                            adminUpdateUserRole(
                              acc.id,
                              e.target.value as "student" | "admin"
                            )
                          }
                          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200"
                        >
                          <option value="student">Học viên</option>
                          <option value="admin">Quản trị</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={draft}
                            onChange={(e) =>
                              setHonorDrafts((prev) => ({
                                ...prev,
                                [acc.id]: e.target.value,
                              }))
                            }
                            placeholder="VD: Học viên xuất sắc tháng"
                            className="w-44 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              adminSetHonoredTitle(acc.id, draft || null)
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-amber-600 cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" />
                            Lưu
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: CURRICULUM CMS */}
      {activeTab === "curriculum" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddCustomLesson}
            className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-indigo-500" />
              Thêm nhanh bài học mới vào kho học liệu
            </h2>

            {savedLessonNotice && (
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {savedLessonNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Tiêu đề bài học mới..."
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <select
                value={newAudience}
                onChange={(e) =>
                  setNewAudience(e.target.value as AudienceGroup)
                }
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                {(
                  Object.entries(AUDIENCE_LABELS) as [AudienceGroup, string][]
                ).map(([k, v]) => (
                  <option key={k} value={k}>
                    Đối tượng: {v}
                  </option>
                ))}
              </select>
              <select
                value={newLevel}
                onChange={(e) => setNewLevel(e.target.value as CefrLevel)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                {(["A1", "A2", "B1", "B2", "C1"] as CefrLevel[]).map((l) => (
                  <option key={l} value={l}>
                    Trình độ CEFR {l}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newObjective}
                onChange={(e) => setNewObjective(e.target.value)}
                placeholder="Mục tiêu đầu ra của bài học..."
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Lưu vào CMS
              </button>
            </div>
          </form>

          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Toàn bộ bài học hiện có ({allLessons.length})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {allLessons.map((l) => (
                <div
                  key={l.slug}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {l.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {AUDIENCE_LABELS[l.audienceGroup]} • CEFR {l.level} •{" "}
                      {l.exercises.length} câu kiểm tra vượt bài
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    Đang xuất bản
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: COMMUNITY MODERATION */}
      {activeTab === "community" && (
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Kiểm duyệt &amp; Ghim bài đăng cộng đồng ({posts.length})
          </h2>
          <div className="space-y-3">
            {posts.map((post) => (
              <div
                key={post.id}
                className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-4"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {post.authorName}{" "}
                    <span className="font-normal text-slate-400">
                      • {AUDIENCE_LABELS[post.authorAudience]}
                    </span>
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    {post.content}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => togglePinPost(post.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                      post.pinned
                        ? "bg-amber-500 text-white"
                        : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <Pin className="h-3.5 w-3.5" />
                    {post.pinned ? "Bỏ ghim" : "Ghim"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePost(post.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
