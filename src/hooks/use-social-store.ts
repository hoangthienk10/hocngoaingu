"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  computeCefrProgression,
  computeStreak,
  readStudyStateForScope,
} from "@/hooks/use-study-store";
import { generateRandomId } from "@/lib/crypto";
import type {
  ChatMessage,
  CommunityPost,
  FriendConnection,
  LeaderboardEntry,
} from "@/types/social";
import type { CefrLevel } from "@/types/study";

const POSTS_KEY = "lingoflip_social_posts_v1";
const FRIENDS_KEY = "lingoflip_social_friends_v1";
const CHAT_KEY = "lingoflip_social_chat_v1";
const CHEERS_KEY = "lingoflip_leaderboard_cheers_v1";
const SOCIAL_SYNC_EVENT = "lingoflip-social-updated";

export const GLOBAL_CHAT_CHANNEL = "global-lounge";

export function makeDmChannelId(idA: string, idB: string): string {
  return `dm:${[idA, idB].sort().join(":")}`;
}

const SEED_POSTS: CommunityPost[] = [
  {
    id: "post_seed_1",
    authorId: "usr_admin_01",
    authorName: "Quản trị viên LingoFlip",
    authorAvatarColor: "violet",
    authorAudience: "working",
    authorCefr: "C1",
    category: "announcement",
    content:
      "Chúc mừng các học viên tuần này đã giữ vững chuỗi kiểm tra nhanh bài cũ mỗi sáng! Đừng quên thử tính năng kết bạn & luyện chat tiếng Anh ngay tại Phòng Practice Lounge nhé.",
    achievementBadge: "Thông báo & Tuyên dương tuần",
    likedBy: ["usr_peer_minhanh", "usr_peer_giabao"],
    comments: [
      {
        id: "cmt_1",
        authorId: "usr_peer_minhanh",
        authorName: "Nguyễn Minh Anh",
        authorAvatarColor: "indigo",
        content: "Cảm ơn đội ngũ! Bài kiểm tra nhanh đầu ngày giúp mình nhớ cụm 'on track' và 'bottleneck' rất lâu.",
        createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      },
    ],
    pinned: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
  },
  {
    id: "post_seed_2",
    authorId: "usr_peer_minhanh",
    authorName: "Nguyễn Minh Anh",
    authorAvatarColor: "indigo",
    authorAudience: "working",
    authorCefr: "B2",
    category: "milestone",
    content:
      "Vừa vượt qua bài kiểm tra cuối bài 'Thương lượng Deadline' đạt 100% và chính thức mở khóa mốc B2! Hôm nay áp dụng ngay cụm 'given our current workload' trong cuộc họp với khách hàng Singapore, rất tự nhiên luôn!",
    achievementBadge: "Vượt bài 100% • Đạt mốc B2",
    likedBy: ["usr_peer_giabao", "usr_peer_khanhlinh"],
    comments: [],
    createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
  },
  {
    id: "post_seed_3",
    authorId: "usr_peer_giabao",
    authorName: "Trần Gia Bảo",
    authorAvatarColor: "emerald",
    authorAudience: "university",
    authorCefr: "B2",
    category: "experience",
    content:
      "Mẹo nhỏ cho các bạn sinh viên luyện phỏng vấn STAR: hãy bật tốc độ 0.8x đọc nhại lại (shadowing) 2 lượt rồi mới làm bài sắp xếp câu. Có bạn nào cùng nhóm Đại học muốn kết bạn luyện chat tiếng Anh không?",
    likedBy: ["usr_peer_khanhlinh"],
    comments: [],
    createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
  },
  {
    id: "post_seed_4",
    authorId: "usr_peer_khanhlinh",
    authorName: "Lê Khánh Linh",
    authorAvatarColor: "sky",
    authorAudience: "high",
    authorCefr: "B1",
    category: "question",
    content:
      "Mọi người ơi, khi viết bài luận THPT thì dùng 'Instead of + V-ing' với 'Rather than' khác nhau sắc thái thế nào ạ? Mình mới học bài Thói quen tự học thấy cấu trúc này hay quá!",
    likedBy: ["usr_peer_minhanh"],
    comments: [],
    createdAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
  },
];

const SEED_FRIENDS: FriendConnection[] = [
  {
    id: "fr_seed_1",
    fromUserId: "usr_peer_minhanh",
    toUserId: "usr_peer_giabao",
    status: "accepted",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    id: "fr_seed_2",
    fromUserId: "usr_peer_khanhlinh",
    toUserId: "usr_peer_minhanh",
    status: "accepted",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

const SEED_CHAT: ChatMessage[] = [
  {
    id: "msg_seed_1",
    channelId: GLOBAL_CHAT_CHANNEL,
    senderId: "usr_peer_minhanh",
    senderName: "Nguyễn Minh Anh",
    senderAvatarColor: "indigo",
    text: "Hi everyone! How is your English study going today? Let's practice one sentence in English!",
    createdAt: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
  },
  {
    id: "msg_seed_2",
    channelId: GLOBAL_CHAT_CHANNEL,
    senderId: "usr_peer_giabao",
    senderName: "Trần Gia Bảo",
    senderAvatarColor: "emerald",
    text: "Hey Minh Anh! I just finished my daily quick check and reviewed 5 interview phrases.",
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
  },
  {
    id: "msg_seed_3",
    channelId: makeDmChannelId("usr_peer_minhanh", "usr_peer_giabao"),
    senderId: "usr_peer_giabao",
    senderName: "Trần Gia Bảo",
    senderAvatarColor: "emerald",
    text: "Chị Minh Anh ơi, cuối tuần này tụi mình ôn chung bài đàm phán deadline nhé!",
    createdAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
  },
];

// Baseline peer metrics so leaderboard looks realistic out of the box
const PEER_SEED_STATS: Record<
  string,
  { xp: number; streak: number; lessonsPassed: number; cefr: CefrLevel; cefrScore: number }
> = {
  usr_peer_minhanh: { xp: 780, streak: 12, lessonsPassed: 6, cefr: "B2", cefrScore: 645 },
  usr_peer_giabao: { xp: 710, streak: 14, lessonsPassed: 5, cefr: "B2", cefrScore: 615 },
  usr_peer_khanhlinh: { xp: 540, streak: 9, lessonsPassed: 4, cefr: "B1", cefrScore: 495 },
  usr_peer_bemin: { xp: 390, streak: 7, lessonsPassed: 3, cefr: "A1", cefrScore: 185 },
  usr_admin_01: { xp: 920, streak: 21, lessonsPassed: 8, cefr: "C1", cefrScore: 860 },
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(SOCIAL_SYNC_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function useSocialStore() {
  const { user, allUsers, isAuthReady } = useAuth();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [friends, setFriends] = useState<FriendConnection[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [cheers, setCheers] = useState<Record<string, number>>({});
  const [isSocialReady, setIsSocialReady] = useState(false);

  const syncAll = useCallback(() => {
    setPosts(readJson<CommunityPost[]>(POSTS_KEY, SEED_POSTS));
    setFriends(readJson<FriendConnection[]>(FRIENDS_KEY, SEED_FRIENDS));
    setMessages(readJson<ChatMessage[]>(CHAT_KEY, SEED_CHAT));
    setCheers(
      readJson<Record<string, number>>(CHEERS_KEY, {
        usr_peer_minhanh: 18,
        usr_peer_giabao: 15,
        usr_peer_khanhlinh: 11,
        usr_peer_bemin: 9,
      })
    );
  }, []);

  useEffect(() => {
    syncAll();
    setIsSocialReady(true);

    const handleSync = () => syncAll();
    window.addEventListener("storage", handleSync);
    window.addEventListener(SOCIAL_SYNC_EVENT, handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(SOCIAL_SYNC_EVENT, handleSync);
    };
  }, [syncAll]);

  const createPost = useCallback(
    (input: {
      content: string;
      category: CommunityPost["category"];
      achievementBadge?: string;
      cefrLevel?: CefrLevel;
    }) => {
      if (!user || !input.content.trim()) return;
      const current = readJson<CommunityPost[]>(POSTS_KEY, SEED_POSTS);
      const newPost: CommunityPost = {
        id: generateRandomId("post"),
        authorId: user.id,
        authorName: user.name,
        authorAvatarColor: user.avatarColor,
        authorAudience: user.audienceGroup,
        authorCefr: input.cefrLevel ?? "B1",
        category: input.category,
        content: input.content.trim(),
        achievementBadge: input.achievementBadge,
        likedBy: [],
        comments: [],
        createdAt: new Date().toISOString(),
      };
      const next = [newPost, ...current];
      setPosts(next);
      writeJson(POSTS_KEY, next);
    },
    [user]
  );

  const toggleLikePost = useCallback(
    (postId: string) => {
      const actorId = user?.id ?? "guest";
      const current = readJson<CommunityPost[]>(POSTS_KEY, SEED_POSTS);
      const next = current.map((post) => {
        if (post.id !== postId) return post;
        const liked = post.likedBy.includes(actorId);
        return {
          ...post,
          likedBy: liked
            ? post.likedBy.filter((id) => id !== actorId)
            : [...post.likedBy, actorId],
        };
      });
      setPosts(next);
      writeJson(POSTS_KEY, next);
    },
    [user]
  );

  const addComment = useCallback(
    (postId: string, content: string) => {
      if (!user || !content.trim()) return;
      const current = readJson<CommunityPost[]>(POSTS_KEY, SEED_POSTS);
      const next = current.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          comments: [
            ...post.comments,
            {
              id: generateRandomId("cmt"),
              authorId: user.id,
              authorName: user.name,
              authorAvatarColor: user.avatarColor,
              content: content.trim(),
              createdAt: new Date().toISOString(),
            },
          ],
        };
      });
      setPosts(next);
      writeJson(POSTS_KEY, next);
    },
    [user]
  );

  const deletePost = useCallback((postId: string) => {
    const current = readJson<CommunityPost[]>(POSTS_KEY, SEED_POSTS);
    const next = current.filter((p) => p.id !== postId);
    setPosts(next);
    writeJson(POSTS_KEY, next);
  }, []);

  const togglePinPost = useCallback((postId: string) => {
    const current = readJson<CommunityPost[]>(POSTS_KEY, SEED_POSTS);
    const next = current.map((p) =>
      p.id === postId ? { ...p, pinned: !p.pinned } : p
    );
    setPosts(next);
    writeJson(POSTS_KEY, next);
  }, []);

  // FRIENDS
  const getRelationship = useCallback(
    (otherUserId: string): {
      status: "none" | "outgoing_pending" | "incoming_pending" | "accepted";
      connectionId?: string;
    } => {
      if (!user || user.id === otherUserId) return { status: "none" };
      const conn = friends.find(
        (f) =>
          (f.fromUserId === user.id && f.toUserId === otherUserId) ||
          (f.fromUserId === otherUserId && f.toUserId === user.id)
      );
      if (!conn) return { status: "none" };
      if (conn.status === "accepted") {
        return { status: "accepted", connectionId: conn.id };
      }
      return {
        status:
          conn.fromUserId === user.id ? "outgoing_pending" : "incoming_pending",
        connectionId: conn.id,
      };
    },
    [friends, user]
  );

  const sendFriendRequest = useCallback(
    (targetUserId: string) => {
      if (!user || user.id === targetUserId) return;
      const current = readJson<FriendConnection[]>(FRIENDS_KEY, SEED_FRIENDS);
      const exists = current.some(
        (f) =>
          (f.fromUserId === user.id && f.toUserId === targetUserId) ||
          (f.fromUserId === targetUserId && f.toUserId === user.id)
      );
      if (exists) return;

      // Auto-accept requests to seeded demo peers so the learner can immediately chat!
      const isSeededPeer = targetUserId.startsWith("usr_peer_") || targetUserId === "usr_admin_01";
      const next: FriendConnection[] = [
        ...current,
        {
          id: generateRandomId("fr"),
          fromUserId: user.id,
          toUserId: targetUserId,
          status: isSeededPeer ? "accepted" : "pending",
          createdAt: new Date().toISOString(),
        },
      ];
      setFriends(next);
      writeJson(FRIENDS_KEY, next);
    },
    [user]
  );

  const acceptFriendRequest = useCallback((connectionId: string) => {
    const current = readJson<FriendConnection[]>(FRIENDS_KEY, SEED_FRIENDS);
    const next = current.map((f) =>
      f.id === connectionId ? { ...f, status: "accepted" as const } : f
    );
    setFriends(next);
    writeJson(FRIENDS_KEY, next);
  }, []);

  const removeFriend = useCallback((connectionId: string) => {
    const current = readJson<FriendConnection[]>(FRIENDS_KEY, SEED_FRIENDS);
    const next = current.filter((f) => f.id !== connectionId);
    setFriends(next);
    writeJson(FRIENDS_KEY, next);
  }, []);

  // CHAT
  const sendMessage = useCallback(
    (channelId: string, text: string) => {
      if (!user || !text.trim()) return;
      const current = readJson<ChatMessage[]>(CHAT_KEY, SEED_CHAT);
      const nextMsg: ChatMessage = {
        id: generateRandomId("msg"),
        channelId,
        senderId: user.id,
        senderName: user.name,
        senderAvatarColor: user.avatarColor,
        text: text.trim(),
        createdAt: new Date().toISOString(),
      };
      const next = [...current, nextMsg];
      setMessages(next);
      writeJson(CHAT_KEY, next);
    },
    [user]
  );

  // CHEERS & LEADERBOARD
  const cheerStudent = useCallback((targetUserId: string) => {
    const current = readJson<Record<string, number>>(CHEERS_KEY, {});
    const next = {
      ...current,
      [targetUserId]: (current[targetUserId] ?? 0) + 1,
    };
    setCheers(next);
    writeJson(CHEERS_KEY, next);
  }, []);

  const leaderboard = useMemo<LeaderboardEntry[]>(() => {
    if (!isAuthReady) return [];
    return allUsers
      .filter((u) => u.role === "student" || u.id === user?.id)
      .map((u) => {
        const stored = readStudyStateForScope(u.id);
        const seed = PEER_SEED_STATS[u.id];
        const passed = Object.values(stored.lessons).filter(
          (l) => l.passedTest || l.completed
        ).length;
        const streak = computeStreak(stored.dailyMinutes);
        const cefrProg = computeCefrProgression(stored);

        const hasOwnProgress =
          stored.xp > 0 || passed > 0 || Boolean(stored.placementResult);

        return {
          userId: u.id,
          name: u.name,
          email: u.email,
          audienceGroup: u.audienceGroup,
          avatarColor: u.avatarColor,
          cefrLevel: hasOwnProgress
            ? cefrProg.currentCefr
            : seed?.cefr ?? "A1",
          cefrScore: hasOwnProgress
            ? cefrProg.currentScore
            : seed?.cefrScore ?? 120,
          xp: stored.xp + (seed?.xp ?? 0),
          streakDays: Math.max(streak, seed?.streak ?? 0),
          lessonsPassed: passed + (seed?.lessonsPassed ?? 0),
          honoredTitle: u.honoredTitle ?? null,
          cheersCount: cheers[u.id] ?? 0,
        };
      })
      .sort((a, b) => b.xp - a.xp || b.streakDays - a.streakDays);
  }, [allUsers, cheers, isAuthReady, user?.id]);

  const myFriends = useMemo(() => {
    if (!user) return [];
    const friendIds = new Set<string>();
    for (const f of friends) {
      if (f.status !== "accepted") continue;
      if (f.fromUserId === user.id) friendIds.add(f.toUserId);
      if (f.toUserId === user.id) friendIds.add(f.fromUserId);
    }
    return allUsers.filter((u) => friendIds.has(u.id));
  }, [allUsers, friends, user]);

  return {
    posts,
    friends,
    myFriends,
    messages,
    leaderboard,
    isSocialReady,
    createPost,
    toggleLikePost,
    addComment,
    deletePost,
    togglePinPost,
    getRelationship,
    sendFriendRequest,
    acceptFriendRequest,
    removeFriend,
    sendMessage,
    cheerStudent,
  };
}
