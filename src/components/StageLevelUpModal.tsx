"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  RefreshCw,
  Volume2,
  X,
} from "lucide-react";
import {
  speakEnglish,
  speakVietnamese,
  stopSpeaking,
} from "@/lib/speech";
import { LEVEL_UP_TESTS } from "@/lib/stage-progression";
import { KID_STAGE_META, type KidStage } from "@/types/kids";
import type { EstimatedCefrLevel } from "@/types/admin";

interface StageLevelUpModalProps {
  targetStage: Exclude<KidStage, "preschool">;
  onClose: () => void;
  onPassed: (result: {
    targetStage: Exclude<KidStage, "preschool">;
    estimatedLevel: Exclude<EstimatedCefrLevel, null>;
    score: number;
  }) => void;
}

export function StageLevelUpModal({
  targetStage,
  onClose,
  onPassed,
}: StageLevelUpModalProps) {
  const test = LEVEL_UP_TESTS[targetStage];
  const stageMeta = KID_STAGE_META[targetStage];

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = test.questions[index];

  // Auto-read Vietnamese question prompt for young kids when moving to a question
  useEffect(() => {
    if (finished || !current) return;
    const timer = setTimeout(() => {
      speakVietnamese(current.promptVi);
    }, 250);
    return () => {
      clearTimeout(timer);
      stopSpeaking();
    };
  }, [current, finished]);

  const handlePick = (labelEn: string) => {
    if (!current || selected !== null) return;
    setSelected(labelEn);
    const isRight = labelEn === current.correctLabelEn;
    if (isRight) {
      setCorrectCount((prev) => prev + 1);
      speakVietnamese(current.praiseVi);
    } else {
      speakVietnamese(
        `Chưa đúng rồi bé ơi! Đáp án đúng là ${current.correctLabelEn}. ${current.praiseVi}`
      );
    }
  };

  const handleNext = () => {
    stopSpeaking();
    if (index + 1 < test.questions.length) {
      setIndex((prev) => prev + 1);
      setSelected(null);
    } else {
      const score = Math.round((correctCount / test.questions.length) * 100);
      const passed = correctCount >= test.passMinCorrect;
      setFinished(true);
      if (passed) {
        speakVietnamese(
          `Chúc mừng bé siêu giỏi! Bé đã vượt qua bài kiểm tra và mở khóa thành công chương trình ${stageMeta.label}!`
        );
        onPassed({
          targetStage,
          estimatedLevel: test.targetCefr,
          score,
        });
      } else {
        speakVietnamese(
          `Bé làm được ${correctCount} trên ${test.questions.length} câu. Bé hãy ôn thêm các bài ở cấp hiện tại rồi thử lại nhé!`
        );
      }
    }
  };

  const handleRetry = () => {
    stopSpeaking();
    setIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setFinished(false);
  };

  const passed = correctCount >= test.passMinCorrect;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl rounded-[2rem] border-2 border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-5 my-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-950 px-3 py-0.5 text-xs font-black text-amber-800 dark:text-amber-300">
              <Award className="h-3.5 w-3.5" />
              Kiểm tra mở khóa {stageMeta.emoji} {stageMeta.shortLabel}
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              {test.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            aria-label="Đóng bài kiểm tra"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {finished ? (
          <div className="text-center space-y-5 py-4">
            <div className="text-6xl">{passed ? "🏆" : "💪"}</div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                {passed
                  ? `Chúc mừng bé đã mở khóa ${stageMeta.label}!`
                  : `Bé trả lời đúng ${correctCount}/${test.questions.length} câu`}
              </h3>
              <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                {passed
                  ? `Bé đạt ${correctCount}/${test.questions.length} câu (chuẩn ${test.targetCefr}). Kết quả đã được lưu vào tài khoản của bé!`
                  : `Cần đúng tối thiểu ${test.passMinCorrect}/${test.questions.length} câu để lên cấp. Bé có thể ôn thêm cấp hiện tại hoặc thử lại nhé!`}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {passed ? (
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3 text-sm font-black text-white hover:bg-emerald-600 cursor-pointer"
                >
                  <span>Vào học ngay {stageMeta.shortLabel} 🚀</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2.5 text-sm font-black text-white hover:bg-sky-600 cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Thử lại bài kiểm tra
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      onClose();
                    }}
                    className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Quay lại ôn cấp hiện tại
                  </button>
                </>
              )}
            </div>
          </div>
        ) : current ? (
          <div className="space-y-5">
            {/* Progress Bar */}
            <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 dark:text-slate-400">
              <span>
                Câu {index + 1} / {test.questions.length}
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">
                Đúng: {correctCount} (cần {test.passMinCorrect}/{test.questions.length})
              </span>
            </div>

            {/* Single Focused Prompt */}
            <div className="rounded-3xl border-2 border-amber-200 dark:border-slate-700 bg-amber-50/60 dark:bg-slate-950/60 p-5 text-center space-y-4">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-100 dark:border-slate-800 text-6xl shadow-xs">
                {current.visualEmoji}
              </div>

              <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                {current.promptVi}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => speakVietnamese(current.promptVi)}
                  className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-300 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-black text-amber-800 dark:text-amber-300 hover:bg-amber-50 cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" />
                  🇻🇳 Nghe câu hỏi
                </button>

                {current.audioEn && (
                  <button
                    type="button"
                    onClick={() => speakEnglish(current.audioEn!, { rate: 0.78 })}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-4 py-2 text-xs sm:text-sm font-black text-white hover:bg-sky-600 cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                    🔊 Nghe từ tiếng Anh
                  </button>
                )}
              </div>
            </div>

            {/* 3 Large Unmistakable Options */}
            <div className="grid grid-cols-3 gap-3">
              {current.options.map((opt) => {
                const isPicked = selected === opt.labelEn;
                const isRight = opt.labelEn === current.correctLabelEn;
                let cls =
                  "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-sky-400 text-slate-900 dark:text-white";
                if (selected !== null) {
                  if (isRight) {
                    cls =
                      "border-emerald-500 bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 ring-4 ring-emerald-200";
                  } else if (isPicked && !isRight) {
                    cls =
                      "border-rose-400 bg-rose-100 dark:bg-rose-950 text-rose-900 dark:text-rose-200";
                  } else {
                    cls = "border-slate-200 dark:border-slate-800 opacity-45";
                  }
                }

                return (
                  <button
                    key={opt.labelEn}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => handlePick(opt.labelEn)}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-3xl border-2 border-b-4 p-4 text-center transition-all ${
                      selected === null ? "cursor-pointer" : "cursor-default"
                    } ${cls}`}
                  >
                    <span className="text-4xl sm:text-5xl">{opt.emoji}</span>
                    <span className="text-sm sm:text-base font-black leading-tight">
                      {opt.labelEn}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      {opt.labelVi}
                    </span>
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-3.5">
                <p className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  <span>{current.praiseVi}</span>
                </p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-4 py-2 text-xs sm:text-sm font-black text-white hover:bg-emerald-600 cursor-pointer"
                >
                  <span>
                    {index + 1 < test.questions.length
                      ? "Câu tiếp theo"
                      : "Xem kết quả 🏆"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
