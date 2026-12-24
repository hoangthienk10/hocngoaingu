export type EnglishLevel = "beginner" | "intermediate" | "advanced";

export type AvatarColor =
  | "indigo"
  | "violet"
  | "emerald"
  | "amber"
  | "rose"
  | "sky";

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  level: EnglishLevel;
  dailyGoal: number;
  bio: string;
  avatarColor: AvatarColor;
  createdAt: string;
}

export type PublicUser = Omit<UserAccount, "passwordHash" | "salt">;

export type RoadmapStepType = "topic_flashcard" | "topic_quiz" | "custom";

export interface RoadmapStep {
  id: string;
  title: string;
  description: string;
  type: RoadmapStepType;
  topicId?: string;
  targetWords?: number;
  targetQuizScore?: number;
  estimatedDays: number;
  manualCompleted: boolean;
}

export interface StudyRoadmap {
  id: string;
  title: string;
  goal: string;
  durationDays: number;
  dailyWordTarget: number;
  isActive: boolean;
  createdAt: string;
  steps: RoadmapStep[];
}

export const LEVEL_LABELS: Record<EnglishLevel, string> = {
  beginner: "Cơ bản (A1 - A2)",
  intermediate: "Trung cấp (B1 - B2)",
  advanced: "Nâng cao (C1+)",
};

export const AVATAR_COLOR_CLASSES: Record<AvatarColor, string> = {
  indigo: "from-indigo-500 to-blue-600",
  violet: "from-violet-500 to-purple-600",
  emerald: "from-emerald-500 to-teal-600",
  amber: "from-amber-500 to-orange-500",
  rose: "from-rose-500 to-pink-600",
  sky: "from-sky-500 to-cyan-600",
};
