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

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function refreshVoiceCache(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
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
  timeoutMs = 600
): Promise<SpeechSynthesisVoice[]> {
  if (!isSpeechSupported()) return Promise.resolve([]);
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
 * Cleans emojis, arrows, and formatting symbols that cause Vietnamese/English TTS
 * engines to stutter, spell symbols aloud, or distort tone.
 */
export function cleanTextForSpeech(text: string, lang: "vi" | "en"): string {
  let cleaned = text
    // Remove emojis, pictographs, variation selectors, and ZWJ
    .replace(/\p{Extended_Pictographic}/gu, " ")
    .replace(/[\uFE0F\u200D]/g, "")
    .replace(/[•★✦☆→←↑↓]/g, " ");

  if (lang === "vi") {
    // Convert numeric age/grade ranges like "3–5" or "6 - 7" so TTS reads naturally
    cleaned = cleaned.replace(/(\d+)\s*[–—-]\s*(\d+)/g, "$1 đến $2");
    cleaned = cleaned.replace(/\s*[—–]\s*/g, ", ");
  } else {
    cleaned = cleaned.replace(/\s*[—–]\s*/g, ", ");
  }

  return cleaned.replace(/\s+/g, " ").trim();
}

/**
 * Explicit denylist of MALE Vietnamese voices across Windows, Edge, Android, Samsung & iOS.
 * - Windows SAPI5 "Microsoft An" is MALE.
 * - Edge Neural "Microsoft NamMinh" is MALE.
 * - Android Google TTS "vi-vn-x-vid-*" and "vi-vn-x-vif-*" are MALE.
 */
export function isMaleVietnameseVoice(v: SpeechSynthesisVoice): boolean {
  const id = `${v.name} ${v.voiceURI}`;
  return (
    /NamMinh|Nam Minh|Microsoft An|\bAn\b|vi-vn-x-vid|vi-vn-x-vif|vnm-m|m00|\bMale\b|Giọng nam|\bNam\b|\bMinh\b|\bTrung\b|\bHùng\b|\bHung\b|\bTuấn\b|\bTuan\b|\bQuân\b|\bQuan\b|\bLong\b|\bĐức\b|\bDuc\b/i.test(
      id
    )
  );
}

/**
 * Explicit denylist of MALE English voices.
 */
export function isMaleEnglishVoice(v: SpeechSynthesisVoice): boolean {
  const id = `${v.name} ${v.voiceURI}`;
  return (
    /en-us-x-iom|en-us-x-iol|en-us-x-tpd|en-gb-x-gbb|en-gb-x-gbd|en-gb-x-rjs|Google UK English Male|\b(David|Mark|Guy|Daniel|Alex|Fred|George|Ryan|Christopher|Eric|Steffan|Andrew|Brian|Roger|Thomas|Arthur|Oliver|Liam|Aaron|Martin|James|William|Richard|Male)\b/i.test(
      id
    )
  );
}

/**
 * Selects ONLY female or child English voices (e.g., Microsoft Ana [child],
 * Jenny, Aria, Emma, Ava, Samantha, Google US English, Android female voices).
 */
export function selectPreferredEnglishVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  if (!enVoices.length) return null;

  // Strictly prefer non-male voices
  const femaleCandidates = enVoices.filter((v) => !isMaleEnglishVoice(v));
  const pool = femaleCandidates.length > 0 ? femaleCandidates : enVoices;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const id = `${v.name} ${v.voiceURI}`;
    let score = 0;
    const lang = v.lang.toLowerCase();

    if (lang === "en-us") score += 25;
    else if (lang === "en-gb") score += 18;
    else if (lang === "en-au") score += 12;

    // Top priority: Microsoft Ana / Maisie (natural child voices) & warm neural female voices
    if (/\b(Ana|Maisie)\b/i.test(id)) score += 130;
    if (/Aria|Jenny|Emma|Ava|Sonia|Libby|Michelle/i.test(id)) score += 110;
    if (/en-us-x-sfg|en-us-x-tpf|en-us-x-iob|en-us-x-tpc|en-gb-x-gba|en-gb-x-gbc/i.test(id)) {
      score += 100;
    }
    if (/Samantha|Nicky|Victoria|Karen|Tessa|Moira|Fiona|Kathy|Zira|Hazel|Susan/i.test(id)) {
      score += 90;
    }
    if (/Google US English|Google UK English Female/i.test(id)) score += 95;
    if (/Female|Woman|Girl|Child|Kid/i.test(id)) score += 80;
    if (/Natural|Online|Neural|Premium|Enhanced/i.test(id)) score += 20;

    return score;
  };

  return [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
}

/**
 * STRICTLY selects ONLY female or child Vietnamese voices — NEVER selects a male voice.
 * Returns null if the browser only exposes male Vietnamese voices (e.g. Microsoft An / NamMinh).
 */
export function selectPreferredVietnameseVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("vi"));
  if (!viVoices.length) return null;

  // Hard filter: NEVER allow male Vietnamese voices
  const femaleCandidates = viVoices.filter((v) => !isMaleVietnameseVoice(v));
  if (femaleCandidates.length === 0) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const id = `${v.name} ${v.voiceURI}`;
    let score = 0;
    if (v.lang.toLowerCase() === "vi-vn") score += 25;

    // Tier 1: Explicit natural female / child Vietnamese voices
    if (/HoaiMy|Hoài My/i.test(id)) score += 140;
    if (/Linh/i.test(id)) score += 130;
    // Android Google TTS explicit female voices (gft, vic, vie)
    if (/vi-vn-x-gft/i.test(id)) score += 125;
    if (/vi-vn-x-vic|vi-vn-x-vie/i.test(id)) score += 120;
    if (/vnm-f|f00|Female|Nữ|Girl|Child|Kid|Mai|Lan|Ngọc|Ngoc|Trang|Chi|Thảo|Thao|Hương|Huong|Phương|Phuong|Vy|Nhi/i.test(id)) {
      score += 110;
    }

    // Tier 2: Generic Google Vietnamese (female by default on Android/ChromeOS)
    if (/Google/i.test(id)) score += 80;

    // Prefer high-quality neural / enhanced / local crisp voices
    if (/Natural|Online|Neural|Premium|Enhanced/i.test(id)) score += 25;
    if (/network/i.test(id)) score += 15;

    return score;
  };

  return (
    [...femaleCandidates].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ??
    null
  );
}

/**
 * Inspects available Vietnamese female voices on the current browser.
 */
export function getVietnameseVoiceStatus(): VietnameseVoiceStatus {
  if (!isSpeechSupported()) {
    return {
      checked: false,
      hasFemaleVoice: false,
      selectedVoiceName: null,
      onlyMaleAvailable: false,
    };
  }
  const voices = refreshVoiceCache();
  if (voices.length === 0) {
    return {
      checked: false,
      hasFemaleVoice: false,
      selectedVoiceName: null,
      onlyMaleAvailable: false,
    };
  }
  const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("vi"));
  const selected = selectPreferredVietnameseVoice(voices);
  return {
    checked: true,
    hasFemaleVoice: Boolean(selected),
    selectedVoiceName: selected?.name ?? null,
    onlyMaleAvailable: viVoices.length > 0 && !selected,
  };
}

export function stopSpeaking(): void {
  activeSequenceId += 1;
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

/**
 * Safely schedules synth.speak after cancel() with a short gap when audio was
 * actively playing, avoiding Chromium/Android audio buffer distortion glitches.
 */
function safeSpeak(
  utterance: SpeechSynthesisUtterance,
  seqId: number,
  wasBusy: boolean
): void {
  const synth = window.speechSynthesis;
  const invoke = () => {
    if (activeSequenceId !== seqId) return;
    synth.speak(utterance);
  };
  if (wasBusy) {
    setTimeout(invoke, 55);
  } else {
    invoke();
  }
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
  const synth = window.speechSynthesis;
  const wasBusy = synth.speaking || synth.pending;
  if (wasBusy) synth.cancel();

  const utterance = new SpeechSynthesisUtterance(trimmed);
  utterance.lang = options.lang ?? "en-US";
  utterance.rate = options.rate ?? 0.84;
  // Keep pitch strictly at 1.0 (native voice pitch — zero DSP distortion!)
  utterance.pitch = options.pitch ?? 1.0;

  const voices = refreshVoiceCache();
  const preferredVoice = selectPreferredEnglishVoice(voices);
  if (preferredVoice) {
    utterance.voice = preferredVoice;
    utterance.lang = preferredVoice.lang;
  }

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onError?.();

  safeSpeak(utterance, seqId, wasBusy);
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

  const voices = refreshVoiceCache();
  const preferredVoice = selectPreferredVietnameseVoice(voices);

  // STRICT RULE: If voices have loaded and ONLY male Vietnamese voices exist,
  // refuse to play a male voice.
  if (voices.length > 0 && !preferredVoice) {
    options.onEnd?.();
    return false;
  }

  const seqId = ++activeSequenceId;
  const synth = window.speechSynthesis;
  const wasBusy = synth.speaking || synth.pending;
  if (wasBusy) synth.cancel();

  const utterance = new SpeechSynthesisUtterance(trimmed);
  utterance.lang = preferredVoice?.lang ?? options.lang ?? "vi-VN";
  // Natural Vietnamese cadence & exact native pitch (1.0) so tones are NEVER distorted
  utterance.rate = options.rate ?? 0.98;
  utterance.pitch = options.pitch ?? 1.0;

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onError?.();

  safeSpeak(utterance, seqId, wasBusy);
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
  const synth = window.speechSynthesis;
  const wasBusy = synth.speaking || synth.pending;
  if (wasBusy) synth.cancel();

  let anyStarted = false;
  let spokeAtLeastOneStep = false;
  let blockTimer: ReturnType<typeof setTimeout> | null = null;

  const armBlockTimer = () => {
    if (!callbacks.onBlocked || blockTimer) return;
    blockTimer = setTimeout(() => {
      if (activeSequenceId === seqId && spokeAtLeastOneStep && !anyStarted) {
        callbacks.onBlocked?.();
      }
    }, 950);
  };

  const clearBlockTimer = () => {
    if (blockTimer) {
      clearTimeout(blockTimer);
      blockTimer = null;
    }
  };

  const runStep = (idx: number) => {
    if (activeSequenceId !== seqId) {
      clearBlockTimer();
      return;
    }
    if (idx >= steps.length) {
      clearBlockTimer();
      callbacks.onComplete?.();
      return;
    }

    const step = steps[idx];
    const trimmed = cleanTextForSpeech(step.text, step.lang);
    if (!trimmed) {
      runStep(idx + 1);
      return;
    }

    const voices = refreshVoiceCache();
    const utterance = new SpeechSynthesisUtterance(trimmed);

    if (step.lang === "vi") {
      const viVoice = selectPreferredVietnameseVoice(voices);
      // STRICT RULE: Skip Vietnamese step if only male Vietnamese voices exist on this browser
      if (voices.length > 0 && !viVoice) {
        runStep(idx + 1);
        return;
      }
      utterance.lang = viVoice?.lang ?? "vi-VN";
      utterance.rate = step.rate ?? 0.98;
      // Native pitch = 1.0 prevents tonal warping / distortion in Vietnamese!
      utterance.pitch = step.pitch ?? 1.0;
      if (viVoice) utterance.voice = viVoice;
    } else {
      const enVoice = selectPreferredEnglishVoice(voices);
      utterance.lang = enVoice?.lang ?? "en-US";
      utterance.rate = step.rate ?? 0.84;
      utterance.pitch = step.pitch ?? 1.0;
      if (enVoice) utterance.voice = enVoice;
    }

    spokeAtLeastOneStep = true;
    armBlockTimer();

    utterance.onstart = () => {
      anyStarted = true;
      clearBlockTimer();
      if (activeSequenceId === seqId) callbacks.onStepStart?.(idx);
    };
    utterance.onend = () => {
      if (activeSequenceId !== seqId) return;
      setTimeout(() => runStep(idx + 1), 240);
    };
    utterance.onerror = (ev) => {
      clearBlockTimer();
      if (activeSequenceId !== seqId) return;
      if (
        (ev as SpeechSynthesisErrorEvent)?.error === "not-allowed" &&
        callbacks.onBlocked
      ) {
        callbacks.onBlocked();
        return;
      }
      callbacks.onError?.();
    };

    synth.speak(utterance);
  };

  if (wasBusy) {
    setTimeout(() => runStep(0), 55);
  } else {
    runStep(0);
  }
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
