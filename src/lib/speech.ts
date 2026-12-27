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
export function ensureVoicesLoaded(timeoutMs = 500): Promise<SpeechSynthesisVoice[]> {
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
 * Strongly prioritizes cheerful child / warm female voices for English
 * (e.g., Microsoft Ana [child], Jenny, Aria, Emma, Ava, Samantha, Google US English, Zira)
 * and actively avoids deeper male voices.
 */
function selectPreferredEnglishVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  if (!enVoices.length) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = v.name;
    let score = 0;
    const lang = v.lang.toLowerCase();

    if (lang === "en-us") score += 25;
    else if (lang === "en-gb") score += 18;
    else if (lang === "en-au") score += 12;

    // Top priority: Microsoft Ana (actual friendly child voice) & warm natural female voices
    if (/\bAna\b/i.test(name)) score += 120;
    if (/Aria|Jenny|Emma|Ava|Sonia|Maisie|Libby|Michelle/i.test(name)) score += 100;
    if (/Samantha|Nicky|Victoria|Karen|Tessa|Moira|Fiona|Kathy|Zira|Hazel|Susan/i.test(name)) {
      score += 85;
    }
    if (/Google US English|Google UK English Female/i.test(name)) score += 90;
    if (/Female|Woman|Girl|Child|Kid/i.test(name)) score += 75;
    if (/Natural|Online|Neural|Premium|Enhanced/i.test(name)) score += 20;

    // Penalize male voices so kids always hear a gentle female / child voice
    if (
      /\b(David|Mark|Guy|Daniel|Alex|Fred|George|Ryan|Christopher|Eric|Steffan|Andrew|Brian|Roger|Thomas|Arthur|Oliver|Liam|Male)\b/i.test(
        name
      )
    ) {
      score -= 100;
    }

    return score;
  };

  return [...enVoices].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
}

/**
 * Strongly prioritizes sweet female Vietnamese voices
 * (e.g., Microsoft HoaiMy, Apple Linh, Google tiếng Việt)
 * and actively avoids male Vietnamese voices (e.g., NamMinh).
 */
function selectPreferredVietnameseVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("vi"));
  if (!viVoices.length) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = v.name;
    let score = 0;
    if (v.lang.toLowerCase() === "vi-vn") score += 25;

    // Warm female Vietnamese voices
    if (/HoaiMy|Hoài My|Linh|Chi|Mai|Lan|Ngọc|Ngoc|Nữ|Female/i.test(name)) {
      score += 110;
    }
    if (/Google/i.test(name)) score += 85;
    if (/Natural|Online|Neural|Premium|Enhanced/i.test(name)) score += 25;
    if (/\bAn\b/i.test(name)) score += 45;

    // Penalize male Vietnamese voices
    if (/NamMinh|Nam Minh|\bNam\b|Male|Minh/i.test(name)) {
      score -= 110;
    }

    return score;
  };

  return [...viVoices].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
}

export function stopSpeaking(): void {
  activeSequenceId += 1;
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakEnglish(
  text: string,
  options: SpeakOptions = {}
): boolean {
  if (!isSpeechSupported()) {
    options.onError?.();
    return false;
  }

  const trimmed = text.trim();
  if (!trimmed) return false;

  activeSequenceId += 1;
  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(trimmed);
  utterance.lang = options.lang ?? "en-US";
  utterance.rate = options.rate ?? 0.82;
  // Slightly brighter, cheerful female / kid-friendly pitch
  utterance.pitch = options.pitch ?? 1.12;

  const voices = refreshVoiceCache();
  const preferredVoice = selectPreferredEnglishVoice(voices);
  if (preferredVoice) {
    utterance.voice = preferredVoice;
    // Microsoft Ana is already a child voice; keep pitch closer to natural
    if (/\bAna\b/i.test(preferredVoice.name) && options.pitch === undefined) {
      utterance.pitch = 1.05;
    }
  }

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onError?.();

  synth.speak(utterance);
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

  const trimmed = text.trim();
  if (!trimmed) return false;

  activeSequenceId += 1;
  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(trimmed);
  utterance.lang = options.lang ?? "vi-VN";
  utterance.rate = options.rate ?? 0.94;
  // Warm, gentle female / kid-friendly pitch
  utterance.pitch = options.pitch ?? 1.14;

  const voices = refreshVoiceCache();
  const preferredVoice = selectPreferredVietnameseVoice(voices);
  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onError?.();

  synth.speak(utterance);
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
  synth.cancel();

  let anyStarted = false;
  let blockTimer: ReturnType<typeof setTimeout> | null = null;

  if (callbacks.onBlocked) {
    blockTimer = setTimeout(() => {
      if (activeSequenceId === seqId && !anyStarted) {
        callbacks.onBlocked?.();
      }
    }, 950);
  }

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
    const trimmed = step.text.trim();
    if (!trimmed) {
      runStep(idx + 1);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(trimmed);
    const voices = refreshVoiceCache();
    if (step.lang === "vi") {
      utterance.lang = "vi-VN";
      utterance.rate = step.rate ?? 0.94;
      utterance.pitch = step.pitch ?? 1.14;
      const viVoice = selectPreferredVietnameseVoice(voices);
      if (viVoice) utterance.voice = viVoice;
    } else {
      utterance.lang = "en-US";
      utterance.rate = step.rate ?? 0.8;
      utterance.pitch = step.pitch ?? 1.12;
      const enVoice = selectPreferredEnglishVoice(voices);
      if (enVoice) {
        utterance.voice = enVoice;
        if (/\bAna\b/i.test(enVoice.name) && step.pitch === undefined) {
          utterance.pitch = 1.05;
        }
      }
    }

    utterance.onstart = () => {
      anyStarted = true;
      clearBlockTimer();
      if (activeSequenceId === seqId) callbacks.onStepStart?.(idx);
    };
    utterance.onend = () => {
      if (activeSequenceId !== seqId) return;
      setTimeout(() => runStep(idx + 1), 260);
    };
    utterance.onerror = (ev) => {
      clearBlockTimer();
      if (activeSequenceId !== seqId) return;
      // Some browsers fire "not-allowed" when autoplay is blocked without a gesture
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

  runStep(0);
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
      { lang: "en", text: englishText, rate: options.enRate ?? 0.8 },
      { lang: "vi", text: vietnameseText, rate: options.viRate ?? 0.94 },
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
