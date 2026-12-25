import type { AudienceGroup, AvatarColor } from "@/types/user";
import type { CefrLevel } from "@/types/study";

export interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarColor: AvatarColor;
  content: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarColor: AvatarColor;
  authorAudience: AudienceGroup;
  authorCefr: CefrLevel;
  category: "experience" | "milestone" | "question" | "announcement";
  content: string;
  achievementBadge?: string;
  likedBy: string[];
  comments: PostComment[];
  pinned?: boolean;
  createdAt: string;
}

export interface FriendConnection {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: "pending" | "accepted";
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  channelId: string; // "global-lounge" or sorted "dm:<id1>:<id2>"
  senderId: string;
  senderName: string;
  senderAvatarColor: AvatarColor;
  text: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  email: string;
  audienceGroup: AudienceGroup;
  avatarColor: AvatarColor;
  cefrLevel: CefrLevel;
  cefrScore: number;
  xp: number;
  streakDays: number;
  lessonsPassed: number;
  honoredTitle?: string | null;
  cheersCount: number;
}
