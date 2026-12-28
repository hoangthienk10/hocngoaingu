import { STATIC_AUDIO_IDS } from "@/data/static-audio-manifest";
import {
  cleanTextForSpeech,
  computeStaticAudioId,
  resolveStaticAudioUrl,
} from "@/lib/audio-hash";

export { cleanTextForSpeech };

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  lang?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
  onBlocked?: () => void;
}

export interface SpeechStep {
  lang: "en" | "vi";
  text: string;
  rate?: number;
  pitch?: number;
  /** Natural pause (ms) after this step before the next step starts. */
  pauseAfterMs?: number;
}

export interface VietnameseVoiceStatus {
  checked: boolean;
  hasFemaleVoice: boolean;
  selectedVoiceName: string | null;
  onlyMaleAvailable: boolean;
}

let activeSequenceId = 0;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;
let activeAudio: HTMLAudioElement | null = null;
let activePauseTimer: ReturnType<typeof setTimeout> | null = null;
let activePauseResolve: (() => void) | null = null;

// Preloaded static MP3 cache (0ms playback, 0 AI calls!) + fallback server TTS cache
const preloadedStaticUrls = new Set<string>();
const clientServerTtsCache = new Map<string, string>();
let serverTtsCooldownUntil = 0;

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined";
}

function hasBrowserSpeechSynthesis(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function refreshVoiceCache(): SpeechSynthesisVoice[] {
  if (!hasBrowserSpeechSynthesis()) return [];
  const synth = window.speechSynthesis;
  if (!voicesListenerAttached) {
    voicesListenerAttached = true;
    synth.addEventListener?.("voiceschanged", () => {
      cachedVoices = synth.getVoices();
    });
  }
  const latest = synth.getVoices();
  if (latest.length > 0) {
    cachedVoices = latest;
  }
  return cachedVoices;
}

export function ensureVoicesLoaded(
  timeoutMs = 300
): Promise<SpeechSynthesisVoice[]> {
  if (!hasBrowserSpeechSynthesis()) return Promise.resolve([]);
  const immediate = refreshVoiceCache();
  if (immediate.length > 0) return Promise.resolve(immediate);

  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve(refreshVoiceCache());
    };
    const timer = setTimeout(finish, timeoutMs);
    const onChanged = () => {
      clearTimeout(timer);
      synth.removeEventListener?.("voiceschanged", onChanged);
      finish();
    };
    synth.addEventListener?.("voiceschanged", onChanged);
  });
}

export function isMaleVietnameseVoice(v: SpeechSynthesisVoice): boolean {
  const id = `${v.name} ${v.voiceURI}`;
  return /NamMinh|Nam Minh|Microsoft An|\bAn\b|vi-vn-x-vid|vi-vn-x-vif|vnm-m|m00|\bMale\b|Giọng nam|\bNam\b|\bMinh\b|\bTrung\b|\bHùng\b|\bHung\b|\bTuấn\b|\bTuan\b|\bQuân\b|\bQuan\b|\bLong\b|\bĐức\b|\bDuc\b/i.test(
    id
  );
}

export function isMaleEnglishVoice(v: SpeechSynthesisVoice): boolean {
  const id = `${v.name} ${v.voiceURI}`;
  return /en-us-x-iom|en-us-x-iol|en-us-x-tpd|en-gb-x-gbb|en-gb-x-gbd|en-gb-x-rjs|Google UK English Male|\b(David|Mark|Guy|Daniel|Alex|Fred|George|Ryan|Christopher|Eric|Steffan|Andrew|Brian|Roger|Thomas|Arthur|Oliver|Liam|Aaron|Martin|James|William|Richard|Male)\b/i.test(
    id
  );
}

export function selectPreferredEnglishVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  if (!enVoices.length) return null;

  const femaleCandidates = enVoices.filter((v) => !isMaleEnglishVoice(v));
  const pool = femaleCandidates.length > 0 ? femaleCandidates : enVoices;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const id = `${v.name} ${v.voiceURI}`;
    let score = 0;
    const lang = v.lang.toLowerCase();

    if (lang === "en-us") score += 25;
    else if (lang === "en-gb") score += 18;
    else if (lang === "en-au") score += 12;

    if (/\b(Ana|Maisie)\b/i.test(id)) score += 130;
    if (/Aria|Jenny|Emma|Ava|Sonia|Libby|Michelle/i.test(id)) score += 110;
    if (
      /en-us-x-sfg|en-us-x-tpf|en-us-x-iob|en-us-x-tpc|en-gb-x-gba|en-gb-x-gbc/i.test(
        id
      )
    ) {
      score += 100;
    }
    if (
      /Samantha|Nicky|Victoria|Karen|Tessa|Moira|Fiona|Kathy|Zira|Hazel|Susan/i.test(
        id
      )
    ) {
      score += 90;
    }
    if (/Google US English|Google UK English Female/i.test(id)) score += 95;
    if (/Female|Woman|Girl|Child|Kid/i.test(id)) score += 80;
    if (/Natural|Online|Neural|Premium|Enhanced/i.test(id)) score += 20;

    return score;
  };

  return [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
}

export function selectPreferredVietnameseVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("vi"));
  if (!viVoices.length) return null;

  const femaleCandidates = viVoices.filter((v) => !isMaleVietnameseVoice(v));
  if (femaleCandidates.length === 0) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const id = `${v.name} ${v.voiceURI}`;
    let score = 0;
    if (v.lang.toLowerCase() === "vi-vn") score += 25;

    if (/HoaiMy|Hoài My/i.test(id)) score += 140;
    if (/Linh/i.test(id)) score += 130;
    if (/vi-vn-x-gft/i.test(id)) score += 125;
    if (/vi-vn-x-vic|vi-vn-x-vie/i.test(id)) score += 120;
    if (
      /vnm-f|f00|Female|Nữ|Girl|Child|Kid|Mai|Lan|Ngọc|Ngoc|Trang|Chi|Thảo|Thao|Hương|Huong|Phương|Phuong|Vy|Nhi/i.test(
        id
      )
    ) {
      score += 110;
    }
    if (/Google/i.test(id)) score += 80;
    if (/Natural|Online|Neural|Premium|Enhanced/i.test(id)) score += 25;
    if (/network/i.test(id)) score += 15;

    return score;
  };

  return (
    [...femaleCandidates].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ??
    null
  );
}

export function getVietnameseVoiceStatus(): VietnameseVoiceStatus {
  return {
    checked: true,
    hasFemaleVoice: true,
    selectedVoiceName: "Kho âm thanh giọng nữ chuẩn (MP3 tĩnh)",
    onlyMaleAvailable: false,
  };
}

/**
 * Lightweight browser preload ONLY for pre-baked static MP3s in STATIC_AUDIO_IDS
 * (ZERO API calls, ZERO AI quota, makes clicking any card button 0ms instant!).
 */
export function prefetchTtsBatch(
  items: Array<{ text: string; lang: "vi" | "en"; rate?: number }>
): void {
  if (typeof window === "undefined" || items.length === 0) return;

  for (const item of items) {
    const id = computeStaticAudioId(item.lang, item.text);
    if (!STATIC_AUDIO_IDS.has(id)) continue;
    const url = resolveStaticAudioUrl(id);
    if (preloadedStaticUrls.has(url)) continue;
    preloadedStaticUrls.add(url);
    try {
      const a = new Audio();
      a.preload = "auto";
      a.src = url;
    } catch {
      // ignore preload issues
    }
  }
}

function clearActivePause(): void {
  if (activePauseTimer) {
    clearTimeout(activePauseTimer);
    activePauseTimer = null;
  }
  if (activePauseResolve) {
    const resolve = activePauseResolve;
    activePauseResolve = null;
    resolve();
  }
}

function waitPause(ms: number, seqId: number): Promise<void> {
  if (ms <= 0 || activeSequenceId !== seqId) return Promise.resolve();
  clearActivePause();
  return new Promise((resolve) => {
    activePauseResolve = resolve;
    activePauseTimer = setTimeout(() => {
      activePauseTimer = null;
      activePauseResolve = null;
      resolve();
    }, ms);
  });
}

function stopActiveMedia(): void {
  clearActivePause();
  if (activeAudio) {
    try {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (hasBrowserSpeechSynthesis()) {
    window.speechSynthesis.cancel();
  }
}

export function stopSpeaking(): void {
  activeSequenceId += 1;
  stopActiveMedia();
}

/**
 * Tier 1 (Primary): Instant pre-generated static MP3 from Vercel CDN / Cloudflare R2.
 * Zero AI latency, zero quota limits, identical crystal-clear female voice on EVERY device!
 */
function playStaticMp3(
  text: string,
  lang: "vi" | "en",
  rate: number,
  seqId: number,
  callbacks: { onStart?: () => void } = {}
): Promise<"played" | "blocked" | "missing" | "failed"> {
  if (typeof window === "undefined") return Promise.resolve("missing");

  const id = computeStaticAudioId(lang, text);
  if (!STATIC_AUDIO_IDS.has(id)) {
    return Promise.resolve("missing");
  }

  const url = resolveStaticAudioUrl(id);

  return new Promise((resolve) => {
    const audio = new Audio(url);
    // Preserve natural vocal timbre when slightly adjusting speed
    const audioWithPitch = audio as HTMLAudioElement & {
      preservesPitch?: boolean;
      mozPreservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    audioWithPitch.preservesPitch = true;
    audioWithPitch.mozPreservesPitch = true;
    audioWithPitch.webkitPreservesPitch = true;

    // Comfortable, unhurried speed for young learners:
    // - English Slow (🐢): 0.88x | Normal (🐇): 1.0x
    // - Vietnamese: 0.96x gentle storytelling cadence
    if (lang === "en") {
      audio.playbackRate = rate >= 0.88 ? 1.0 : 0.88;
    } else {
      audio.playbackRate = 0.96;
    }
    activeAudio = audio;

    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      resolve("played");
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      resolve("failed");
    };

    const p = audio.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        if (activeSequenceId === seqId) callbacks.onStart?.();
      }).catch((err: unknown) => {
        if (activeAudio === audio) activeAudio = null;
        const name =
          err && typeof err === "object" && "name" in err
            ? String((err as { name: string }).name)
            : "";
        resolve(name === "NotAllowedError" ? "blocked" : "failed");
      });
    } else {
      callbacks.onStart?.();
    }
  });
}

/**
 * Tier 2 (Fallback for unbaked new AI/CMS lessons): Instant 0ms native browser female voice.
 */
function playBrowserUtterance(
  text: string,
  lang: "vi" | "en",
  rate: number,
  pitch: number,
  seqId: number,
  callbacks: { onStart?: () => void } = {}
): Promise<"played" | "blocked" | "no_female_voice" | "failed"> {
  if (!hasBrowserSpeechSynthesis()) return Promise.resolve("failed");

  const voices = refreshVoiceCache();
  let chosenVoice: SpeechSynthesisVoice | null = null;
  if (lang === "vi") {
    chosenVoice = selectPreferredVietnameseVoice(voices);
    if (!chosenVoice) return Promise.resolve("no_female_voice");
  } else {
    chosenVoice = selectPreferredEnglishVoice(voices);
    if (!chosenVoice && voices.length > 0) {
      return Promise.resolve("no_female_voice");
    }
  }

  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = chosenVoice?.lang ?? (lang === "vi" ? "vi-VN" : "en-US");
    utterance.rate = rate;
    utterance.pitch = pitch;
    if (chosenVoice) utterance.voice = chosenVoice;

    let started = false;
    const startGuard = setTimeout(() => {
      if (activeSequenceId === seqId && !started) {
        resolve("blocked");
      }
    }, 950);

    utterance.onstart = () => {
      started = true;
      clearTimeout(startGuard);
      if (activeSequenceId === seqId) callbacks.onStart?.();
    };
    utterance.onend = () => {
      clearTimeout(startGuard);
      resolve("played");
    };
    utterance.onerror = (ev) => {
      clearTimeout(startGuard);
      if ((ev as SpeechSynthesisErrorEvent)?.error === "not-allowed") {
        resolve("blocked");
      } else {
        resolve("failed");
      }
    };

    synth.speak(utterance);
  });
}

/**
 * Tier 3 (Last-resort fallback for unbaked phrases on browsers with no female voice):
 * Fail-fast on-demand /api/tts with 429 cooldown.
 */
async function playServerTtsFallback(
  text: string,
  lang: "vi" | "en",
  speed: "slow" | "normal",
  seqId: number,
  callbacks: { onStart?: () => void } = {}
): Promise<"played" | "blocked" | "failed"> {
  if (typeof window === "undefined") return "failed";

  const effectiveSpeed: "slow" | "normal" = lang === "vi" ? "normal" : speed;
  const cacheKey = `${lang}:${effectiveSpeed}:${text}`;
  let blobUrl = clientServerTtsCache.get(cacheKey);

  if (!blobUrl) {
    if (Date.now() < serverTtsCooldownUntil) return "failed";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    try {
      const res = await fetch(
        `/api/tts?lang=${lang}&speed=${effectiveSpeed}&text=${encodeURIComponent(text)}`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);
      if (res.status === 429) {
        serverTtsCooldownUntil = Date.now() + 10 * 60_000;
        return "failed";
      }
      if (!res.ok || activeSequenceId !== seqId) return "failed";
      const blob = await res.blob();
      if (blob.size < 200 || activeSequenceId !== seqId) return "failed";
      blobUrl = URL.createObjectURL(blob);
      clientServerTtsCache.set(cacheKey, blobUrl);
    } catch {
      clearTimeout(timeout);
      return "failed";
    }
  }

  if (activeSequenceId !== seqId) return "failed";

  return new Promise((resolve) => {
    const audio = new Audio(blobUrl);
    activeAudio = audio;
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      resolve("played");
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      resolve("failed");
    };

    const p = audio.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        if (activeSequenceId === seqId) callbacks.onStart?.();
      }).catch((err: unknown) => {
        if (activeAudio === audio) activeAudio = null;
        const name =
          err && typeof err === "object" && "name" in err
            ? String((err as { name: string }).name)
            : "";
        resolve(name === "NotAllowedError" ? "blocked" : "failed");
      });
    } else {
      callbacks.onStart?.();
    }
  });
}

/**
 * Splits a multi-sentence string into natural clauses so unbaked browser/server TTS
 * always breathes clearly between sentences instead of rushing non-stop.
 */
function splitIntoNaturalSegments(
  text: string
): Array<{ text: string; pauseAfterMs: number }> {
  const parts = text
    .split(/(?<=[.!?…;:])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length <= 1) {
    return [{ text, pauseAfterMs: 0 }];
  }

  return parts.map((part, idx) => {
    const isLast = idx === parts.length - 1;
    const endsMajor = /[.!?…]$/.test(part);
    return {
      text: part,
      pauseAfterMs: isLast ? 0 : endsMajor ? 520 : 300,
    };
  });
}

async function speakRawChunk(
  text: string,
  lang: "vi" | "en",
  rate: number,
  pitch: number,
  seqId: number,
  callbacks: { onStart?: () => void } = {}
): Promise<"played" | "blocked" | "failed"> {
  // Tier 1: Pre-baked static studio female MP3 (instant, unlimited, 0 AI calls!)
  const staticRes = await playStaticMp3(text, lang, rate, seqId, callbacks);
  if (activeSequenceId !== seqId) return "failed";
  if (staticRes === "played" || staticRes === "blocked") return staticRes;

  // Tier 2: Instant 0ms native browser female voice (for unbaked custom AI/CMS phrases)
  const localRes = await playBrowserUtterance(
    text,
    lang,
    rate,
    pitch,
    seqId,
    callbacks
  );
  if (activeSequenceId !== seqId) return "failed";
  if (localRes === "played" || localRes === "blocked") return localRes;

  // Tier 3: On-demand Gemini Leda fallback (fail-fast on 429)
  const speed: "slow" | "normal" = rate < 0.86 ? "slow" : "normal";
  return playServerTtsFallback(text, lang, speed, seqId, callbacks);
}

async function speakSingleStep(
  text: string,
  lang: "vi" | "en",
  rate: number,
  pitch: number,
  seqId: number,
  callbacks: { onStart?: () => void } = {}
): Promise<"played" | "blocked" | "failed"> {
  // If exact whole text has a pre-baked static MP3, play it directly at 0ms
  const wholeId = computeStaticAudioId(lang, text);
  if (STATIC_AUDIO_IDS.has(wholeId)) {
    const staticRes = await playStaticMp3(text, lang, rate, seqId, callbacks);
    if (activeSequenceId !== seqId) return "failed";
    if (staticRes === "played" || staticRes === "blocked") return staticRes;
  }

  // Otherwise split multi-sentence text into natural breathing segments
  const segments = splitIntoNaturalSegments(text);
  let startedNotified = false;

  for (let i = 0; i < segments.length; i++) {
    if (activeSequenceId !== seqId) return "failed";
    const seg = segments[i];
    const status = await speakRawChunk(
      seg.text,
      lang,
      rate,
      pitch,
      seqId,
      {
        onStart: () => {
          if (!startedNotified) {
            startedNotified = true;
            callbacks.onStart?.();
          }
        },
      }
    );
    if (activeSequenceId !== seqId) return "failed";
    if (status === "blocked") return "blocked";
    if (status === "failed" && segments.length === 1) return "failed";

    if (seg.pauseAfterMs > 0) {
      await waitPause(seg.pauseAfterMs, seqId);
    }
  }

  return "played";
}

export function speakEnglish(
  text: string,
  options: SpeakOptions = {}
): boolean {
  if (!isSpeechSupported()) {
    options.onError?.();
    return false;
  }

  const trimmed = cleanTextForSpeech(text, "en");
  if (!trimmed) return false;

  const seqId = ++activeSequenceId;
  stopActiveMedia();

  void (async () => {
    const status = await speakSingleStep(
      trimmed,
      "en",
      options.rate ?? 0.82,
      options.pitch ?? 1.0,
      seqId,
      { onStart: options.onStart }
    );
    if (activeSequenceId !== seqId) return;
    if (status === "played") options.onEnd?.();
    else if (status === "blocked") options.onBlocked?.();
    else options.onError?.();
  })();

  return true;
}

export function speakVietnamese(
  text: string,
  options: SpeakOptions = {}
): boolean {
  if (!isSpeechSupported()) {
    options.onError?.();
    return false;
  }

  const trimmed = cleanTextForSpeech(text, "vi");
  if (!trimmed) return false;

  const seqId = ++activeSequenceId;
  stopActiveMedia();

  void (async () => {
    const status = await speakSingleStep(
      trimmed,
      "vi",
      options.rate ?? 0.92,
      options.pitch ?? 1.0,
      seqId,
      { onStart: options.onStart }
    );
    if (activeSequenceId !== seqId) return;
    if (status === "played") options.onEnd?.();
    else if (status === "blocked") options.onBlocked?.();
    else options.onError?.();
  })();

  return true;
}

function getDefaultStepPauseMs(current: SpeechStep, next: SpeechStep): number {
  if (typeof current.pauseAfterMs === "number") {
    return Math.max(0, current.pauseAfterMs);
  }
  // Natural breathing pauses tailored for young children:
  if (current.lang === "en" && next.lang === "vi") return 600;
  if (current.lang === "vi" && next.lang === "en") return 650;
  if (current.lang === "en" && next.lang === "en") return 750;
  return 550;
}

export function speakSequence(
  steps: SpeechStep[],
  callbacks: {
    onStepStart?: (index: number) => void;
    onComplete?: () => void;
    onError?: () => void;
    onBlocked?: () => void;
  } = {}
): boolean {
  if (!isSpeechSupported() || steps.length === 0) {
    callbacks.onError?.();
    return false;
  }

  const seqId = ++activeSequenceId;
  stopActiveMedia();

  void (async () => {
    for (let idx = 0; idx < steps.length; idx++) {
      if (activeSequenceId !== seqId) return;
      const step = steps[idx];
      const trimmed = cleanTextForSpeech(step.text, step.lang);
      if (!trimmed) continue;

      const status = await speakSingleStep(
        trimmed,
        step.lang,
        step.rate ?? (step.lang === "vi" ? 0.92 : 0.82),
        step.pitch ?? 1.0,
        seqId,
        { onStart: () => callbacks.onStepStart?.(idx) }
      );

      if (activeSequenceId !== seqId) return;
      if (status === "blocked") {
        callbacks.onBlocked?.();
        return;
      }

      if (idx + 1 < steps.length) {
        const pauseMs = getDefaultStepPauseMs(step, steps[idx + 1]);
        await waitPause(pauseMs, seqId);
      }
    }

    if (activeSequenceId === seqId) {
      callbacks.onComplete?.();
    }
  })();

  return true;
}

export function speakBilingual(
  englishText: string,
  vietnameseText: string,
  options: {
    enRate?: number;
    viRate?: number;
    pauseBetweenMs?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  } = {}
): boolean {
  return speakSequence(
    [
      {
        lang: "en",
        text: englishText,
        rate: options.enRate ?? 0.82,
        pauseAfterMs: options.pauseBetweenMs ?? 620,
      },
      { lang: "vi", text: vietnameseText, rate: options.viRate ?? 0.92 },
    ],
    {
      onStepStart: (idx) => {
        if (idx === 0) options.onStart?.();
      },
      onComplete: () => options.onEnd?.(),
      onError: () => options.onError?.(),
    }
  );
}
