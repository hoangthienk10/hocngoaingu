import { STATIC_AUDIO_IDS } from "@/data/static-audio-manifest";
import {
  cleanTextForSpeech,
  computeStaticAudioId,
  resolveStaticAudioUrl,
} from "@/lib/audio-hash";
import type { KidLesson } from "@/types/kids";

const OFFLINE_STORAGE_KEY = "tacb_offline_lessons_v1";
const AUDIO_CACHE_NAME = "tacb-offline-audio-v1";

export interface OfflineLessonRecord {
  slug: string;
  savedAt: string;
  audioCount: number;
  lesson: KidLesson;
}

export function listOfflineLessons(): OfflineLessonRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineLessonRecord[]) : [];
  } catch {
    return [];
  }
}

export function getOfflineLessonBySlug(slug: string): KidLesson | null {
  const found = listOfflineLessons().find((item) => item.slug === slug);
  return found?.lesson ?? null;
}

export function isLessonSavedOffline(slug: string): boolean {
  return listOfflineLessons().some((item) => item.slug === slug);
}

export function removeOfflineLesson(slug: string): OfflineLessonRecord[] {
  const next = listOfflineLessons().filter((item) => item.slug !== slug);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

/**
 * Downloads the full lesson payload + its EN/VI MP3 audio clips into browser Cache API
 * so the child can study & hear audio even without an Internet connection!
 */
export async function saveLessonOffline(
  lesson: KidLesson
): Promise<{ ok: boolean; audioCount: number }> {
  if (typeof window === "undefined") return { ok: false, audioCount: 0 };

  const audioUrls = new Set<string>();
  const addTextUrl = (lang: "vi" | "en", text: string) => {
    const cleaned = cleanTextForSpeech(text, lang);
    if (!cleaned) return;
    const id = computeStaticAudioId(lang, cleaned);
    if (STATIC_AUDIO_IDS.has(id)) {
      audioUrls.add(resolveStaticAudioUrl(id));
    } else {
      audioUrls.add(`/api/tts?lang=${lang}&text=${encodeURIComponent(cleaned)}`);
    }
  };

  addTextUrl("vi", `Chào bé yêu! Cùng học bài ${lesson.title} nhé!`);
  for (const card of lesson.vocabCards) {
    addTextUrl("en", card.word);
    addTextUrl("vi", card.meaningVi);
    addTextUrl("en", card.exampleEn);
    addTextUrl("vi", card.exampleVi);
  }
  for (const line of lesson.storyLines) {
    addTextUrl("en", line.en);
    addTextUrl("vi", line.vi);
  }

  let cachedAudio = 0;
  try {
    if ("caches" in window) {
      const cache = await window.caches.open(AUDIO_CACHE_NAME);
      const urls = Array.from(audioUrls);
      await Promise.all(
        urls.map(async (url) => {
          try {
            const res = await fetch(url);
            if (res.ok) {
              await cache.put(url, res.clone());
              cachedAudio += 1;
            }
          } catch {
            // ignore individual fetch error
          }
        })
      );
    }
  } catch {
    // Cache API unavailable in private browsing; still save JSON offline
  }

  const record: OfflineLessonRecord = {
    slug: lesson.slug,
    savedAt: new Date().toISOString(),
    audioCount: cachedAudio,
    lesson,
  };

  const existing = listOfflineLessons().filter((r) => r.slug !== lesson.slug);
  const next = [record, ...existing].slice(0, 30);

  try {
    window.localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(next));
    return { ok: true, audioCount: cachedAudio };
  } catch {
    return { ok: false, audioCount: cachedAudio };
  }
}
