"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Languages,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  X,
} from "lucide-react";
import { isSpeechSupported, speakEnglish, stopSpeaking } from "@/lib/speech";
import type { GlossaryEntry, TranscriptSentence } from "@/types/study";

interface AudioTranscriptPlayerProps {
  audioSrc: string | null;
  fallbackLabel?: string;
  transcript: TranscriptSentence[];
  glossary?: GlossaryEntry[];
  compact?: boolean;
  onSaveWord?: (entry: {
    term: string;
    ipa: string;
    partOfSpeech: string;
    meaningVi: string;
    exampleEn: string;
  }) => void;
  isTermSaved?: (term: string) => boolean;
}

interface ActiveLookup {
  word: string;
  sentence: string;
  entry: GlossaryEntry | null;
}

function normalizeToken(token: string): string {
  return token.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/gi, "");
}

export function AudioTranscriptPlayer({
  audioSrc,
  fallbackLabel,
  transcript,
  glossary = [],
  compact = false,
  onSaveWord,
  isTermSaved,
}: AudioTranscriptPlayerProps) {
  const [speed, setSpeed] = useState<0.8 | 1>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeSentenceIndex, setActiveSentenceIndex] = useState<number>(-1);
  const [showTranslations, setShowTranslations] = useState(!compact);
  const [lookup, setLookup] = useState<ActiveLookup | null>(null);
  const [speechUnavailable, setSpeechUnavailable] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playingSessionRef = useRef<number>(0);

  const stopPlayback = useCallback(() => {
    playingSessionRef.current += 1;
    stopSpeaking();
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      playingSessionRef.current += 1;
      stopSpeaking();
    };
  }, []);

  const playFromSentence = useCallback(
    (startIndex: number, rate: 0.8 | 1) => {
      if (audioSrc && audioRef.current) {
        const target = transcript[startIndex];
        audioRef.current.playbackRate = rate;
        if (target) {
          audioRef.current.currentTime = target.startSec;
        }
        audioRef.current.play().catch(() => {});
        setIsPlaying(true);
        setActiveSentenceIndex(startIndex);
        return;
      }

      if (!isSpeechSupported()) {
        setSpeechUnavailable(true);
        return;
      }

      setSpeechUnavailable(false);
      const sessionId = ++playingSessionRef.current;
      setIsPlaying(true);

      const speakStep = (idx: number) => {
        if (playingSessionRef.current !== sessionId) return;
        if (idx >= transcript.length) {
          setIsPlaying(false);
          setActiveSentenceIndex(-1);
          return;
        }

        setActiveSentenceIndex(idx);
        const sentence = transcript[idx];
        speakEnglish(sentence.text, {
          rate,
          onEnd: () => {
            if (playingSessionRef.current === sessionId) {
              speakStep(idx + 1);
            }
          },
          onError: () => {
            if (playingSessionRef.current === sessionId) {
              setIsPlaying(false);
            }
          },
        });
      };

      speakStep(startIndex);
    },
    [audioSrc, transcript]
  );

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      const startIdx =
        activeSentenceIndex >= 0 && activeSentenceIndex < transcript.length
          ? activeSentenceIndex
          : 0;
      playFromSentence(startIdx, speed);
    }
  };

  const handleRestart = () => {
    stopPlayback();
    setTimeout(() => playFromSentence(0, speed), 40);
  };

  const handleToggleSpeed = (nextSpeed: 0.8 | 1) => {
    setSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
    if (isPlaying && !audioSrc) {
      const resumeIdx = activeSentenceIndex >= 0 ? activeSentenceIndex : 0;
      playFromSentence(resumeIdx, nextSpeed);
    }
  };

  const handleWordClick = (rawToken: string, sentenceText: string) => {
    if (compact) return;
    const clean = normalizeToken(rawToken);
    if (!clean) return;

    const matched =
      glossary.find((g) => g.word.toLowerCase() === clean) ??
      glossary.find(
        (g) =>
          clean.startsWith(g.word.toLowerCase()) ||
          g.word.toLowerCase().startsWith(clean)
      ) ??
      null;

    setLookup({
      word: matched ? matched.word : clean,
      sentence: sentenceText,
      entry: matched,
    });
  };

  const progressPercent =
    activeSentenceIndex >= 0 && transcript.length > 0
      ? Math.round(((activeSentenceIndex + 1) / transcript.length) * 100)
      : 0;

  return (
    <div className="space-y-4">
      {audioSrc && (
        <audio
          ref={audioRef}
          src={audioSrc}
          onTimeUpdate={(e) => {
            const current = e.currentTarget.currentTime;
            const foundIdx = transcript.findIndex(
              (s) => current >= s.startSec && current < s.endSec
            );
            if (foundIdx !== -1) setActiveSentenceIndex(foundIdx);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setActiveSentenceIndex(-1);
          }}
        />
      )}

      {/* Player Control Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer"
              aria-label={isPlaying ? "Tạm dừng" : "Phát audio"}
            >
              {isPlaying ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5 translate-x-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              aria-label="Phát lại từ đầu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <div className="text-xs sm:text-sm">
              <p className="font-bold text-slate-900 dark:text-white">
                {isPlaying
                  ? `Đang phát câu ${Math.max(1, activeSentenceIndex + 1)}/${transcript.length}`
                  : "Nghe hội thoại chuẩn theo câu"}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {audioSrc
                  ? "Audio thu âm gốc"
                  : fallbackLabel ?? "Web Speech API fallback"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Speed toggle 0.8x / 1.0x */}
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => handleToggleSpeed(0.8)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                  speed === 0.8
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                0.8x
              </button>
              <button
                type="button"
                onClick={() => handleToggleSpeed(1)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                  speed === 1
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                1.0x
              </button>
            </div>

            {!compact && (
              <button
                type="button"
                onClick={() => setShowTranslations((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  showTranslations
                    ? "border-indigo-300 dark:border-indigo-500/60 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <Languages className="h-3.5 w-3.5" />
                <span>Dịch Việt</span>
              </button>
            )}
          </div>
        </div>

        {/* Synced Progress Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {speechUnavailable && (
          <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
            Trình duyệt hiện tại không hỗ trợ Web Speech API. Bạn vẫn có thể đọc
            transcript và bấm tra từ trực tiếp bên dưới.
          </p>
        )}
      </div>

      {/* Click-to-Lookup Popover */}
      {lookup && !compact && (
        <div className="rounded-2xl border border-indigo-300 dark:border-indigo-500/60 bg-indigo-50/70 dark:bg-indigo-950/50 p-4 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {lookup.word}
                </span>
                {lookup.entry && (
                  <>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {lookup.entry.ipa}
                    </span>
                    <span className="rounded-full bg-white dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700">
                      {lookup.entry.partOfSpeech}
                    </span>
                  </>
                )}
              </div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {lookup.entry
                  ? lookup.entry.meaningVi
                  : "Từ chưa có trong từ điển tóm tắt của bài — bạn vẫn có thể nghe phát âm hoặc lưu vào sổ tay."}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                &ldquo;{lookup.entry ? lookup.entry.exampleEn : lookup.sentence}&rdquo;
              </p>
            </div>

            <button
              type="button"
              onClick={() => setLookup(null)}
              aria-label="Đóng cửa sổ tra từ"
              className="rounded-lg p-1 text-slate-400 hover:bg-white/70 dark:hover:bg-slate-800 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => speakEnglish(lookup.word, { rate: 0.9 })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              Nghe phát âm
            </button>

            {onSaveWord && (
              <button
                type="button"
                onClick={() =>
                  onSaveWord({
                    term: lookup.word,
                    ipa: lookup.entry?.ipa ?? "",
                    partOfSpeech: lookup.entry?.partOfSpeech ?? "word",
                    meaningVi:
                      lookup.entry?.meaningVi ??
                      `Xuất hiện trong câu: ${lookup.sentence}`,
                    exampleEn: lookup.entry?.exampleEn ?? lookup.sentence,
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isTermSaved?.(lookup.word)
                    ? "bg-emerald-600 text-white"
                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                }`}
              >
                {isTermSaved?.(lookup.word) ? (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    Đã lưu vào sổ tay
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" />
                    Lưu vào sổ tay
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Synchronized Transcript Sentences */}
      <div className="space-y-2.5">
        {!compact && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mẹo: Nhấn vào <strong>bất kỳ từ tiếng Anh nào</strong> bên dưới để
            xem nghĩa, IPA và lưu ngay vào sổ tay ôn tập SRS. Các từ gạch chân có
            giải nghĩa trọng tâm của bài.
          </p>
        )}

        {(compact ? transcript.slice(0, 3) : transcript).map(
          (sentence, idx) => {
            const isActive = activeSentenceIndex === idx;
            const tokens = sentence.text.split(/(\s+)/);

            return (
              <div
                key={sentence.id}
                className={`rounded-2xl border p-3.5 sm:p-4 transition-all ${
                  isActive
                    ? "border-indigo-400 dark:border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-indigo-200/70 dark:ring-indigo-500/30"
                    : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60"
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => playFromSentence(idx, speed)}
                    aria-label={`Nghe câu ${idx + 1}`}
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
                      isActive
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 hover:text-indigo-700 dark:hover:text-indigo-300"
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>

                  <div className="space-y-1 min-w-0 flex-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {sentence.speaker}
                    </span>

                    <p className="text-sm sm:text-base leading-relaxed text-slate-900 dark:text-slate-100">
                      {compact
                        ? sentence.text
                        : tokens.map((tok, tIdx) => {
                            if (/^\s+$/.test(tok)) return tok;
                            const clean = normalizeToken(tok);
                            const hasGlossary = glossary.some(
                              (g) => g.word.toLowerCase() === clean
                            );
                            return (
                              <button
                                key={`${sentence.id}-${tIdx}`}
                                type="button"
                                onClick={() =>
                                  handleWordClick(tok, sentence.text)
                                }
                                className={`inline rounded px-0.5 transition-colors cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-900/70 hover:text-indigo-700 dark:hover:text-indigo-300 ${
                                  hasGlossary
                                    ? "underline decoration-indigo-400/80 decoration-dotted underline-offset-4 font-semibold"
                                    : ""
                                }`}
                              >
                                {tok}
                              </button>
                            );
                          })}
                    </p>

                    {showTranslations && (
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                        {sentence.translation}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          }
        )}
      </div>
    </div>
  );
}
