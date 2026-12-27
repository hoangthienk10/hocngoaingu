import type { KidStage } from "@/types/kids";

const GUEST_TRIAL_STORAGE_KEY = "tacb_guest_trial_v1";

/**
 * Each age group has exactly ONE designated free trial lesson for guests.
 * After finishing the free trial (or when trying to open any other lesson/feature),
 * the guest must register an account to unlock the full curriculum and AI Studio.
 */
export const TRIAL_LESSON_BY_STAGE: Record<KidStage, string> = {
  preschool: "mau-sac-cau-vong",
  primary_1_2: "gia-dinh-yeu-thuong",
  primary_3_5: "thoi-tiet-va-bon-mua",
};

export const ALL_TRIAL_SLUGS: string[] = Object.values(TRIAL_LESSON_BY_STAGE);

export interface GuestTrialState {
  startedSlug: string | null;
  completedSlug: string | null;
  completedAt: string | null;
}

const EMPTY_TRIAL_STATE: GuestTrialState = {
  startedSlug: null,
  completedSlug: null,
  completedAt: null,
};

export function isTrialLessonSlug(slug: string): boolean {
  return ALL_TRIAL_SLUGS.includes(slug);
}

export function readGuestTrialState(): GuestTrialState {
  if (typeof window === "undefined") return EMPTY_TRIAL_STATE;
  try {
    const raw = window.localStorage.getItem(GUEST_TRIAL_STORAGE_KEY);
    if (!raw) return EMPTY_TRIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<GuestTrialState>;
    return {
      startedSlug:
        typeof parsed.startedSlug === "string" ? parsed.startedSlug : null,
      completedSlug:
        typeof parsed.completedSlug === "string" ? parsed.completedSlug : null,
      completedAt:
        typeof parsed.completedAt === "string" ? parsed.completedAt : null,
    };
  } catch {
    return EMPTY_TRIAL_STATE;
  }
}

export function markGuestTrialStarted(slug: string): GuestTrialState {
  const prev = readGuestTrialState();
  const next: GuestTrialState = {
    ...prev,
    startedSlug: prev.startedSlug ?? slug,
  };
  try {
    window.localStorage.setItem(GUEST_TRIAL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function markGuestTrialCompleted(slug: string): GuestTrialState {
  const prev = readGuestTrialState();
  const next: GuestTrialState = {
    startedSlug: prev.startedSlug ?? slug,
    completedSlug: slug,
    completedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(GUEST_TRIAL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function getGuestLessonAccess(
  slug: string,
  trial: GuestTrialState
): { allowed: boolean; reason: "trial_ok" | "trial_finished" | "members_only" } {
  if (trial.completedSlug) {
    return { allowed: false, reason: "trial_finished" };
  }
  if (!isTrialLessonSlug(slug)) {
    return { allowed: false, reason: "members_only" };
  }
  return { allowed: true, reason: "trial_ok" };
}
