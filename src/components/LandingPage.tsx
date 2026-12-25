"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Headphones,
  Layers,
  Repeat,
  ShieldCheck,
  Sparkles,
  Tag,
  Target,
  Trophy,
  Users,
} from "lucide-react";
import { AudioTranscriptPlayer } from "@/components/AudioTranscriptPlayer";
import { DailyQuickCheckCard } from "@/components/DailyQuickCheckCard";
import { useAuth } from "@/context/AuthContext";
import { useStudyStore } from "@/hooks/use-study-store";
import { AUDIENCE_META, type AudienceGroup } from "@/types/user";
import type { LearningTrack, Lesson } from "@/types/study";

interface LandingPageProps {
  tracks: LearningTrack[];
  previewLessons: Lesson[];
  sampleAudioLesson: Lesson;
}

const AUDIENCE_LIST: AudienceGroup[] = [
  "primary",
  "middle",
  "high",
  "university",
  "working",
];

const THREE_STEPS = [
  {
    step: "01",
    title: "Chẩn đoán chuẩn CEFR",
    description:
      "Test đầu vào 3 phút xác định bậc A1–C1, phân tích ưu/nhược điểm từng kỹ năng và đề xuất chương trình riêng theo đối tượng.",
    icon: Target,
    accent:
      "bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400",
  },
  {
    step: "02",
    title: "Học ngữ cảnh & Vượt ải",
    description:
      "Nghe-đọc đồng bộ 0.8x/1.0x, chạm tra từ ngay trên câu và vượt bài kiểm tra ≥ 70% để mở khóa bài tiếp theo.",
    icon: Headphones,
    accent:
      "bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400",
  },
  {
    step: "03",
    title: "Ôn nhanh mỗi ngày & Cộng đồng",
    description:
      "Kiểm tra nhanh bài cũ khi đăng nhập, ôn Flashcard SRS, kết bạn chat tiếng Anh và đua top bảng xếp hạng tuyên dương.",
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
  const { user } = useAuth();
  const { state, isReady, metrics } = useStudyStore();

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-12 sm:space-y-14">
      {/* Daily Quick Check reminder right at the top for logged-in learners */}
      {user && <DailyQuickCheckCard lessons={previewLessons} />}

      {/* 1. HERO SECTION */}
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
            <span>
              5 chương trình riêng (Tiểu học → Người đi làm) • Chuẩn CEFR A1–C1
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
            Tự học tiếng Anh đúng trình độ{" "}
            <span className="bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
              theo lộ trình riêng, vượt bài chắc kiến thức và đồng hành cùng cộng đồng.
            </span>
          </h1>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <Link
              href="/placement-test"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors"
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
                CEFR hiện tại:{" "}
                <strong>{metrics.cefrProgress.currentCefr}</strong> (
                {metrics.cefrProgress.currentScore}/1000 điểm)
              </span>
              <Link
                href="/dashboard"
                className="underline underline-offset-4 ml-1"
              >
                Xem tiến độ →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 2. 5 PROGRAMS BY AUDIENCE GROUP */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Chương trình thiết kế riêng theo độ tuổi &amp; mục tiêu
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5">
              5 lộ trình từ Tiểu học đến Người đi làm
            </h2>
          </div>
          <Link
            href="/roadmap"
            className="text-xs sm:text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Xem tất cả {tracks.length} lộ trình →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {AUDIENCE_LIST.map((group) => {
            const info = AUDIENCE_META[group];
            return (
              <Link
                key={group}
                href={`/roadmap/${info.trackSlug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-indigo-400 dark:hover:border-indigo-500 transition-all shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                      <GraduationCap className="h-4 w-4" />
                    </span>
                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      {info.cefrRange}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                    {info.shortLabel}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">
                    {info.description}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  Vào lộ trình <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. THREE STEPS */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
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
      </section>

      {/* 4. PREVIEW LESSONS + SAMPLE AUDIO */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Học thử bài mẫu tiêu biểu
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                Trải nghiệm ngay từ cơ bản đến nâng cao
              </h2>
            </div>
            <Link
              href="/lessons"
              className="text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              Tất cả {previewLessons.length} bài →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {previewLessons
              .filter((l) => l.isFreePreview)
              .slice(0, 4)
              .map((lesson) => (
                <Link
                  key={lesson.slug}
                  href={`/lessons/${lesson.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-300 dark:hover:border-indigo-600 transition-all shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                        {lesson.level} • {lesson.topic}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        {lesson.durationMinutes}p
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {lesson.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {lesson.objective}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    <span>Học thử miễn phí</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              ))}
          </div>
        </div>

        {/* Sample Audio Preview */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Headphones className="h-3.5 w-3.5" />
              Audio nghe thử • {sampleAudioLesson.level}
            </span>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
              {sampleAudioLesson.title}
            </h3>
          </div>

          <AudioTranscriptPlayer
            audioSrc={sampleAudioLesson.audio.src}
            fallbackLabel={sampleAudioLesson.audio.fallbackLabel}
            transcript={sampleAudioLesson.transcript}
            compact
          />

          <Link
            href={`/lessons/${sampleAudioLesson.slug}`}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:opacity-90 transition-opacity"
          >
            <Layers className="h-4 w-4" />
            Mở bài học &amp; làm kiểm tra vượt bài
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 5. COMMUNITY & LEADERBOARD HIGHLIGHT */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Link
          href="/community"
          className="group rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex items-start justify-between gap-4 hover:border-indigo-400 transition-colors"
        >
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <Users className="h-3.5 w-3.5" />
              Kết bạn • Chat • Chia sẻ bài đăng
            </span>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
              Cộng đồng học viên &amp; Phòng Chat tiếng Anh
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Kết bạn với học viên cùng mục tiêu, chia sẻ bài đăng trên trang cá
              nhân và luyện trò chuyện tiếng Anh mỗi ngày.
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-indigo-500 shrink-0 mt-1" />
        </Link>

        <Link
          href="/leaderboard"
          className="group rounded-3xl border border-amber-200/90 dark:border-amber-800/70 bg-gradient-to-br from-amber-50/70 to-white dark:from-amber-950/25 dark:to-slate-900 p-6 flex items-start justify-between gap-4 hover:border-amber-400 transition-colors"
        >
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-900/60 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              Bảng vàng thành tích &amp; Tuyên dương
            </span>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400">
              Bảng xếp hạng &amp; Vinh danh học viên tiêu biểu
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Theo dõi thứ hạng XP, Streak theo từng nhóm đối tượng và gửi lời
              chúc mừng tới các học viên bứt phá bậc CEFR.
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-amber-500 shrink-0 mt-1" />
        </Link>
      </section>

      {/* 6. TRANSPARENCY vs SEPARATED OFFERS AREA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Minh bạch phương pháp &amp; nội dung học thuật</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Nội dung học tập tách bạch hoàn toàn với khu vực ưu đãi
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Mỗi bài học được biên soạn theo chuẩn CEFR từ tình huống thật, kết
            hợp Active Recall và Lặp lại ngắt quãng (SRS). Lộ trình đề xuất hoàn
            toàn dựa trên kết quả chẩn đoán của học viên.
          </p>
          <Link
            href="/about"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Đọc quy chuẩn biên soạn &amp; nguyên tắc tách bạch đối tác
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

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
              Miễn phí bài test CEFR, học thử theo đối tượng, bài kiểm tra nhanh
              hàng ngày và cộng đồng học viên.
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
