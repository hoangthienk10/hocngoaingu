"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Heart,
  MessageCircle,
  MessagesSquare,
  Pin,
  Send,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  GLOBAL_CHAT_CHANNEL,
  makeDmChannelId,
  useSocialStore,
} from "@/hooks/use-social-store";
import { useStudyStore } from "@/hooks/use-study-store";
import {
  AUDIENCE_LABELS,
  AVATAR_COLOR_CLASSES,
  type AudienceGroup,
} from "@/types/user";
import type { CommunityPost } from "@/types/social";

const CATEGORY_LABELS: Record<CommunityPost["category"], string> = {
  experience: "Chia sẻ kinh nghiệm",
  milestone: "Khoe thành tích",
  question: "Hỏi đáp tiếng Anh",
  announcement: "Thông báo & Tuyên dương",
};

const QUICK_ENGLISH_PROMPTS = [
  "Hi! What English topic are you practicing today?",
  "I just passed my daily quick check! How about you?",
  "Let's practice 3 sentences in English together!",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatTimeAgo(iso: string): string {
  const diffMin = Math.max(
    1,
    Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  );
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  return `${Math.floor(diffHr / 24)} ngày trước`;
}

export function CommunityClient() {
  const { user, allUsers } = useAuth();
  const { metrics } = useStudyStore();
  const {
    posts,
    myFriends,
    messages,
    createPost,
    toggleLikePost,
    addComment,
    getRelationship,
    sendFriendRequest,
    acceptFriendRequest,
    sendMessage,
  } = useSocialStore();

  const [activeTab, setActiveTab] = useState<"feed" | "friends" | "chat">(
    "feed"
  );
  const [postContent, setPostContent] = useState("");
  const [postCategory, setPostCategory] =
    useState<CommunityPost["category"]>("experience");
  const [attachMilestone, setAttachMilestone] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>(
    {}
  );

  // Friends filter
  const [audienceFilter, setAudienceFilter] = useState<AudienceGroup | "all">(
    "all"
  );

  // Chat state
  const [activeChannelId, setActiveChannelId] =
    useState<string>(GLOBAL_CHAT_CHANNEL);
  const [chatInput, setChatInput] = useState("");

  const sortedPosts = useMemo(
    () =>
      [...posts].sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) {
          return a.pinned ? -1 : 1;
        }
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }),
    [posts]
  );

  const otherUsers = useMemo(
    () =>
      allUsers.filter((u) => {
        if (user && u.id === user.id) return false;
        if (audienceFilter !== "all" && u.audienceGroup !== audienceFilter) {
          return false;
        }
        return true;
      }),
    [allUsers, audienceFilter, user]
  );

  const channelMessages = useMemo(
    () => messages.filter((m) => m.channelId === activeChannelId),
    [activeChannelId, messages]
  );

  const activeChatTitle = useMemo(() => {
    if (activeChannelId === GLOBAL_CHAT_CHANNEL) {
      return "English Practice Lounge (Phòng chung)";
    }
    const partner = myFriends.find(
      (f) => user && makeDmChannelId(user.id, f.id) === activeChannelId
    );
    return partner ? `Trò chuyện với ${partner.name}` : "Trò chuyện 1-1";
  }, [activeChannelId, myFriends, user]);

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !postContent.trim()) return;
    createPost({
      content: postContent,
      category: postCategory,
      cefrLevel: metrics.cefrProgress.currentCefr,
      achievementBadge: attachMilestone
        ? `CEFR ${metrics.cefrProgress.currentCefr} • Streak ${metrics.streakDays} ngày • ${metrics.xp} XP`
        : undefined,
    });
    setPostContent("");
    setAttachMilestone(false);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !chatInput.trim()) return;
    sendMessage(activeChannelId, chatInput);
    setChatInput("");
  };

  const openDmWith = (targetUserId: string) => {
    if (!user) return;
    setActiveChannelId(makeDmChannelId(user.id, targetUserId));
    setActiveTab("chat");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Cộng đồng học viên LingoFlip
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Chia sẻ bài đăng, Kết bạn &amp; Luyện Chat tiếng Anh
          </h1>
        </div>

        <div className="grid grid-cols-3 sm:inline-flex rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("feed")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeTab === "feed"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Bảng tin</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("friends")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeTab === "friends"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Bạn bè ({myFriends.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("chat")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeTab === "chat"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <MessagesSquare className="h-4 w-4" />
            <span>Trò chuyện</span>
          </button>
        </div>
      </div>

      {!user && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 px-5 py-4 text-sm">
          <p className="font-medium text-indigo-900 dark:text-indigo-200">
            Bạn đang xem Cộng đồng ở Guest Mode. Đăng nhập để đăng bài chia sẻ,
            kết bạn và nhắn tin luyện tiếng Anh cùng mọi người!
          </p>
          <Link
            href="/auth/login"
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-indigo-700"
          >
            Đăng nhập ngay
          </Link>
        </div>
      )}

      {/* TAB 1: FEED */}
      {activeTab === "feed" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-5">
            {/* Post Composer */}
            {user && (
              <form
                onSubmit={handlePublishPost}
                className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-extrabold text-white ${AVATAR_COLOR_CLASSES[user.avatarColor]}`}
                  >
                    {getInitials(user.name)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Chia sẻ tiến bộ, mẹo học hoặc đặt câu hỏi tiếng Anh
                    </p>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="Hôm nay bạn đã học được từ mới hoặc cấu trúc nào thú vị? Chia sẻ cùng mọi người nhé..."
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={postCategory}
                      onChange={(e) =>
                        setPostCategory(
                          e.target.value as CommunityPost["category"]
                        )
                      }
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <option value="experience">Chia sẻ kinh nghiệm</option>
                      <option value="milestone">Khoe thành tích</option>
                      <option value="question">Hỏi đáp tiếng Anh</option>
                    </select>

                    <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={attachMilestone}
                        onChange={(e) => setAttachMilestone(e.target.checked)}
                        className="rounded text-indigo-600"
                      />
                      Đính kèm thẻ CEFR &amp; Streak
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={!postContent.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Đăng bài
                  </button>
                </div>
              </form>
            )}

            {/* Posts List */}
            {sortedPosts.map((post) => {
              const liked = post.likedBy.includes(user?.id ?? "guest");
              return (
                <article
                  key={post.id}
                  className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-extrabold text-white ${AVATAR_COLOR_CLASSES[post.authorAvatarColor]}`}
                      >
                        {getInitials(post.authorName)}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {post.authorName}
                          </span>
                          <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                            CEFR {post.authorCefr}
                          </span>
                          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            {AUDIENCE_LABELS[post.authorAudience]}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {CATEGORY_LABELS[post.category]} •{" "}
                          {formatTimeAgo(post.createdAt)}
                        </p>
                      </div>
                    </div>

                    {post.pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                        <Pin className="h-3 w-3" />
                        Ghim
                      </span>
                    )}
                  </div>

                  <p className="text-sm sm:text-base text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                    {post.content}
                  </p>

                  {post.achievementBadge && (
                    <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      {post.achievementBadge}
                    </div>
                  )}

                  {/* Like & Comment Bar */}
                  <div className="flex items-center gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleLikePost(post.id)}
                      className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        liked
                          ? "text-rose-600"
                          : "text-slate-500 dark:text-slate-400 hover:text-rose-600"
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${liked ? "fill-rose-600" : ""}`}
                      />
                      <span>{post.likedBy.length} Thích</span>
                    </button>

                    <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <MessageCircle className="h-4 w-4" />
                      <span>{post.comments.length} Bình luận</span>
                    </span>
                  </div>

                  {/* Comments */}
                  {post.comments.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {post.comments.map((cmt) => (
                        <div
                          key={cmt.id}
                          className="rounded-2xl bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs space-y-0.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {cmt.authorName}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {formatTimeAgo(cmt.createdAt)}
                            </span>
                          </div>
                          <p className="text-slate-700 dark:text-slate-300">
                            {cmt.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {user && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const text = commentInputs[post.id] ?? "";
                        if (!text.trim()) return;
                        addComment(post.id, text);
                        setCommentInputs((prev) => ({
                          ...prev,
                          [post.id]: "",
                        }));
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={commentInputs[post.id] ?? ""}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        placeholder="Viết bình luận động viên hoặc trả lời..."
                        className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-slate-900 dark:bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                      >
                        Gửi
                      </button>
                    </form>
                  )}
                </article>
              );
            })}
          </div>

          {/* Right Sidebar: Quick Friends & Lounge CTA */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Gợi ý kết bạn cùng học
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("friends")}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Xem tất cả
                </button>
              </div>
              <div className="space-y-3">
                {otherUsers.slice(0, 4).map((peer) => {
                  const rel = getRelationship(peer.id);
                  return (
                    <div
                      key={peer.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-extrabold text-white ${AVATAR_COLOR_CLASSES[peer.avatarColor]}`}
                        >
                          {getInitials(peer.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {peer.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {AUDIENCE_LABELS[peer.audienceGroup]}
                          </p>
                        </div>
                      </div>

                      {user ? (
                        rel.status === "accepted" ? (
                          <button
                            type="button"
                            onClick={() => openDmWith(peer.id)}
                            className="rounded-lg bg-indigo-50 dark:bg-indigo-950 px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 cursor-pointer"
                          >
                            Chat
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => sendFriendRequest(peer.id)}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
                          >
                            + Kết bạn
                          </button>
                        )
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Phòng luyện chat tiếng Anh
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Thực hành viết 1–2 câu tiếng Anh mỗi ngày với bạn bè giúp tăng
                phản xạ nhanh gấp đôi.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveChannelId(GLOBAL_CHAT_CHANNEL);
                  setActiveTab("chat");
                }}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Mở English Practice Lounge →
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: FRIENDS & DISCOVERY */}
      {activeTab === "friends" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                "all",
                "primary",
                "middle",
                "high",
                "university",
                "working",
              ] as const
            ).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setAudienceFilter(grp)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  audienceFilter === grp
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                }`}
              >
                {grp === "all" ? "Tất cả đối tượng" : AUDIENCE_LABELS[grp]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {otherUsers.map((peer) => {
              const rel = getRelationship(peer.id);
              return (
                <div
                  key={peer.id}
                  className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-extrabold text-white ${AVATAR_COLOR_CLASSES[peer.avatarColor]}`}
                      >
                        {getInitials(peer.name)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {peer.name}
                        </h3>
                        <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                          {AUDIENCE_LABELS[peer.audienceGroup]}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {peer.headline || peer.bio}
                    </p>

                    {peer.honoredTitle && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        <Sparkles className="h-3 w-3" />
                        {peer.honoredTitle}
                      </span>
                    )}
                  </div>

                  {user ? (
                    rel.status === "accepted" ? (
                      <div className="grid grid-cols-2 gap-2">
                        <span className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          <UserCheck className="h-3.5 w-3.5" />
                          Bạn bè
                        </span>
                        <button
                          type="button"
                          onClick={() => openDmWith(peer.id)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          <MessagesSquare className="h-3.5 w-3.5" />
                          Nhắn tin
                        </button>
                      </div>
                    ) : rel.status === "incoming_pending" &&
                      rel.connectionId ? (
                      <button
                        type="button"
                        onClick={() => acceptFriendRequest(rel.connectionId!)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                        Chấp nhận kết bạn
                      </button>
                    ) : rel.status === "outgoing_pending" ? (
                      <span className="w-full inline-flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 py-2.5 text-xs font-semibold text-slate-500">
                        Đã gửi lời mời
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => sendFriendRequest(peer.id)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        <UserPlus className="h-4 w-4" />
                        Kết bạn cùng học
                      </button>
                    )
                  ) : (
                    <Link
                      href="/auth/login"
                      className="w-full inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
                    >
                      Đăng nhập để kết bạn
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: CHAT */}
      {activeTab === "chat" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Channels Sidebar */}
          <div className="lg:col-span-4 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
            <p className="px-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Kênh trò chuyện
            </p>
            <button
              type="button"
              onClick={() => setActiveChannelId(GLOBAL_CHAT_CHANNEL)}
              className={`w-full flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                activeChannelId === GLOBAL_CHAT_CHANNEL
                  ? "bg-indigo-600 text-white"
                  : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <MessagesSquare className="h-4 w-4 shrink-0" />
              <span className="truncate">English Practice Lounge</span>
            </button>

            <p className="px-2 pt-3 text-xs font-bold uppercase tracking-wider text-slate-400">
              Bạn bè ({myFriends.length})
            </p>
            {myFriends.length === 0 ? (
              <p className="px-2 text-xs text-slate-500">
                Chưa có bạn bè. Qua tab &ldquo;Bạn bè&rdquo; để kết bạn và chat
                1-1 nhé!
              </p>
            ) : (
              myFriends.map((friend) => {
                const dmId = user ? makeDmChannelId(user.id, friend.id) : "";
                return (
                  <button
                    key={friend.id}
                    type="button"
                    onClick={() => setActiveChannelId(dmId)}
                    className={`w-full flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      activeChannelId === dmId
                        ? "bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300"
                        : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-extrabold text-white ${AVATAR_COLOR_CLASSES[friend.avatarColor]}`}
                    >
                      {getInitials(friend.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold truncate">
                        {friend.name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {AUDIENCE_LABELS[friend.audienceGroup]}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Chat Thread */}
          <div className="lg:col-span-8 flex flex-col rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden min-h-[460px]">
            <div className="border-b border-slate-100 dark:border-slate-800 px-5 py-4 flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                {activeChatTitle}
              </h2>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                Đang hoạt động
              </span>
            </div>

            <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[340px]">
              {channelMessages.length === 0 ? (
                <p className="text-center text-xs sm:text-sm text-slate-400 py-10">
                  Hãy gửi lời chào tiếng Anh đầu tiên để bắt đầu cuộc trò
                  chuyện!
                </p>
              ) : (
                channelMessages.map((msg) => {
                  const isMine = user && msg.senderId === user.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? "items-end" : "items-start"
                      }`}
                    >
                      <span className="text-[10px] font-semibold text-slate-400 mb-1 px-1">
                        {msg.senderName} • {formatTimeAgo(msg.createdAt)}
                      </span>
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          isMine
                            ? "bg-indigo-600 text-white rounded-br-sm"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm"
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick English Prompts + Input */}
            <div className="border-t border-slate-100 dark:border-slate-800 p-4 space-y-2.5 bg-slate-50/70 dark:bg-slate-950/60">
              {user && (
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_ENGLISH_PROMPTS.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setChatInput(sample)}
                      className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] text-slate-600 dark:text-slate-300 hover:border-indigo-400 cursor-pointer"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              )}

              {user ? (
                <form onSubmit={handleSendChat} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Nhập tin nhắn (tiếng Anh hoặc tiếng Việt)..."
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    Gửi
                  </button>
                </form>
              ) : (
                <Link
                  href="/auth/login"
                  className="block text-center rounded-xl bg-indigo-600 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-indigo-700"
                >
                  Đăng nhập để tham gia trò chuyện
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
