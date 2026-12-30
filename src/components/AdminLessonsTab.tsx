"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  KID_STAGE_META,
  type KidLesson,
  type KidQuizItem,
  type KidStage,
  type KidStoryLine,
  type KidVocabCard,
} from "@/types/kids";

interface CustomLessonRecord extends KidLesson {
  id: string;
  isPublished: boolean;
  createdAt: string;
}

interface AdminLessonsTabProps {
  onFeedback: (fb: { type: "success" | "error"; text: string }) => void;
}

const CARD_BGS = [
  "bg-rose-50 border-rose-200",
  "bg-sky-50 border-sky-200",
  "bg-amber-50 border-amber-200",
  "bg-emerald-50 border-emerald-200",
  "bg-violet-50 border-violet-200",
];

const QUICK_TOPICS = [
  "Công chúa & Cổ tích",
  "Siêu nhân & Robot",
  "Bóng đá & Thể thao",
  "Rừng xanh kỳ thú",
  "Bãi biển mùa hè",
  "Bữa tiệc Âm nhạc",
  "Rau củ vườn nhà",
  "Khủng long",
];

export function AdminLessonsTab({ onFeedback }: AdminLessonsTabProps) {
  const [lessons, setLessons] = useState<CustomLessonRecord[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // CMS Composer state
  const [topic, setTopic] = useState("");
  const [stage, setStage] = useState<KidStage>("preschool");
  const [title, setTitle] = useState("");
  const [englishTitle, setEnglishTitle] = useState("");
  const [iconEmoji, setIconEmoji] = useState("📚");
  const [themeColor, setThemeColor] = useState<KidLesson["themeColor"]>("sky");
  const [durationMinutes, setDurationMinutes] = useState(5);
  const [aiTeacherIntro, setAiTeacherIntro] = useState("");
  const [vocabCards, setVocabCards] = useState<KidVocabCard[]>([
    {
      id: "cms-1",
      word: "",
      ipa: "",
      emoji: "⭐",
      meaningVi: "",
      exampleEn: "",
      exampleVi: "",
      cardBg: CARD_BGS[0],
    },
    {
      id: "cms-2",
      word: "",
      ipa: "",
      emoji: "🌈",
      meaningVi: "",
      exampleEn: "",
      exampleVi: "",
      cardBg: CARD_BGS[1],
    },
  ]);
  const [storyLines, setStoryLines] = useState<KidStoryLine[]>([]);
  const [quiz, setQuiz] = useState<KidQuizItem[]>([]);

  const [drafting, setDrafting] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const loadLessons = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/admin/lessons", { cache: "no-store" });
      const data = (await res.json()) as {
        ok: boolean;
        lessons?: CustomLessonRecord[];
      };
      if (res.ok && data.ok && Array.isArray(data.lessons)) {
        setLessons(data.lessons);
      }
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadLessons();
  }, [loadLessons]);

  const handleGenerateDraft = async () => {
    const cleaned = topic.trim();
    if (cleaned.length < 2) {
      onFeedback({
        type: "error",
        text: "Hãy nhập hoặc chọn một chủ đề để AI soạn nháp miễn phí nhé!",
      });
      return;
    }

    setDrafting(true);
    try {
      const res = await fetch("/api/admin/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "draft", topic: cleaned, stage }),
      });
      const rawText = await res.text();
      let data: { ok?: boolean; draft?: KidLesson; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { ok: false, error: `Máy chủ phản hồi lỗi (HTTP ${res.status}). Vui lòng thử lại.` };
      }
      if (!res.ok || !data.ok || !data.draft) {
        onFeedback({
          type: "error",
          text: data.error ?? "Không thể soạn nháp bài học lúc này.",
        });
        return;
      }

      const d = data.draft;
      setTitle(d.title.replace(/\s*\(AI\)\s*$/, ""));
      setEnglishTitle(d.englishTitle);
      setIconEmoji(d.iconEmoji);
      setThemeColor(d.themeColor);
      setDurationMinutes(d.durationMinutes);
      setAiTeacherIntro(d.aiTeacherIntro);
      setVocabCards(d.vocabCards);
      setStoryLines(d.storyLines);
      setQuiz(d.quiz);

      onFeedback({
        type: "success",
        text: `AI đã soạn sẵn nháp "${d.title}" (${d.vocabCards.length} từ vựng). Bạn có thể chỉnh sửa lại rồi bấm Xuất bản!`,
      });
    } catch {
      onFeedback({
        type: "error",
        text: "Lỗi kết nối khi gọi AI soạn nháp.",
      });
    } finally {
      setDrafting(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    try {
      const res = await fetch("/api/admin/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish",
          topic: topic.trim() || title.trim(),
          stage,
          title,
          englishTitle,
          iconEmoji,
          themeColor,
          durationMinutes,
          aiTeacherIntro,
          vocabCards,
          storyLines,
          quiz,
          isPublished: true,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        lesson?: CustomLessonRecord;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.lesson) {
        onFeedback({
          type: "error",
          text: data.error ?? "Không thể xuất bản bài học.",
        });
        return;
      }

      onFeedback({
        type: "success",
        text: `Đã xuất bản bài học "${data.lesson.title}" cho ${KID_STAGE_META[stage].label}! Học viên có thể học ngay.`,
      });
      setTopic("");
      setTitle("");
      setEnglishTitle("");
      setAiTeacherIntro("");
      setStoryLines([]);
      setQuiz([]);
      void loadLessons();
    } catch {
      onFeedback({
        type: "error",
        text: "Lỗi kết nối khi xuất bản bài học.",
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleTogglePublished = async (item: CustomLessonRecord) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/lessons/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !item.isPublished }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onFeedback({
          type: "error",
          text: data.error ?? "Không thể đổi trạng thái bài học.",
        });
        return;
      }
      onFeedback({
        type: "success",
        text: !item.isPublished
          ? `Đã bật hiển thị bài "${item.title}" lên website.`
          : `Đã ẩn tạm bài "${item.title}".`,
      });
      void loadLessons();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteLesson = async (item: CustomLessonRecord) => {
    if (!window.confirm(`Xóa vĩnh viễn bài học "${item.title}" khỏi kho?`)) {
      return;
    }
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/lessons/${item.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onFeedback({
          type: "error",
          text: data.error ?? "Không thể xóa bài học.",
        });
        return;
      }
      onFeedback({
        type: "success",
        text: `Đã xóa bài học "${item.title}".`,
      });
      void loadLessons();
    } finally {
      setBusyId(null);
    }
  };

  const updateCard = (
    idx: number,
    patch: Partial<KidVocabCard>
  ) => {
    setVocabCards((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, ...patch } : c))
    );
  };

  const addEmptyCard = () => {
    setVocabCards((prev) => [
      ...prev,
      {
        id: `cms-${Date.now()}-${prev.length + 1}`,
        word: "",
        ipa: "",
        emoji: "✨",
        meaningVi: "",
        exampleEn: "",
        exampleVi: "",
        cardBg: CARD_BGS[prev.length % CARD_BGS.length],
      },
    ]);
  };

  const removeCard = (idx: number) => {
    setVocabCards((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-6">
      {/* Quick AI Draft + Lesson Editor */}
      <form
        onSubmit={handlePublish}
        className="rounded-3xl border-2 border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5"
      >
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            Soạn &amp; Xuất bản bài học mới (Không cần sửa code)
          </h2>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Nhập chủ đề → bấm <strong>AI soạn nháp miễn phí</strong> để tự điền
            sẵn từ vựng, truyện kể &amp; trắc nghiệm → chỉnh sửa nếu muốn → bấm{" "}
            <strong>Xuất bản</strong> là học viên thấy bài mới ngay!
          </p>
        </div>

        {/* Step 1: Topic + Stage + AI Draft */}
        <div className="rounded-2xl border-2 border-violet-200 dark:border-violet-900 bg-violet-50/50 dark:bg-violet-950/30 p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t)}
                className={`rounded-full border px-3 py-1 text-[11px] font-black transition-colors cursor-pointer ${
                  topic === t
                    ? "border-violet-600 bg-violet-600 text-white"
                    : "border-violet-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-violet-400"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5 space-y-1">
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
                Chủ đề bài học
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="VD: Công chúa, Bóng đá, Rừng xanh..."
                className="w-full rounded-2xl border-2 border-white dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-4 space-y-1">
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
                Độ tuổi áp dụng
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as KidStage)}
                className="w-full rounded-2xl border-2 border-white dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm font-extrabold text-slate-900 dark:text-white"
              >
                {(["preschool", "primary_1_2", "primary_3_5"] as KidStage[]).map(
                  (k) => (
                    <option key={k} value={k}>
                      {KID_STAGE_META[k].emoji} {KID_STAGE_META[k].label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="sm:col-span-3">
              <button
                type="button"
                disabled={drafting}
                onClick={handleGenerateDraft}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-violet-600 border-b-4 border-violet-800 px-4 py-2.5 text-xs sm:text-sm font-black text-white hover:bg-violet-700 disabled:opacity-60 cursor-pointer"
              >
                {drafting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                <span>{drafting ? "Đang soạn..." : "AI soạn nháp ✨"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Step 2: Lesson Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 space-y-1">
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
              Tiêu đề tiếng Việt *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Vương quốc Cổ tích & Công chúa"
              className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-4 space-y-1">
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
              Tiêu đề tiếng Anh
            </label>
            <input
              type="text"
              value={englishTitle}
              onChange={(e) => setEnglishTitle(e.target.value)}
              placeholder="VD: Fairy Tale Kingdom"
              className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-1 space-y-1">
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
              Icon
            </label>
            <input
              type="text"
              value={iconEmoji}
              onChange={(e) => setIconEmoji(e.target.value)}
              className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-2.5 text-center text-base"
            />
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
              Màu thẻ
            </label>
            <select
              value={themeColor}
              onChange={(e) =>
                setThemeColor(e.target.value as KidLesson["themeColor"])
              }
              className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2.5 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value="sky">Xanh dương</option>
              <option value="amber">Vàng cam</option>
              <option value="emerald">Xanh lá</option>
              <option value="rose">Hồng đỏ</option>
              <option value="violet">Tím</option>
              <option value="orange">Cam</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
            Lời chào tự động phát khi bé vào bài (Tiếng Việt)
          </label>
          <input
            type="text"
            value={aiTeacherIntro}
            onChange={(e) => setAiTeacherIntro(e.target.value)}
            placeholder="Chào bé yêu! Hôm nay cô Thỏ sẽ cùng bé khám phá..."
            className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:text-white"
          />
        </div>

        {/* Step 3: Vocab Cards Editor */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Danh sách từ vựng ({vocabCards.length} từ — mỗi khung hình 1 từ)
            </p>
            <button
              type="button"
              onClick={addEmptyCard}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-sky-200 bg-sky-50 dark:bg-sky-950 px-3 py-1 text-xs font-black text-sky-700 dark:text-sky-300 hover:bg-sky-100 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm từ
            </button>
          </div>

          <div className="space-y-2">
            {vocabCards.map((card, idx) => (
              <div
                key={card.id}
                className="grid grid-cols-12 gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-2.5 items-center"
              >
                <input
                  type="text"
                  value={card.emoji}
                  onChange={(e) => updateCard(idx, { emoji: e.target.value })}
                  title="Biểu tượng minh họa"
                  className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 text-center text-lg"
                />
                <input
                  type="text"
                  required
                  value={card.word}
                  onChange={(e) => updateCard(idx, { word: e.target.value })}
                  placeholder="Từ tiếng Anh"
                  className="col-span-5 sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-black text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  required
                  value={card.meaningVi}
                  onChange={(e) =>
                    updateCard(idx, { meaningVi: e.target.value })
                  }
                  placeholder="Nghĩa tiếng Việt"
                  className="col-span-5 sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={card.exampleEn}
                  onChange={(e) =>
                    updateCard(idx, { exampleEn: e.target.value })
                  }
                  placeholder="Câu ví dụ tiếng Anh"
                  className="col-span-6 sm:col-span-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                />
                <input
                  type="text"
                  value={card.exampleVi}
                  onChange={(e) =>
                    updateCard(idx, { exampleVi: e.target.value })
                  }
                  placeholder="Dịch câu tiếng Việt"
                  className="col-span-5 sm:col-span-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                />
                <button
                  type="button"
                  disabled={vocabCards.length <= 2}
                  onClick={() => removeCard(idx)}
                  aria-label="Xóa thẻ từ"
                  className="col-span-1 flex items-center justify-center rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={publishing}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3 text-sm sm:text-base font-black text-white hover:bg-emerald-600 disabled:opacity-60 active:translate-y-0.5 cursor-pointer"
        >
          {publishing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          <span>
            {publishing
              ? "Đang xuất bản..."
              : "Xuất bản bài học ngay lên website"}
          </span>
        </button>
      </form>

      {/* Published CMS Lessons List */}
      <section className="rounded-3xl border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            Bài học mở rộng đã tạo trong CMS ({lessons.length})
          </h2>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            + 45 bài học nền tảng chuẩn giọng đọc (15 bài / mỗi độ tuổi)
          </span>
        </div>

        {loadingList ? (
          <p className="text-sm font-bold text-slate-400 py-6 text-center">
            Đang tải danh sách bài học...
          </p>
        ) : lessons.length === 0 ? (
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 py-6 text-center">
            Chưa có bài học CMS nào. Hãy thử nhập một chủ đề phía trên rồi bấm{" "}
            <strong>AI soạn nháp ✨</strong> để xuất bản bài học mới ngay nhé!
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {lessons.map((item) => {
              const stageInfo = KID_STAGE_META[item.stage];
              const busy = busyId === item.id;
              return (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 dark:bg-slate-800 text-2xl">
                      {item.iconEmoji}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-black text-slate-900 dark:text-white truncate">
                          {item.title}
                        </p>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${stageInfo.badgeClass}`}
                        >
                          {stageInfo.emoji} {stageInfo.shortLabel}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                            item.isPublished
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {item.isPublished ? "Đang hiển thị" : "Đang ẩn"}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {item.vocabCards.length} từ vựng •{" "}
                        {new Date(item.createdAt).toLocaleString("vi-VN")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/bai-hoc/${item.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 dark:bg-sky-950 px-3 py-1.5 text-xs font-black text-sky-700 dark:text-sky-300"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Xem
                    </Link>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleTogglePublished(item)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-black text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                    >
                      {item.isPublished ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Ẩn
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Hiện
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteLesson(item)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-black text-rose-700 dark:text-rose-300 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
