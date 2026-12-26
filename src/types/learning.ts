import type { EstimatedCefrLevel } from "@/types/admin";
import type { KidProgressState } from "@/types/kids";

export type LearningEventType =
  | "lesson_completed"
  | "review_session_completed"
  | "placement_completed";

export interface LearningEventRecord {
  id: string;
  userId: string;
  eventType: LearningEventType;
  lessonSlug: string | null;
  score: number | null;
  stars: number | null;
  estimatedLevel: EstimatedCefrLevel;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface LearningEventInput {
  eventType: LearningEventType;
  lessonSlug?: string | null;
  score?: number | null;
  stars?: number | null;
  estimatedLevel?: EstimatedCefrLevel;
  payload?: Record<string, unknown>;
}

export interface LearningProgressApiResponse {
  ok: true;
  backend: "supabase" | "local-db";
  progress: KidProgressState;
  recentEvents: LearningEventRecord[];
}
