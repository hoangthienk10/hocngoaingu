export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  lang?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export interface SpeechStep {
  lang: "en" | "vi";
  text: string;
  rate?: number;
}

let activeSequenceId = 0;

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function selectPreferredEnglishVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const priorities = [
    (v: SpeechSynthesisVoice) =>
      v.lang === "en-US" && /Google|Natural|Aria|Jenny|Samantha/i.test(v.name),
    (v: SpeechSynthesisVoice) => v.lang === "en-US",
    (v: SpeechSynthesisVoice) => v.lang === "en-GB",
    (v: SpeechSynthesisVoice) => v.lang.toLowerCase().startsWith("en"),
  ];

  for (const matcher of priorities) {
    const match = voices.find(matcher);
    if (match) return match;
  }

  return null;
}

function selectPreferredVietnameseVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const priorities = [
    (v: SpeechSynthesisVoice) =>
      v.lang.toLowerCase() === "vi-vn" &&
      /Google|HoaiMy|Linh|Natural|An/i.test(v.name),
    (v: SpeechSynthesisVoice) => v.lang.toLowerCase() === "vi-vn",
    (v: SpeechSynthesisVoice) => v.lang.toLowerCase().startsWith("vi"),
  ];

  for (const matcher of priorities) {
    const match = voices.find(matcher);
    if (match) return match;
  }

  return null;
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
  utterance.rate = options.rate ?? 0.85;
  utterance.pitch = options.pitch ?? 1.02;

  const voices = synth.getVoices();
  const preferredVoice = selectPreferredEnglishVoice(voices);
  if (preferredVoice) {
    utterance.voice = preferredVoice;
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
  utterance.pitch = options.pitch ?? 1.04;

  const voices = synth.getVoices();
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
  } = {}
): boolean {
  if (!isSpeechSupported() || steps.length === 0) {
    callbacks.onError?.();
    return false;
  }

  const seqId = ++activeSequenceId;
  const synth = window.speechSynthesis;
  synth.cancel();

  const runStep = (idx: number) => {
    if (activeSequenceId !== seqId) return;
    if (idx >= steps.length) {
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
    const voices = synth.getVoices();
    if (step.lang === "vi") {
      utterance.lang = "vi-VN";
      utterance.rate = step.rate ?? 0.94;
      utterance.pitch = 1.04;
      const viVoice = selectPreferredVietnameseVoice(voices);
      if (viVoice) utterance.voice = viVoice;
    } else {
      utterance.lang = "en-US";
      utterance.rate = step.rate ?? 0.82;
      utterance.pitch = 1.02;
      const enVoice = selectPreferredEnglishVoice(voices);
      if (enVoice) utterance.voice = enVoice;
    }

    utterance.onstart = () => {
      if (activeSequenceId === seqId) callbacks.onStepStart?.(idx);
    };
    utterance.onend = () => {
      if (activeSequenceId !== seqId) return;
      setTimeout(() => runStep(idx + 1), 280);
    };
    utterance.onerror = () => {
      if (activeSequenceId === seqId) callbacks.onError?.();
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
