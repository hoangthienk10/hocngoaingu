"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  Heart,
  LogIn,
  LogOut,
  Send,
  Shield,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useSocialStore } from "@/hooks/use-social-store";
import { useStudyStore } from "@/hooks/use-study-store";
import {
  AUDIENCE_LABELS,
  AVATAR_COLOR_CLASSES,
  COVER_THEME_CLASSES,
  LEVEL_LABELS,
  type AudienceGroup,
  type AvatarColor,
  type CoverTheme,
  type EnglishLevel,
} from "@/types/user";

const AVATAR_COLORS: AvatarColor[] = [
  "indigo",
  "violet",
  "emerald",
  "amber",
  "rose",
  "sky",
];

const COVER_THEMES: CoverTheme[] = [
  "aurora",
  "ocean",
  "sunset",
  "forest",
  "midnight",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ProfileView() {
  const { user, isAuthReady, logout, updateProfile } = useAuth();
  const { isReady, metrics } = useStudyStore();
  const { posts, myFriends, createPost, toggleLikePost } = useSocialStore();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editAudience, setEditAudience] = useState<AudienceGroup>("working");
  const [editHeadline, setEditHeadline] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editInterests, setEditInterests] = useState("");
  const [editLevel, setEditLevel] = useState<EnglishLevel>("intermediate");
  const [editDailyGoal, setEditDailyGoal] = useState<number>(15);
  const [editColor, setEditColor] = useState<AvatarColor>("indigo");
  const [editCover, setEditCover] = useState<CoverTheme>("aurora");
  const [savedNotice, setSavedNotice] = useState(false);

  const [quickPost, setQuickPost] = useState("");

  if (!isAuthReady) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-slate-500">
        Đang tải trang cá nhân...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-5 shadow-sm">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Tạo tài khoản để mở Trang cá nhân tùy chỉnh
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Tùy chỉnh ảnh bìa, mục tiêu học theo đối tượng, chia sẻ bài đăng
            thành tích, kết bạn và theo dõi tiến bộ CEFR riêng biệt.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              <UserPlus className="h-4 w-4" />
              Đăng ký ngay
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <LogIn className="h-4 w-4" />
              Đăng nhập
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const myPosts = posts.filter((p) => p.authorId === user.id);
  const coverGradient =
    COVER_THEME_CLASSES[user.coverTheme ?? "aurora"].gradient;

  const startEdit = () => {
    setEditName(user.name);
    setEditAudience(user.audienceGroup);
    setEditHeadline(user.headline ?? "");
    setEditBio(user.bio ?? "");
    setEditInterests((user.interests ?? []).join(", "));
    setEditLevel(user.level);
    setEditDailyGoal(user.dailyGoal);
    setEditColor(user.avatarColor);
    setEditCover(user.coverTheme ?? "aurora");
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const interests = editInterests
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6);

    const res = updateProfile({
      name: editName,
      audienceGroup: editAudience,
      headline: editHeadline,
      bio: editBio,
      interests,
      level: editLevel,
      dailyGoal: editDailyGoal,
      avatarColor: editColor,
      coverTheme: editCover,
    });
    if (res.ok) {
      setIsEditing(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    }
  };

  const handleShareProfilePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPost.trim()) return;
    createPost({
      content: quickPost,
      category: "milestone",
      cefrLevel: metrics.cefrProgress.currentCefr,
      achievementBadge: `CEFR ${metrics.cefrProgress.currentCefr} • ${metrics.xp} XP`,
    });
    setQuickPost("");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* CUSTOMIZABLE PROFILE COVER & HEADER */}
      <section className="overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div
          className={`h-32 sm:h-40 w-full bg-gradient-to-r ${coverGradient} relative`}
        >
          <div className="absolute right-4 top-4 flex items-center gap-2">
            {user.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl bg-black/30 backdrop-blur-md px-3 py-1.5 text-xs font-bold text-white hover:bg-black/50"
              >
                <Shield className="h-3.5 w-3.5" />
                Trang Quản trị
              </Link>
            )}
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-white hover:bg-white cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Tùy chỉnh trang cá nhân
            </button>
          </div>
        </div>

        <div className="px-6 sm:px-8 pb-6 sm:pb-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 sm:-mt-12">
            <div className="flex items-end gap-4">
              <div
                className={`flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center rounded-3xl border-4 border-white dark:border-slate-900 bg-gradient-to-br text-2xl sm:text-3xl font-extrabold text-white shadow-md ${AVATAR_COLOR_CLASSES[user.avatarColor]}`}
              >
                {getInitials(user.name)}
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                    {user.name}
                  </h1>
                  <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    {AUDIENCE_LABELS[user.audienceGroup]}
                  </span>
                  {user.honoredTitle && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                      <Sparkles className="h-3 w-3" />
                      {user.honoredTitle}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
                  {user.headline || user.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center justify-center gap-1.5 self-start sm:self-end rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>

          {user.bio && (
            <p className="mt-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-w-3xl">
              {user.bio}
            </p>
          )}

          {user.interests && user.interests.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {user.interests.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {savedNotice && (
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Đã lưu tùy chỉnh trang cá nhân.
            </div>
          )}

          {/* Profile Customization Form */}
          {isEditing && (
            <form
              onSubmit={handleSave}
              className="mt-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Tùy chỉnh giao diện &amp; thông tin cá nhân
                </h2>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Nhóm đối tượng học viên
                  </label>
                  <select
                    value={editAudience}
                    onChange={(e) =>
                      setEditAudience(e.target.value as AudienceGroup)
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {(
                      Object.entries(AUDIENCE_LABELS) as [
                        AudienceGroup,
                        string,
                      ][]
                    ).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Khẩu hiệu / Headline
                  </label>
                  <input
                    type="text"
                    value={editHeadline}
                    onChange={(e) => setEditHeadline(e.target.value)}
                    placeholder="VD: Luyện 15 phút mỗi sáng để đạt B2"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Sở thích / Tags (cách nhau dấu phẩy)
                  </label>
                  <input
                    type="text"
                    value={editInterests}
                    onChange={(e) => setEditInterests(e.target.value)}
                    placeholder="Giao tiếp, IELTS, Công sở"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Giới thiệu bản thân
                  </label>
                  <input
                    type="text"
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Trình độ mục tiêu
                  </label>
                  <select
                    value={editLevel}
                    onChange={(e) =>
                      setEditLevel(e.target.value as EnglishLevel)
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {(
                      Object.entries(LEVEL_LABELS) as [EnglishLevel, string][]
                    ).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Cover & Avatar pickers */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Ảnh bìa trang cá nhân:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {COVER_THEMES.map((themeKey) => (
                      <button
                        key={themeKey}
                        type="button"
                        onClick={() => setEditCover(themeKey)}
                        className={`h-7 w-12 rounded-lg bg-gradient-to-r cursor-pointer ${COVER_THEME_CLASSES[themeKey].gradient} ${
                          editCover === themeKey
                            ? "ring-2 ring-slate-900 dark:ring-white scale-105"
                            : "opacity-75"
                        }`}
                        title={COVER_THEME_CLASSES[themeKey].label}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Màu avatar:
                  </span>
                  <div className="flex gap-2">
                    {AVATAR_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setEditColor(color)}
                        className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br text-white cursor-pointer ${AVATAR_COLOR_CLASSES[color]} ${
                          editColor === color
                            ? "ring-2 ring-slate-900 dark:ring-white"
                            : "opacity-75"
                        }`}
                      >
                        {editColor === color && <Check className="h-3.5 w-3.5" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* STATS + PERSONAL POSTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: CEFR Status & Social Summary */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-500" />
                Năng lực CEFR &amp; Tiến bộ
              </h2>
              <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-extrabold text-white">
                {isReady ? metrics.cefrProgress.currentCefr : "A1"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 p-3">
                <p className="text-[11px] font-semibold text-slate-500">
                  CEFR đầu vào
                </p>
                <p className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {isReady ? metrics.cefrProgress.baselineCefr : "—"}
                </p>
              </div>
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 p-3">
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  Điểm tiến bộ
                </p>
                <p className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
                  +{isReady ? metrics.cefrProgress.scoreGain : 0}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-2.5">
                <Award className="h-4 w-4 text-indigo-500 mx-auto mb-1" />
                <p className="font-extrabold text-slate-900 dark:text-white">
                  {isReady ? metrics.xp : 0}
                </p>
                <p className="text-[10px] text-slate-500">XP</p>
              </div>
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-2.5">
                <Users className="h-4 w-4 text-emerald-500 mx-auto mb-1" />
                <p className="font-extrabold text-slate-900 dark:text-white">
                  {myFriends.length}
                </p>
                <p className="text-[10px] text-slate-500">Bạn bè</p>
              </div>
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-2.5">
                <BarChart3 className="h-4 w-4 text-amber-500 mx-auto mb-1" />
                <p className="font-extrabold text-slate-900 dark:text-white">
                  {isReady ? metrics.streakDays : 0}d
                </p>
                <p className="text-[10px] text-slate-500">Streak</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/dashboard"
                className="rounded-xl bg-indigo-600 py-2.5 text-center text-xs font-bold text-white hover:bg-indigo-700"
              >
                Mở Dashboard
              </Link>
              <Link
                href="/community"
                className="rounded-xl border border-slate-200 dark:border-slate-700 py-2.5 text-center text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Kết bạn &amp; Chat
              </Link>
            </div>
          </div>

          <Link
            href="/roadmap"
            className="flex items-center justify-between rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 transition-colors"
          >
            <div>
              <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                Chương trình theo đối tượng
              </p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                Lộ trình {AUDIENCE_LABELS[user.audienceGroup]}
              </p>
            </div>
            <Compass className="h-5 w-5 text-indigo-500" />
          </Link>
        </aside>

        {/* Right: Personal Timeline & Share Post */}
        <section className="lg:col-span-7 space-y-4">
          <form
            onSubmit={handleShareProfilePost}
            className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
          >
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Chia sẻ bài đăng trên tường cá nhân &amp; cộng đồng
            </h2>
            <textarea
              rows={2}
              value={quickPost}
              onChange={(e) => setQuickPost(e.target.value)}
              placeholder="Ghi lại cảm nhận bài học hôm nay hoặc mục tiêu tiếng Anh mới của bạn..."
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!quickPost.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                Chia sẻ bài đăng
              </button>
            </div>
          </form>

          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white px-1">
              Bài đăng của bạn ({myPosts.length})
            </h3>
            {myPosts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                Bạn chưa đăng bài chia sẻ nào. Hãy viết bài đầu tiên ở ô phía
                trên để kết nối cùng các học viên khác!
              </div>
            ) : (
              myPosts.map((post) => (
                <article
                  key={post.id}
                  className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                >
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {post.content}
                  </p>
                  {post.achievementBadge && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      <Sparkles className="h-3 w-3" />
                      {post.achievementBadge}
                    </span>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                    <button
                      type="button"
                      onClick={() => toggleLikePost(post.id)}
                      className="inline-flex items-center gap-1 hover:text-rose-600 cursor-pointer"
                    >
                      <Heart className="h-3.5 w-3.5" />
                      {post.likedBy.length} thích
                    </button>
                    <span>{post.comments.length} bình luận</span>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
