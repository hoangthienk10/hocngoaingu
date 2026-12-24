"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Headphones,
  Layers,
  Repeat,
  ShieldCheck,
  Sparkles,
  Tag,
  Target,
} from "lucide-react";
import { AudioTranscriptPlayer } from "@/components/AudioTranscriptPlayer";
import { useStudyStore } from "@/hooks/use-study-store";
import type { LearningTrack, Lesson } from "@/types/study";

interface LandingPageProps {
  tracks: LearningTrack[];
  previewLessons: Lesson[];
  sampleAudioLesson: Lesson;
}

const THREE_STEPS = [
  {
    step: "01",
    title: "Chẩn đoán trình độ",
    description:
      "Bài test ngắn 3 phút ước lượng khung CEFR (A1–C1), chỉ rõ kỹ năng mạnh/yếu và gợi ý đúng lộ trình.",
    icon: Target,
    accent:
      "bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400",
  },
  {
    step: "02",
    title: "Luyện ngữ cảnh thực tế",
    description:
      "Nghe-đọc hội thoại đồng bộ tốc độ 0.8x/1.0x, chạm tra từ ngay trên câu và làm bài tập Active Recall.",
    icon: Headphones,
    accent:
      "bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400",
  },
  {
    step: "03",
    title: "Nhớ lâu bằng SRS",
    description:
      "Từ vựng đã lưu và các câu từng làm sai tự động chảy về kho ôn tập Flashcard theo mức Nhớ / Mơ hồ / Quên.",
    icon: Repeat,
    accent:
      "bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400",
  },
];

export function LandingPage({
  tracks,
  previewLessons,
  sampleAudioLesson,
}: LandingPageProps) {
  const { state, isReady } = useStudyStore();

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-14 sm:space-y-16">
      {/* 1. HERO SECTION (1 positioning sentence + 2 primary CTAs) */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-12 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-indigo-200/50 dark:bg-indigo-600/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-200/40 dark:bg-emerald-600/10 blur-3xl"
        />

        <div className="relative max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-800 bg-indigo-50/90 dark:bg-indigo-950/70 px-3.5 py-1 text-xs sm:text-sm font-semibold text-indigo-700 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Học thử ngay ở Guest Mode • Không bắt buộc đăng nhập</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
            Tự học tiếng Anh giao tiếp &amp; công sở{" "}
            <span className="bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
              theo ngữ cảnh thực tế, nhớ lâu không học vẹt.
            </span>
          </h1>

          {/* Two Primary CTAs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <Link
              href="/placement-test"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-sm shadow-indigo-200 dark:shadow-none hover:bg-indigo-700 transition-colors"
            >
              <Target className="h-5 w-5" />
              <span>Làm test 3 phút</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href={`/lessons/${sampleAudioLesson.slug}`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-6 py-3.5 text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>Học thử miễn phí</span>
            </Link>
          </div>

          {isReady && state.placementResult && (
            <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/50 px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>
                Trình độ ước lượng của bạn:{" "}
                <strong>{state.placementResult.estimatedCefr}</strong>
              </span>
              <Link
                href="/dashboard"
                className="underline underline-offset-4 hover:text-emerald-950 dark:hover:text-white ml-1"
              >
                Mở bảng tiến độ →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 2. THREE STEPS: Chẩn đoán -> Luyện ngữ cảnh -> Nhớ lâu */}
      <section className="space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Quy trình tự học khoa học
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            3 bước khép kín cho mỗi 10 phút mỗi ngày
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {THREE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-sm font-extrabold text-slate-300 dark:text-slate-700">
                    {item.step}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. PREVIEW 2-3 CHỦ ĐỀ + 1 AUDIO NGHE THỬ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Topic / Lesson Preview Cards */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Xem trước nội dung
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                Chủ đề thực tế dùng được ngay
              </h2>
            </div>
            <Link
              href="/lessons"
              className="text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              Tất cả bài học →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {previewLessons.slice(0, 3).map((lesson) => (
              <Link
                key={lesson.slug}
                href={`/lessons/${lesson.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-300 dark:hover:border-indigo-600 transition-all shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      {lesson.level} • {lesson.topic}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      {lesson.durationMinutes} phút
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {lesson.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {lesson.objective}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <span>{lesson.isFreePreview ? "Học thử miễn phí" : "Xem chi tiết"}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}

            {/* Roadmap Quick Link Card */}
            <Link
              href="/roadmap"
              className="group flex flex-col justify-between rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-5 hover:border-indigo-400 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400">
                  <Compass className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {tracks.length} lộ trình theo mục tiêu
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Đi theo thứ tự bài bản từ Nền tảng A2 tới Giao tiếp công sở
                  B1.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                Xem tất cả lộ trình <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </div>

        {/* Right: 1 Interactive Sample Audio Preview */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <Headphones className="h-3.5 w-3.5" />
                Audio nghe thử • {sampleAudioLesson.level}
              </span>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                {sampleAudioLesson.title}
              </h3>
            </div>
          </div>

          <AudioTranscriptPlayer
            audioSrc={sampleAudioLesson.audio.src}
            fallbackLabel={sampleAudioLesson.audio.fallbackLabel}
            transcript={sampleAudioLesson.transcript}
            compact
          />

          <Link
            href={`/lessons/${sampleAudioLesson.slug}`}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 dark:hover:bg-indigo-700 transition-colors"
          >
            <Layers className="h-4 w-4" />
            Mở toàn bộ bài học + Click tra từ
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 4. TRANSPARENCY BLOCK vs PROMO / PRICING BLOCK (Clearly separated!) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editorial & Method Transparency Block */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Minh bạch phương pháp &amp; nội dung học thuật</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Nội dung học tập tách bạch hoàn toàn với khu vực ưu đãi
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Mỗi bài học được biên soạn theo chuẩn CEFR từ tình huống công việc
            và đời sống thật, kết hợp Input dễ hiểu (Comprehensible Input),
            Active Recall và Lặp lại ngắt quãng (SRS). Lộ trình đề xuất chỉ dựa
            trên kết quả chẩn đoán của bạn — không bị chi phối bởi tài trợ hay
            quảng cáo.
          </p>
          <div className="pt-1">
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Đọc quy chuẩn biên soạn &amp; nguyên tắc tách bạch đối tác
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Separated Freemium / Offers Area */}
        <aside
          aria-label="Khu vực gói học và ưu đãi"
          className="lg:col-span-5 rounded-3xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/20 p-6 sm:p-8 flex flex-col justify-between space-y-5"
        >
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-900/60 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
              <Tag className="h-3.5 w-3.5" />
              <span>Khu vực gói học &amp; ưu đãi (Tách biệt)</span>
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Mô hình Freemium minh bạch
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Miễn phí trọn đời cho bài test trình độ 3 phút, bài học mẫu, sổ
              tay từ vựng và ôn tập SRS cơ bản. Chỉ nâng cấp Pro khi bạn cần mở
              toàn bộ kho bài chuyên sâu và đồng bộ đám mây.
            </p>
          </div>
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 dark:bg-white px-5 py-3 text-sm font-bold text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
          >
            Xem bảng gói Freemium minh bạch
            <ArrowRight className="h-4 w-4" />
          </Link>
        </aside>
      </section>
    </div>
  );
}
