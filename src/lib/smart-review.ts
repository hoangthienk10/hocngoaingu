import type { KidStage, KidVocabCard } from "@/types/kids";

export interface SrsWordItem {
  id: string; // `${stage}:${word.toLowerCase()}`
  word: string;
  ipa: string;
  emoji: string;
  visualSeed: string;
  meaningVi: string;
  lessonSlug: string;
  stage: KidStage;
  /** 1 = Chưa nhớ / hay sai (ôn ngay), 2 = Hơi nhớ (1 ngày), 3 = Nhớ rõ (4 ngày) */
  box: 1 | 2 | 3;
  wrongCount: number;
  correctCount: number;
  nextReviewAt: string;
  lastReviewedAt: string;
}

export interface StudyTelemetryStore {
  version: 1;
  srsWords: SrsWordItem[];
  /** Minutes studied per YYYY-MM-DD */
  minutesByDate: Record<string, number>;
  /** Lessons completed per YYYY-MM-DD */
  lessonsByDate: Record<string, number>;
  /** Recent AI pronunciation accuracy scores (0-100) */
  pronunciationScores: number[];
}

const KEY_PREFIX = "tacb_smart_study_v1";

const EMPTY_STORE: StudyTelemetryStore = {
  version: 1,
  srsWords: [],
  minutesByDate: {},
  lessonsByDate: {},
  pronunciationScores: [],
};

export function getDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

export function readSmartStudyStore(scope: string): StudyTelemetryStore {
  if (typeof window === "undefined") return EMPTY_STORE;
  try {
    const raw = window.localStorage.getItem(`${KEY_PREFIX}:${scope}`);
    if (!raw) return EMPTY_STORE;
    const parsed = JSON.parse(raw) as Partial<StudyTelemetryStore>;
    return {
      version: 1,
      srsWords: Array.isArray(parsed.srsWords) ? parsed.srsWords : [],
      minutesByDate: parsed.minutesByDate ?? {},
      lessonsByDate: parsed.lessonsByDate ?? {},
      pronunciationScores: Array.isArray(parsed.pronunciationScores)
        ? parsed.pronunciationScores
        : [],
    };
  } catch {
    return EMPTY_STORE;
  }
}

export function writeSmartStudyStore(
  scope: string,
  next: StudyTelemetryStore
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${KEY_PREFIX}:${scope}`, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

export function addStudiedCardsToSrs(
  scope: string,
  stage: KidStage,
  lessonSlug: string,
  cards: KidVocabCard[]
): void {
  const store = readSmartStudyStore(scope);
  const now = new Date().toISOString();
  const byId = new Map(store.srsWords.map((w) => [w.id, w]));

  for (const card of cards) {
    const id = `${stage}:${card.word.trim().toLowerCase()}`;
    if (!byId.has(id)) {
      byId.set(id, {
        id,
        word: card.word,
        ipa: card.ipa,
        emoji: card.emoji,
        visualSeed: card.visualSeed ?? card.id,
        meaningVi: card.meaningVi,
        lessonSlug,
        stage,
        box: 1,
        wrongCount: 0,
        correctCount: 0,
        nextReviewAt: now,
        lastReviewedAt: now,
      });
    }
  }

  writeSmartStudyStore(scope, {
    ...store,
    srsWords: Array.from(byId.values()).slice(-300),
  });
}

export function recordSrsMistake(
  scope: string,
  stage: KidStage,
  lessonSlug: string,
  card: Pick<KidVocabCard, "word" | "ipa" | "emoji" | "meaningVi" | "id" | "visualSeed">
): void {
  const store = readSmartStudyStore(scope);
  const now = new Date().toISOString();
  const id = `${stage}:${card.word.trim().toLowerCase()}`;
  const existing = store.srsWords.find((w) => w.id === id);

  const updated: SrsWordItem = existing
    ? {
        ...existing,
        box: 1,
        wrongCount: existing.wrongCount + 1,
        nextReviewAt: now,
        lastReviewedAt: now,
      }
    : {
        id,
        word: card.word,
        ipa: card.ipa,
        emoji: card.emoji,
        visualSeed: card.visualSeed ?? card.id,
        meaningVi: card.meaningVi,
        lessonSlug,
        stage,
        box: 1,
        wrongCount: 1,
        correctCount: 0,
        nextReviewAt: now,
        lastReviewedAt: now,
      };

  const nextList = [updated, ...store.srsWords.filter((w) => w.id !== id)].slice(
    0,
    300
  );
  writeSmartStudyStore(scope, { ...store, srsWords: nextList });
}

export function gradeSrsWord(
  scope: string,
  wordId: string,
  rating: "forgot" | "fuzzy" | "known"
): StudyTelemetryStore {
  const store = readSmartStudyStore(scope);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const nextWords = store.srsWords.map((item) => {
    if (item.id !== wordId) return item;
    if (rating === "forgot") {
      return {
        ...item,
        box: 1 as const,
        wrongCount: item.wrongCount + 1,
        nextReviewAt: nowIso,
        lastReviewedAt: nowIso,
      };
    }
    if (rating === "fuzzy") {
      return {
        ...item,
        box: 2 as const,
        correctCount: item.correctCount + 1,
        nextReviewAt: new Date(nowMs + 24 * 60 * 60 * 1000).toISOString(),
        lastReviewedAt: nowIso,
      };
    }
    return {
      ...item,
      box: 3 as const,
      correctCount: item.correctCount + 1,
      nextReviewAt: new Date(nowMs + 4 * 24 * 60 * 60 * 1000).toISOString(),
      lastReviewedAt: nowIso,
    };
  });

  const nextStore: StudyTelemetryStore = { ...store, srsWords: nextWords };
  writeSmartStudyStore(scope, nextStore);
  return nextStore;
}

export function addStudyMinutesToday(scope: string, addMinutes: number): number {
  const store = readSmartStudyStore(scope);
  const key = getDateKey();
  const nextVal = Math.round(((store.minutesByDate[key] ?? 0) + addMinutes) * 10) / 10;
  writeSmartStudyStore(scope, {
    ...store,
    minutesByDate: { ...store.minutesByDate, [key]: nextVal },
  });
  return nextVal;
}

export function incrementLessonsToday(scope: string): void {
  const store = readSmartStudyStore(scope);
  const key = getDateKey();
  writeSmartStudyStore(scope, {
    ...store,
    lessonsByDate: {
      ...store.lessonsByDate,
      [key]: (store.lessonsByDate[key] ?? 0) + 1,
    },
  });
}

export function recordPronunciationScore(scope: string, score: number): void {
  const store = readSmartStudyStore(scope);
  const clamped = Math.min(100, Math.max(0, Math.round(score)));
  writeSmartStudyStore(scope, {
    ...store,
    pronunciationScores: [clamped, ...store.pronunciationScores].slice(0, 50),
  });
}

export function getTodayMinutesStudied(scope: string): number {
  const store = readSmartStudyStore(scope);
  return Math.round(store.minutesByDate[getDateKey()] ?? 0);
}

export function getLast7DaysReport(scope: string): Array<{
  dateKey: string;
  label: string;
  minutes: number;
  lessons: number;
}> {
  const store = readSmartStudyStore(scope);
  const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const result = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const key = getDateKey(d);
    result.push({
      dateKey: key,
      label: dayNames[d.getDay()],
      minutes: Math.round(store.minutesByDate[key] ?? 0),
      lessons: store.lessonsByDate[key] ?? 0,
    });
  }
  return result;
}
