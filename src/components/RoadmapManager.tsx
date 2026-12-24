"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Brain,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Compass,
  Layers,
  LogIn,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  UserPlus,
  X,
} from "lucide-react";
import { TopicIcon } from "@/components/TopicIcon";
import { useAuth } from "@/context/AuthContext";
import { useLearningProgress } from "@/hooks/use-learning-progress";
import { evaluateRoadmap, useRoadmaps } from "@/hooks/use-roadmaps";
import {
  generateStepsForRoadmap,
  ROADMAP_TEMPLATES,
  type RoadmapTemplate,
} from "@/lib/roadmap-templates";
import { getTopicTheme } from "@/lib/topic-theme";
import type { VocabTopic } from "@/types/vocab";

interface RoadmapManagerProps {
  topics: VocabTopic[];
}

const QUIZ_SCORE_OPTIONS = [70, 80, 90, 100];

export function RoadmapManager({ topics }: RoadmapManagerProps) {
  const { user, isAuthReady } = useAuth();
  const { getTopicStats } = useLearningProgress();
  const {
    roadmaps,
    activeRoadmap,
    isLoaded,
    createRoadmap,
    setActiveRoadmap,
    deleteRoadmap,
    toggleCustomStep,
    addCustomStep,
    removeStep,
  } = useRoadmaps();

  const [showBuilder, setShowBuilder] = useState(false);
  const [title, setTitle] = useState("Lộ trình chinh phục tiếng Anh 14 ngày");
  const [goal, setGoal] = useState(
    "Ghi nhớ toàn bộ từ vựng cốt lõi và đạt ít nhất 80% điểm Mini Quiz ở mỗi chủ đề."
  );
  const [durationDays, setDurationDays] = useState(14);
  const [dailyWordTarget, setDailyWordTarget] = useState(5);
  const [targetQuizScore, setTargetQuizScore] = useState(80);
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>(
    topics.map((t) => t.id)
  );
  const [draftCustomTasks, setDraftCustomTasks] = useState<string[]>([
    "Luyện phát âm chậm 0.7x và đọc to 5 từ khó nhất mỗi tối",
  ]);
  const [newDraftTask, setNewDraftTask] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [inlineTaskInput, setInlineTaskInput] = useState("");

  const applyTemplate = (tpl: RoadmapTemplate) => {
    setTitle(tpl.title);
    setGoal(tpl.goal);
    setDurationDays(tpl.durationDays);
    setDailyWordTarget(tpl.dailyWordTarget);
    setTargetQuizScore(tpl.targetQuizScore);
    const validTopicIds = tpl.topicIds.filter((id) =>
      topics.some((t) => t.id === id)
    );
    setSelectedTopicIds(
      validTopicIds.length > 0 ? validTopicIds : topics.map((t) => t.id)
    );
    setDraftCustomTasks([...tpl.customTasks]);
    setFormError(null);
  };

  const toggleTopicSelection = (topicId: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [...prev, topicId]
    );
  };

  const moveSelectedTopic = (topicId: string, delta: -1 | 1) => {
    setSelectedTopicIds((prev) => {
      const idx = prev.indexOf(topicId);
      if (idx === -1) return prev;
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return next;
    });
  };

  const handleAddDraftTask = () => {
    const trimmed = newDraftTask.trim();
    if (!trimmed) return;
    setDraftCustomTasks((prev) => [...prev, trimmed]);
    setNewDraftTask("");
  };

  const handleCreateRoadmap = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (selectedTopicIds.length === 0 && draftCustomTasks.length === 0) {
      setFormError(
        "Vui lòng chọn ít nhất 1 chủ đề từ vựng hoặc thêm 1 nhiệm vụ cá nhân."
      );
      return;
    }

    const steps = generateStepsForRoadmap({
      selectedTopicIds,
      allTopics: topics,
      dailyWordTarget,
      targetQuizScore,
      customTasks: draftCustomTasks,
    });

    createRoadmap({
      title,
      goal,
      durationDays,
      dailyWordTarget,
      steps,
    });
    setShowBuilder(false);
  };

  const handleInlineAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoadmap || !inlineTaskInput.trim()) return;
    addCustomStep(activeRoadmap.id, inlineTaskInput.trim(), 1);
    setInlineTaskInput("");
  };

  if (!isAuthReady) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-16 text-center text-slate-500">
        Đang tải lộ trình học tập...
      </div>
    );
  }

  // Guest preview screen
  if (!user) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
        <section className="rounded-3xl border border-indigo-200/80 bg-white p-6 sm:p-10 shadow-sm text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
            <Compass className="h-7 w-7" />
          </div>
          <div className="space-y-2 max-w-2xl mx-auto">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Tạo lộ trình học tiếng Anh riêng cho bản thân
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Đăng ký hoặc đăng nhập tài khoản học viên để tự chọn chủ đề theo
              thứ tự ưu tiên, đặt mục tiêu điểm Mini Quiz, thêm nhiệm vụ cá nhân
              và tự động cập nhật tiến độ từng chặng.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/auth?tab=register&next=/roadmap"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              Tạo tài khoản &amp; lập lộ trình
            </Link>
            <Link
              href="/auth?tab=login&next=/roadmap"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <LogIn className="h-4 w-4" />
              Đăng nhập
            </Link>
          </div>
        </section>

        {/* Templates Preview */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Các mẫu lộ trình gợi ý bạn có thể tùy biến
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ROADMAP_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-3"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  <Calendar className="h-3 w-3" />
                  {tpl.durationDays} ngày • {tpl.dailyWordTarget} từ/ngày
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  {tpl.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {tpl.goal}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const isBuilderOpen = showBuilder || (isLoaded && roadmaps.length === 0);
  const evaluatedActive = activeRoadmap
    ? evaluateRoadmap(activeRoadmap, topics, getTopicStats)
    : null;
  const previewStepCount =
    selectedTopicIds.length * 2 + draftCustomTasks.length;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
            <Compass className="h-3.5 w-3.5" />
            <span>Lộ trình cá nhân của {user.name}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Lộ trình học tập của tôi
          </h1>
          <p className="text-sm text-slate-600">
            Thiết kế chặng học phù hợp với mục tiêu của bạn — tiến độ Flashcard
            và Mini Quiz tự động đồng bộ.
          </p>
        </div>

        {roadmaps.length > 0 && (
          <button
            type="button"
            onClick={() => setShowBuilder((prev) => !prev)}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
              showBuilder
                ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                : "bg-indigo-600 text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700"
            }`}
          >
            {showBuilder ? (
              <>
                <X className="h-4 w-4" />
                Đóng trình tạo
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Tạo lộ trình mới
              </>
            )}
          </button>
        )}
      </div>

      {/* ROADMAP BUILDER */}
      {isBuilderOpen && (
        <section className="rounded-3xl border border-indigo-200/90 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                <Sparkles className="h-3 w-3" />
                Thiết kế lộ trình cá nhân
              </span>
              <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">
                Tạo lộ trình học tập mới
              </h2>
            </div>
            {roadmaps.length > 0 && (
              <button
                type="button"
                onClick={() => setShowBuilder(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Quick Templates */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Chọn nhanh từ mẫu gợi ý (tùy chọn)
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {ROADMAP_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="text-left rounded-2xl border border-slate-200 bg-slate-50/70 p-4 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all cursor-pointer space-y-1.5"
                >
                  <p className="text-[11px] font-bold text-indigo-600">
                    {tpl.durationDays} ngày • {tpl.topicIds.length} chủ đề
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {tpl.title}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {tpl.goal}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {formError}
            </div>
          )}

          <form onSubmit={handleCreateRoadmap} className="space-y-6">
            {/* Title & Goal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="rm-title"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Tên lộ trình
                </label>
                <input
                  id="rm-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Chinh phục tiếng Anh công sở trong 10 ngày"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="rm-goal"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Mục tiêu đầu ra của bạn
                </label>
                <input
                  id="rm-goal"
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="Ví dụ: Giao tiếp tự tin khi đi du lịch nước ngoài"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100"
                />
              </div>
            </div>

            {/* Duration, Daily Target, Quiz Score Target */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="rm-days"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Thời lượng (ngày)
                </label>
                <input
                  id="rm-days"
                  type="number"
                  min={1}
                  max={90}
                  value={durationDays}
                  onChange={(e) =>
                    setDurationDays(Math.max(1, Number(e.target.value) || 7))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="rm-daily"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Số từ mục tiêu / ngày
                </label>
                <input
                  id="rm-daily"
                  type="number"
                  min={1}
                  max={30}
                  value={dailyWordTarget}
                  onChange={(e) =>
                    setDailyWordTarget(Math.max(1, Number(e.target.value) || 5))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-sm font-semibold text-slate-700">
                  Mục tiêu điểm Mini Quiz
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {QUIZ_SCORE_OPTIONS.map((score) => (
                    <button
                      key={score}
                      type="button"
                      onClick={() => setTargetQuizScore(score)}
                      className={`rounded-xl py-2.5 text-xs font-bold border transition-all cursor-pointer ${
                        targetQuizScore === score
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {score}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Topic Selection & Priority Ordering */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">
                  Chọn &amp; sắp xếp thứ tự chủ đề học
                </span>
                <span className="text-xs text-slate-500">
                  Đã chọn {selectedTopicIds.length}/{topics.length} chủ đề
                </span>
              </div>

              <div className="space-y-2">
                {/* Selected topics in priority order */}
                {selectedTopicIds.map((topicId, idx) => {
                  const topic = topics.find((t) => t.id === topicId);
                  if (!topic) return null;
                  const theme = getTopicTheme(topic.color);

                  return (
                    <div
                      key={topic.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/35 px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                          {idx + 1}
                        </span>
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${theme.iconBg} ${theme.iconText}`}
                        >
                          <TopicIcon name={topic.icon} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {topic.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {topic.words.length} từ • Flashcard + Mini Quiz (≥{" "}
                            {targetQuizScore}%)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSelectedTopic(topic.id, -1)}
                          aria-label={`Đưa ${topic.title} lên trên`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === selectedTopicIds.length - 1}
                          onClick={() => moveSelectedTopic(topic.id, 1)}
                          aria-label={`Đưa ${topic.title} xuống dưới`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleTopicSelection(topic.id)}
                          aria-label={`Bỏ chọn ${topic.title}`}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Unselected topics */}
                {topics
                  .filter((t) => !selectedTopicIds.includes(t.id))
                  .map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => toggleTopicSelection(topic.id)}
                      className="w-full flex items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-3 text-left hover:border-indigo-300 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <Plus className="h-4 w-4 text-slate-400" />
                        <div>
                          <p className="text-sm font-semibold text-slate-700">
                            Thêm chủ đề: {topic.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {topic.words.length} từ vựng
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-indigo-600">
                        + Chọn
                      </span>
                    </button>
                  ))}
              </div>
            </div>

            {/* Optional Custom Tasks */}
            <div className="space-y-2.5">
              <span className="block text-sm font-semibold text-slate-700">
                Nhiệm vụ thực hành cá nhân (tùy chọn)
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newDraftTask}
                  onChange={(e) => setNewDraftTask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddDraftTask();
                    }
                  }}
                  placeholder="Ví dụ: Viết 5 câu nhật ký tiếng Anh cuối tuần"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddDraftTask}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Thêm
                </button>
              </div>

              {draftCustomTasks.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {draftCustomTasks.map((task, idx) => (
                    <div
                      key={`${task}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2 text-xs sm:text-sm text-slate-700"
                    >
                      <span>{task}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftCustomTasks((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <p className="text-xs sm:text-sm font-medium text-slate-600">
                Lộ trình sẽ gồm{" "}
                <strong className="text-slate-900">
                  {previewStepCount} chặng học
                </strong>{" "}
                trong {durationDays} ngày.
              </p>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                <Check className="h-4 w-4" />
                Lưu &amp; kích hoạt lộ trình
              </button>
            </div>
          </form>
        </section>
      )}

      {/* ACTIVE ROADMAP TRACKER */}
      {evaluatedActive && (
        <section className="space-y-6">
          {/* Switcher if multiple roadmaps */}
          {roadmaps.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {roadmaps.map((rm) => {
                const isSelected = rm.id === evaluatedActive.roadmap.id;
                return (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={() => setActiveRoadmap(rm.id)}
                    className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? "bg-slate-900 text-white shadow-xs"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {rm.title}
                  </button>
                );
              })}
            </div>
          )}

          {/* Overview Banner */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                    <Target className="h-3.5 w-3.5" />
                    Đang áp dụng
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {evaluatedActive.roadmap.durationDays} ngày •{" "}
                    {evaluatedActive.roadmap.dailyWordTarget} từ/ngày
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {evaluatedActive.roadmap.title}
                </h2>
                {evaluatedActive.roadmap.goal && (
                  <p className="text-sm text-slate-600">
                    {evaluatedActive.roadmap.goal}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => deleteRoadmap(evaluatedActive.roadmap.id)}
                className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa lộ trình
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs sm:text-sm font-semibold mb-2">
                <span className="text-slate-600">
                  Tiến độ tổng thể: {evaluatedActive.completedCount}/
                  {evaluatedActive.totalSteps} chặng hoàn thành
                </span>
                <span className="font-extrabold text-indigo-600">
                  {evaluatedActive.overallPercent}%
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                  style={{ width: `${evaluatedActive.overallPercent}%` }}
                />
              </div>
            </div>

            {evaluatedActive.overallPercent === 100 &&
              evaluatedActive.totalSteps > 0 && (
                <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                  <Trophy className="h-5 w-5 text-emerald-600 shrink-0" />
                  <span>
                    Xuất sắc! Bạn đã hoàn thành toàn bộ lộ trình{" "}
                    &ldquo;{evaluatedActive.roadmap.title}&rdquo;.
                  </span>
                </div>
              )}
          </div>

          {/* Stepper Timeline */}
          <div className="space-y-3">
            {evaluatedActive.evaluatedSteps.map((item, idx) => {
              const isNext = evaluatedActive.nextStep?.step.id === item.step.id;
              const isCustom = item.step.type === "custom";

              return (
                <div
                  key={item.step.id}
                  className={`rounded-2xl border p-5 transition-all ${
                    item.isCompleted
                      ? "border-emerald-200/90 bg-emerald-50/35"
                      : isNext
                      ? "border-indigo-300 bg-white ring-2 ring-indigo-100 shadow-xs"
                      : "border-slate-200/90 bg-white"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      {/* Status Circle / Checkbox */}
                      {isCustom ? (
                        <button
                          type="button"
                          onClick={() =>
                            toggleCustomStep(
                              evaluatedActive.roadmap.id,
                              item.step.id
                            )
                          }
                          aria-label={
                            item.isCompleted
                              ? "Đánh dấu chưa hoàn thành"
                              : "Đánh dấu đã hoàn thành"
                          }
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
                            item.isCompleted
                              ? "bg-emerald-600 text-white"
                              : "border-2 border-slate-300 bg-white text-slate-400 hover:border-indigo-500"
                          }`}
                        >
                          {item.isCompleted ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Circle className="h-3.5 w-3.5" />
                          )}
                        </button>
                      ) : (
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                            item.isCompleted
                              ? "bg-emerald-600 text-white"
                              : isNext
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {item.isCompleted ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            idx + 1
                          )}
                        </div>
                      )}

                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Chặng {idx + 1} • ~{item.step.estimatedDays} ngày
                          </span>
                          {item.isCompleted && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" />
                              Hoàn thành
                            </span>
                          )}
                          {isNext && !item.isCompleted && (
                            <span className="inline-flex items-center rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                              Đang thực hiện
                            </span>
                          )}
                        </div>

                        <h3
                          className={`text-base font-bold ${
                            item.isCompleted
                              ? "text-emerald-950"
                              : "text-slate-900"
                          }`}
                        >
                          {item.step.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600">
                          {item.step.description}
                        </p>

                        {/* Step Progress Bar for Topic Steps */}
                        {!isCustom && (
                          <div className="pt-1.5 max-w-md space-y-1">
                            <div className="flex items-center justify-between text-xs font-semibold">
                              <span className="text-slate-500">
                                {item.statusLabel}
                              </span>
                              <span className="text-slate-700">
                                {item.progressPercent}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  item.isCompleted
                                    ? "bg-emerald-500"
                                    : "bg-indigo-600"
                                }`}
                                style={{ width: `${item.progressPercent}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Action */}
                    <div className="flex items-center gap-2 shrink-0 sm:pl-2">
                      {item.actionHref ? (
                        <Link
                          href={item.actionHref}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                            isNext
                              ? "bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs"
                              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {item.step.type === "topic_flashcard" ? (
                            <Layers className="h-4 w-4" />
                          ) : (
                            <Brain className="h-4 w-4" />
                          )}
                          <span>
                            {item.isCompleted ? "Ôn lại" : "Học ngay"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            removeStep(evaluatedActive.roadmap.id, item.step.id)
                          }
                          aria-label="Xóa nhiệm vụ này"
                          className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Inline Add Custom Task */}
          <form
            onSubmit={handleInlineAddStep}
            className="flex flex-col sm:flex-row gap-2.5 rounded-2xl border border-dashed border-slate-300 bg-white p-4"
          >
            <input
              type="text"
              value={inlineTaskInput}
              onChange={(e) => setInlineTaskInput(e.target.value)}
              placeholder="Thêm nhiệm vụ thực hành mới vào lộ trình này (VD: Nghe lại toàn bộ ví dụ chủ đề Công sở)..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Thêm chặng tự tạo
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
