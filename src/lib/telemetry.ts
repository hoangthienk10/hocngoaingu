import type { CefrLevel, StudySkill } from "@/types/study";

export type TelemetryEventName =
  | "placement_completed"
  | "lesson_completed"
  | "review_session_completed";

export interface TelemetryPayloadMap {
  placement_completed: {
    estimatedCefr: CefrLevel;
    scorePercent: number;
    totalQuestions: number;
    strengths: StudySkill[];
    weaknesses: StudySkill[];
    isGuest: boolean;
  };
  lesson_completed: {
    lessonSlug: string;
    trackSlug: string;
    level: CefrLevel;
    durationMinutes: number;
    quizAccuracy: number;
    isGuest: boolean;
  };
  review_session_completed: {
    cardsReviewed: number;
    remembered: number;
    vague: number;
    forgot: number;
    isGuest: boolean;
  };
}

export interface StoredTelemetryEvent<
  T extends TelemetryEventName = TelemetryEventName,
> {
  id: string;
  event: T;
  timestamp: string;
  payload: TelemetryPayloadMap[T];
}

const TELEMETRY_STORE_KEY = "lingoflip_telemetry_events_v1";
const MAX_STORED_EVENTS = 100;

export function trackEvent<T extends TelemetryEventName>(
  event: T,
  payload: TelemetryPayloadMap[T]
): StoredTelemetryEvent<T> {
  const entry: StoredTelemetryEvent<T> = {
    id: `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    event,
    timestamp: new Date().toISOString(),
    payload,
  };

  if (typeof window !== "undefined") {
    // Log cleanly to console so analytics adapters (GA4, PostHog, Mixpanel) can inspect/hook in
    console.info(`[LingoFlip Telemetry] ${event}`, entry);

    try {
      const existingRaw = window.localStorage.getItem(TELEMETRY_STORE_KEY);
      const existing: StoredTelemetryEvent[] = existingRaw
        ? (JSON.parse(existingRaw) as StoredTelemetryEvent[])
        : [];
      const next = [entry, ...existing].slice(0, MAX_STORED_EVENTS);
      window.localStorage.setItem(TELEMETRY_STORE_KEY, JSON.stringify(next));
      window.dispatchEvent(
        new CustomEvent("lingoflip-telemetry", { detail: entry })
      );
    } catch {
      // Ignore storage failures
    }
  }

  return entry;
}

export function getStoredTelemetryEvents(): StoredTelemetryEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(TELEMETRY_STORE_KEY);
    return raw ? (JSON.parse(raw) as StoredTelemetryEvent[]) : [];
  } catch {
    return [];
  }
}
