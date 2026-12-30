"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Mic,
  MicOff,
  Puzzle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { recordPronunciationScore } from "@/lib/smart-review";
import {
  speakSequence,
  speakVietnamese,
  stopSpeaking,
} from "@/lib/speech";

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
        confidence?: number;
      };
    };
  };
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function normalizeSpoken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function computePronunciationAccuracy(heard: string, target: string): number {
  const a = normalizeSpoken(heard);
  const b = normalizeSpoken(target);
  if (!a || !b) return 0;
  if (a === b || a.includes(b) || b.includes(a)) return 96;

  // Classic Levenshtein edit distance converted to 0-100% similarity score
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  const maxLen = Math.max(m, n);
  return Math.max(15, Math.round((1 - dp[m][n] / maxLen) * 100));
}

/**
 * 100% FREE Kid-Friendly AI Pronunciation Evaluation Button using Web Speech Recognition + phonetic scoring.
 */
export function VoiceRepeatButton({
  word,
  speechRate,
}: {
  word: string;
  speechRate: number;
}) {
  const { account } = useKidsAuth();
  const scope = account ? account.id : "guest";
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<{
    status: "matched" | "retry";
    heard: string;
    score: number;
  } | null>(null);
  const recRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  useEffect(() => {
    setSupported(Boolean(getSpeechRecognitionCtor()));
  }, []);

  // Reset feedback whenever card changes
  useEffect(() => {
    setResult(null);
    setListening(false);
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
  }, [word]);

  if (!supported) return null;

  const handleToggleMic = () => {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    stopSpeaking();
    setResult(null);

    try {
      const rec = new Ctor();
      recRef.current = rec;
      rec.lang = "en-US";
      rec.interimResults = false;
      rec.maxAlternatives = 3;

      rec.onresult = (ev) => {
        const heard = ev.results?.[0]?.[0]?.transcript ?? "";
        const score = computePronunciationAccuracy(heard, word);
        const matched = score >= 75;

        recordPronunciationScore(scope, score);
        setListening(false);
        if (matched) {
          setResult({ status: "matched", heard, score });
          speakVietnamese("Giỏi quá! Bé phát âm thật to và chuẩn luôn!");
        } else {
          setResult({ status: "retry", heard, score });
          speakSequence([
            {
              lang: "vi",
              text: "Bé cố gắng rất tốt! Nghe cô đọc lại một lần rồi thử nói lại nhé!",
              pauseAfterMs: 450,
            },
            { lang: "en", text: word, rate: speechRate },
          ]);
        }
      };

      rec.onerror = () => {
        setListening(false);
      };

      rec.onend = () => {
        setListening(false);
      };

      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleToggleMic}
        className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-3 text-sm font-black transition-all active:translate-y-0.5 cursor-pointer ${
          listening
            ? "bg-rose-500 border-rose-700 text-white ring-4 ring-rose-200 animate-pulse"
            : "bg-violet-500 border-violet-700 text-white hover:bg-violet-600"
        }`}
      >
        {listening ? (
          <>
            <MicOff className="h-4 w-4" />
            <span>🎙️ Đang nghe bé đọc &ldquo;{word}&rdquo;... (Chạm để dừng)</span>
          </>
        ) : (
          <>
            <Mic className="h-4 w-4" />
            <span>🎤 Bé bấm để tập đọc to &ldquo;{word}&rdquo; theo cô!</span>
          </>
        )}
      </button>

      {result && (
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs sm:text-sm font-extrabold ${
            result.status === "matched"
              ? "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200"
              : "border-amber-300 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200"
          }`}
        >
          <div className="flex items-center gap-2">
            {result.status === "matched" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
            )}
            <span>
              {result.status === "matched"
                ? `🎉 Phát âm chuẩn! AI nghe rõ "${result.heard}"`
                : `AI nghe "${result.heard || "hơi nhỏ"}" — Bé mở miệng rõ hơn và đọc lại nhé!`}
            </span>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-black ${
              result.score >= 85
                ? "bg-emerald-500 text-white"
                : result.score >= 65
                ? "bg-amber-500 text-white"
                : "bg-rose-500 text-white"
            }`}
          >
            Độ chuẩn AI: {result.score}%
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * 100% FREE Interactive Letter-Tile Spelling Mini-Game for Primary kids (6–10 years old).
 * Kept collapsible so the main 1-word / 1-picture card stays clean and distraction-free.
 */
export function LetterTileSpelling({
  word,
  meaningVi,
}: {
  word: string;
  meaningVi: string;
}) {
  const letters = useMemo(
    () =>
      word
        .replace(/[^a-zA-Z]/g, "")
        .toUpperCase()
        .split(""),
    [word]
  );

  const [open, setOpen] = useState(false);
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);

  // Deterministic scramble so tiles aren't in order and don't hydrate-mismatch
  const scrambled = useMemo(() => {
    const items = letters.map((ch, idx) => ({ ch, idx }));
    if (items.length <= 1) return items;
    const copy = [...items];
    for (let i = 0; i < copy.length; i++) {
      const swapIdx = (i * 3 + 1) % copy.length;
      [copy[i], copy[swapIdx]] = [copy[swapIdx], copy[i]];
    }
    return copy;
  }, [letters]);

  useEffect(() => {
    setPickedIndices([]);
    setSolved(false);
    setOpen(false);
  }, [word]);

  if (letters.length < 2 || letters.length > 12) return null;

  const currentGuess = pickedIndices
    .map((tileIdx) => scrambled[tileIdx]?.ch ?? "")
    .join("");
  const targetStr = letters.join("");

  const handlePickTile = (tileIdx: number) => {
    if (solved || pickedIndices.includes(tileIdx)) return;
    const next = [...pickedIndices, tileIdx];
    setPickedIndices(next);

    const guess = next.map((i) => scrambled[i]?.ch ?? "").join("");
    if (guess.length === targetStr.length) {
      if (guess === targetStr) {
        setSolved(true);
        speakSequence([
          { lang: "vi", text: "Hoan hô! Bé ghép chuẩn từ", pauseAfterMs: 320 },
          { lang: "en", text: word, rate: 0.82, pauseAfterMs: 550 },
          { lang: "vi", text: meaningVi },
        ]);
      } else {
        speakVietnamese("Gần đúng rồi! Bé bấm Làm lại để ghép lại chữ nhé!");
      }
    }
  };

  const handleReset = () => {
    setPickedIndices([]);
    setSolved(false);
  };

  return (
    <div className="rounded-2xl border-2 border-dashed border-sky-200 dark:border-slate-700 bg-white/80 dark:bg-slate-950/60 p-3.5 space-y-3">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 text-xs sm:text-sm font-black text-sky-700 dark:text-sky-300 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <Puzzle className="h-4 w-4" />
          <span>
            🧩 Thử thách ghép chữ cái ({letters.length} chữ cái — Tiểu học)
          </span>
        </span>
        <span className="text-[11px] font-extrabold text-slate-400">
          {open ? "Thu gọn ▲" : "Mở trò chơi ▼"}
        </span>
      </button>

      {open && (
        <div className="space-y-3 pt-1">
          {/* Answer Slots */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {letters.map((_, slotIdx) => {
              const ch = currentGuess[slotIdx] ?? "";
              return (
                <span
                  key={slotIdx}
                  className={`flex h-10 w-9 sm:h-11 sm:w-10 items-center justify-center rounded-xl border-2 text-base sm:text-lg font-black transition-all ${
                    solved
                      ? "border-emerald-500 bg-emerald-100 text-emerald-800"
                      : ch
                      ? "border-sky-400 bg-sky-50 dark:bg-sky-950 text-sky-900 dark:text-sky-100"
                      : "border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-300"
                  }`}
                >
                  {ch || "_"}
                </span>
              );
            })}
          </div>

          {/* Scrambled Letter Tiles */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {scrambled.map((tile, tileIdx) => {
              const used = pickedIndices.includes(tileIdx);
              return (
                <button
                  key={`${tile.idx}-${tile.ch}`}
                  type="button"
                  disabled={used || solved}
                  onClick={() => handlePickTile(tileIdx)}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 border-b-4 text-base font-black transition-all ${
                    used
                      ? "border-slate-200 bg-slate-100 text-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-700 cursor-default"
                      : "border-amber-300 border-b-amber-500 bg-amber-50 text-amber-900 hover:bg-amber-100 active:translate-y-0.5 cursor-pointer"
                  }`}
                >
                  {tile.ch}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs font-bold">
            <span
              className={
                solved
                  ? "text-emerald-700 dark:text-emerald-400 font-black"
                  : currentGuess.length === targetStr.length
                  ? "text-rose-600"
                  : "text-slate-500"
              }
            >
              {solved
                ? `🎉 Tuyệt vời! Bé ghép đúng từ "${word}" rồi!`
                : currentGuess.length === targetStr.length
                ? "Chưa đúng thứ tự chữ cái rồi, bé thử lại nhé!"
                : "Chạm lần lượt từng chữ cái để ghép thành từ đúng"}
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-extrabold text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Làm lại
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
