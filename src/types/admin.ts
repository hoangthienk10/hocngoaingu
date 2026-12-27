import type { ContactType, KidStage, MascotId } from "@/types/kids";

export type UserRole = "user" | "admin";
export type UserPlan = "free" | "pro" | "vip";
export type UserStatus = "active" | "suspended";

export type EstimatedCefrLevel =
  | "Pre-A1"
  | "A1"
  | "A2"
  | "B1"
  | "B2"
  | "C1"
  | null;

export interface UserProfileRecord {
  id: string;
  username: string | null;
  email: string;
  phone?: string | null;
  contactType: ContactType;
  verified: boolean;
  verifiedAt: string | null;
  name: string;
  role: UserRole;
  plan: UserPlan;
  status: UserStatus;
  estimatedLevel: EstimatedCefrLevel;
  createdAt: string;
  lastActiveAt: string;
  completedLessonsCount: number;
  stage: KidStage;
  mascot: MascotId;
  passwordHash: string;
  salt: string;
}

export type PublicUserProfile = Omit<
  UserProfileRecord,
  "passwordHash" | "salt"
>;

export interface AdminUsersStats {
  totalRegistered: number;
  newLast7Days: number;
  activeUsers: number;
  withPlacementCount: number;
  completedAtLeastOneCount: number;
  upgradedUsersCount: number;
  suspendedUsersCount: number;
}

export interface AdminUsersApiResponse {
  ok: true;
  users: PublicUserProfile[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
  stats: AdminUsersStats;
}
