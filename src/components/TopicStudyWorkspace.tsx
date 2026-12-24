"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Brain,
  CheckCircle2,
  Layers,
} from "lucide-react";
import { FlashcardDeck } from "@/components/FlashcardDeck";
import { MiniQuiz } from "@/components/MiniQuiz";
import { TopicIcon } from "@/components/TopicIcon";
import { useLearningProgress } from "@/hooks/use-learning-progress";
import { getTopicTheme } from "@/lib/topic-theme";
import type { VocabTopic, VocabWord } from "@/types/vocab";

interface TopicStudyWorkspaceProps {
  topic: VocabTopic;
  allWords: VocabWord[];
}

type StudyMode = "flashcard" | "quiz";

export function TopicStudyWorkspace({
  topic,
  allWords,
}: TopicStudyWorkspaceProps) {
  const searchParams = useSearchParams();
  const initialMode: StudyMode =
    searchParams.get("mode") === "quiz" ? "quiz" : "flashcard";

  const [mode, setMode] = useState<StudyMode>(initialMode);
  const { isHydrated, getTopicStats } = useLearningProgress();
  const stats = getTopicStats(topic);
  const theme = getTopicTheme(topic.color);

  useEffect(() => {
    const paramMode = searchParams.get("mode");
    if (paramMode === "quiz") {
      setMode("quiz");
    } else if (paramMode === "flashcard") {
      setMode("flashcard");
    }
  }, [searchParams]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Breadcrumb Back */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại danh sách chủ đề</span>
        </Link>
      </div>

      {/* Topic Header Banner */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl ${theme.iconBg} ${theme.iconText}`}
            >
              <TopicIcon name={topic.icon} className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {topic.englishTitle}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${theme.badge}`}
                >
                  {topic.level}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                {topic.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs sm:text-sm font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Đã thuộc{" "}
                  <strong className="text-slate-900">
                    {isHydrated ? stats.learnedCount : 0}/{stats.totalWords}
                  </strong>{" "}
                  từ
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-amber-500" />
                  Điểm cao nhất:{" "}
                  <strong className="text-slate-900">
                    {isHydrated && stats.quizAttempts > 0
                      ? `${stats.bestScore}/${stats.bestTotal} (${stats.bestPercentage}%)`
                      : "Chưa làm"}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 md:flex rounded-2xl border border-slate-200 bg-slate-100/80 p-1.5 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMode("flashcard")}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all cursor-pointer ${
                mode === "flashcard"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>Flashcard</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("quiz")}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all cursor-pointer ${
                mode === "quiz"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Brain className="h-4 w-4" />
              <span>Mini Quiz</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Learning Area */}
      {mode === "flashcard" ? (
        <FlashcardDeck topic={topic} onStartQuiz={() => setMode("quiz")} />
      ) : (
        <MiniQuiz
          topic={topic}
          allWords={allWords}
          onBackToFlashcards={() => setMode("flashcard")}
        />
      )}
    </div>
  );
}
