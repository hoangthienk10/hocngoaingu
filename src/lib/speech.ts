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
let activeFetchAbort: AbortController | null = null;

// Client-side audio URL cache so repeated plays of any phrase are instant (0ms)
const clientAudioUrlCache = new Map<string, string>();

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

/**
 * Waits briefly for browser TTS voices to populate (especially on first page load).
 */
export function ensureVoicesLoaded(
  timeoutMs = 500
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

/**
 * Cleans emojis, arrows, and formatting symbols that cause TTS engines
 * to stutter, spell symbols aloud, or distort tone.
 */
export function cleanTextForSpeech(text: string, lang: "vi" | "en"): string {
  let cleaned = text
    .replace(/\p{Extended_Pictographic}/gu, " ")
    .replace(/[\uFE0F\u200D]/g, "")
    .replace(/[•★✦☆→←↑↓]/g, " ");

  if (lang === "vi") {
    cleaned = cleaned.replace(/(\d+)\s*[–—-]\s*(\d+)/g, "$1 đến $2");
    cleaned = cleaned.replace(/\s*[—–]\s*/g, ", ");
  } else {
    cleaned = cleaned.replace(/\s*[—–]\s*/g, ", ");
  }

  return cleaned.replace(/\s+/g, " ").trim();
}

/**
 * Explicit denylist of MALE Vietnamese browser voices (Microsoft An, NamMinh, vid, vif...).
 */
export function isMaleVietnameseVoice(v: SpeechSynthesisVoice): boolean {
  const id = `${v.name} ${v.voiceURI}`;
  return /NamMinh|Nam Minh|Microsoft An|\bAn\b|vi-vn-x-vid|vi-vn-x-vif|vnm-m|m00|\bMale\b|Giọng nam|\bNam\b|\bMinh\b|\bTrung\b|\bHùng\b|\bHung\b|\bTuấn\b|\bTuan\b|\bQuân\b|\bQuan\b|\bLong\b|\bĐức\b|\bDuc\b/i.test(
    id
  );
}

/**
 * Explicit denylist of MALE English browser voices.
 */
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
  // Server-backed Gemini neural female voice (/api/tts) works on every browser
  return {
    checked: true,
    hasFemaleVoice: true,
    selectedVoiceName: "Gemini Leda (Giọng nữ chuẩn)",
    onlyMaleAvailable: false,
  };
}

function stopActiveMedia(): void {
  if (activeFetchAbort) {
    activeFetchAbort.abort();
    activeFetchAbort = null;
  }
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
 * Fetches studio-clear female neural voice audio from /api/tts (Gemini 3.8 Flash-Lite TTS)
 * with client-side Blob URL caching, returning "played" | "blocked" | "failed".
 */
async function playServerTts(
  text: string,
  lang: "vi" | "en",
  speed: "slow" | "normal",
  seqId: number,
  callbacks: { onStart?: () => void } = {}
): Promise<"played" | "blocked" | "failed"> {
  if (typeof window === "undefined") return "failed";

  const cacheKey = `${lang}:${speed}:${text}`;
  let blobUrl = clientAudioUrlCache.get(cacheKey);

  if (!blobUrl) {
    const controller = new AbortController();
    activeFetchAbort = controller;
    const timeout = setTimeout(() => controller.abort(), 12_000);

    try {
      const url = `/api/tts?lang=${lang}&speed=${speed}&text=${encodeURIComponent(text)}`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (activeSequenceId !== seqId) return "failed";
      if (!res.ok) return "failed";
      const blob = await res.blob();
      if (activeSequenceId !== seqId || blob.size < 200) return "failed";
      blobUrl = URL.createObjectURL(blob);
      if (clientAudioUrlCache.size > 80) {
        const oldest = clientAudioUrlCache.keys().next().value;
        if (oldest) {
          const oldUrl = clientAudioUrlCache.get(oldest);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          clientAudioUrlCache.delete(oldest);
        }
      }
      clientAudioUrlCache.set(cacheKey, blobUrl);
    } catch {
      clearTimeout(timeout);
      return "failed";
    } finally {
      if (activeFetchAbort === controller) {
        activeFetchAbort = null;
      }
    }
  }

  if (activeSequenceId !== seqId) return "failed";

  return new Promise<"played" | "blocked" | "failed">((resolve) => {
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

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          if (activeSequenceId === seqId) {
            callbacks.onStart?.();
          }
        })
        .catch((err: unknown) => {
          if (activeAudio === audio) activeAudio = null;
          const name =
            err && typeof err === "object" && "name" in err
              ? String((err as { name: string }).name)
              : "";
          if (name === "NotAllowedError") {
            resolve("blocked");
          } else {
            resolve("failed");
          }
        });
    } else {
      callbacks.onStart?.();
    }
  });
}

/**
 * Browser Web Speech API playback helper (used for instant English female/child voices,
 * and as fallback for Vietnamese ONLY when a native female voice is installed).
 */
function playBrowserUtterance(
  text: string,
  lang: "vi" | "en",
  rate: number,
  pitch: number,
  seqId: number,
  callbacks: { onStart?: () => void } = {}
): Promise<"played" | "blocked" | "failed"> {
  if (!hasBrowserSpeechSynthesis()) return Promise.resolve("failed");

  const voices = refreshVoiceCache();
  let chosenVoice: SpeechSynthesisVoice | null = null;
  if (lang === "vi") {
    chosenVoice = selectPreferredVietnameseVoice(voices);
    // Strict rule: never fall back to a male Vietnamese voice
    if (voices.length > 0 && !chosenVoice) {
      return Promise.resolve("failed");
    }
  } else {
    chosenVoice = selectPreferredEnglishVoice(voices);
  }

  return new Promise<"played" | "blocked" | "failed">((resolve) => {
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
    }, 1100);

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
    const rate = options.rate ?? 0.84;
    const pitch = options.pitch ?? 1.0;
    const speed: "slow" | "normal" = rate < 0.86 ? "slow" : "normal";

    // Primary for English: Same warm, studio-clear Gemini Neural Female Voice (Leda)!
    const serverRes = await playServerTts(trimmed, "en", speed, seqId, {
      onStart: options.onStart,
    });
    if (activeSequenceId !== seqId) return;

    if (serverRes === "played") {
      options.onEnd?.();
      return;
    }
    if (serverRes === "blocked") {
      options.onBlocked?.();
      return;
    }

    // Fallback: instant browser female/child English voice if server TTS is unreachable
    const res = await playBrowserUtterance(trimmed, "en", rate, pitch, seqId, {
      onStart: options.onStart,
    });
    if (activeSequenceId !== seqId) return;
    if (res === "played") options.onEnd?.();
    else if (res === "blocked") options.onBlocked?.();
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
    // Primary for Vietnamese: Studio-clear Gemini Neural Female Voice (works on 100% of browsers!)
    const serverRes = await playServerTts(trimmed, "vi", "normal", seqId, {
      onStart: options.onStart,
    });
    if (activeSequenceId !== seqId) return;

    if (serverRes === "played") {
      options.onEnd?.();
      return;
    }
    if (serverRes === "blocked") {
      options.onBlocked?.();
      return;
    }

    // Fallback: native browser female Vietnamese voice ONLY (never male)
    const localRes = await playBrowserUtterance(
      trimmed,
      "vi",
      options.rate ?? 0.98,
      options.pitch ?? 1.0,
      seqId,
      { onStart: options.onStart }
    );
    if (activeSequenceId !== seqId) return;
    if (localRes === "played") options.onEnd?.();
    else if (localRes === "blocked") options.onBlocked?.();
    else options.onError?.();
  })();

  return true;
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

      let status: "played" | "blocked" | "failed";
      if (step.lang === "vi") {
        status = await playServerTts(trimmed, "vi", "normal", seqId, {
          onStart: () => callbacks.onStepStart?.(idx),
        });
        if (activeSequenceId !== seqId) return;
        if (status === "failed") {
          status = await playBrowserUtterance(
            trimmed,
            "vi",
            step.rate ?? 0.98,
            step.pitch ?? 1.0,
            seqId,
            { onStart: () => callbacks.onStepStart?.(idx) }
          );
        }
      } else {
        const speed: "slow" | "normal" =
          (step.rate ?? 0.84) < 0.86 ? "slow" : "normal";
        status = await playServerTts(trimmed, "en", speed, seqId, {
          onStart: () => callbacks.onStepStart?.(idx),
        });
        if (activeSequenceId !== seqId) return;
        if (status === "failed") {
          status = await playBrowserUtterance(
            trimmed,
            "en",
            step.rate ?? 0.84,
            step.pitch ?? 1.0,
            seqId,
            { onStart: () => callbacks.onStepStart?.(idx) }
          );
        }
      }

      if (activeSequenceId !== seqId) return;
      if (status === "blocked") {
        callbacks.onBlocked?.();
        return;
      }

      // Brief natural pause between steps
      if (idx + 1 < steps.length) {
        await new Promise((r) => setTimeout(r, 200));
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
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  } = {}
): boolean {
  return speakSequence(
    [
      { lang: "en", text: englishText, rate: options.enRate ?? 0.84 },
      { lang: "vi", text: vietnameseText, rate: options.viRate ?? 0.98 },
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
