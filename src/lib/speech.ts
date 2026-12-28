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

// Client-side Blob cache + circuit breaker if Gemini Free Tier (10 req/day) hits 429
const clientAudioUrlCache = new Map<string, string>();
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
  timeoutMs = 350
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
  if (!hasBrowserSpeechSynthesis()) {
    return {
      checked: false,
      hasFemaleVoice: false,
      selectedVoiceName: null,
      onlyMaleAvailable: false,
    };
  }
  const voices = refreshVoiceCache();
  const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("vi"));
  const selected = selectPreferredVietnameseVoice(voices);
  return {
    checked: voices.length > 0,
    hasFemaleVoice: Boolean(selected),
    selectedVoiceName: selected?.name ?? null,
    onlyMaleAvailable: viVoices.length > 0 && !selected,
  };
}

/**
 * No-op kept for backward compatibility (we intentionally do NOT fire background
 * /api/tts prefetch storms so we never burn Gemini Free Tier's 10 req/day quota).
 */
export function prefetchTtsBatch(
  _items: Array<{ text: string; lang: "vi" | "en"; rate?: number }>
): void {
  // Intentionally instant via browser female voices; server TTS is only on-demand fallback.
}

function stopActiveMedia(): void {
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
 * Instant 0ms playback via native browser female/child voices (zero network latency,
 * unlimited daily quota, exact native pitch=1.0 so Vietnamese tones never distort).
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
    // Strict rule: NEVER use a male Vietnamese voice (e.g. Microsoft An / NamMinh)
    if (!chosenVoice) {
      return Promise.resolve("no_female_voice");
    }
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
    utterance.pitch = pitch; // strictly 1.0 -> zero distortion!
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
 * On-demand fallback to Gemini 3.8 Flash-Lite TTS (/api/tts) ONLY when the current
 * browser has no native female voice (e.g. Windows Chrome) and quota is available.
 * Fails fast on 429 (sets 10-min cooldown) so clicks NEVER hang!
 */
async function playServerTtsFallback(
  text: string,
  lang: "vi" | "en",
  speed: "slow" | "normal",
  seqId: number,
  callbacks: { onStart?: () => void } = {}
): Promise<"played" | "blocked" | "rate_limited" | "failed"> {
  if (typeof window === "undefined") return "failed";

  const effectiveSpeed: "slow" | "normal" = lang === "vi" ? "normal" : speed;
  const cacheKey = `${lang}:${effectiveSpeed}:${text}`;
  let blobUrl = clientAudioUrlCache.get(cacheKey);

  if (!blobUrl) {
    if (Date.now() < serverTtsCooldownUntil) {
      return "rate_limited";
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_500);
    try {
      const res = await fetch(
        `/api/tts?lang=${lang}&speed=${effectiveSpeed}&text=${encodeURIComponent(text)}`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);
      if (res.status === 429) {
        serverTtsCooldownUntil = Date.now() + 10 * 60_000;
        return "rate_limited";
      }
      if (!res.ok || activeSequenceId !== seqId) return "failed";
      const blob = await res.blob();
      if (blob.size < 200 || activeSequenceId !== seqId) return "failed";
      blobUrl = URL.createObjectURL(blob);
      clientAudioUrlCache.set(cacheKey, blobUrl);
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

async function speakSingleStep(
  text: string,
  lang: "vi" | "en",
  rate: number,
  pitch: number,
  seqId: number,
  callbacks: { onStart?: () => void } = {}
): Promise<"played" | "blocked" | "failed"> {
  // 1. INSTANT 0ms native female/child voice (Edge HoaiMy/Ana, Safari Linh/Samantha, Android Google female)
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

  // 2. Fallback to Gemini Leda TTS ONLY if browser lacked a female voice (e.g. Windows Chrome)
  const speed: "slow" | "normal" = rate < 0.86 ? "slow" : "normal";
  const serverRes = await playServerTtsFallback(
    text,
    lang,
    speed,
    seqId,
    callbacks
  );
  if (serverRes === "played" || serverRes === "blocked") return serverRes;
  return "failed";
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
      options.rate ?? 0.84,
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
      options.rate ?? 0.98,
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
        step.rate ?? (step.lang === "vi" ? 0.98 : 0.84),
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
        await new Promise((r) => setTimeout(r, 140));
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
