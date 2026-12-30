"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Gift,
  GraduationCap,
  Headphones,
  Heart,
  Lock,
  Megaphone,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  UserPlus,
  Users,
  Volume2,
  Wand2,
  X,
} from "lucide-react";
import { FacebookCommunitySection } from "@/components/FacebookCommunityButton";
import { KidVocabVisual } from "@/components/KidVocabVisual";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import {
  prefetchTtsBatch,
  speakBilingual,
  speakEnglish,
  speakVietnamese,
} from "@/lib/speech";
import {
  readGuestTrialState,
  TRIAL_LESSON_BY_STAGE,
  type GuestTrialState,
} from "@/lib/trial-access";
import {
  KID_STAGE_META,
  MASCOT_META,
  toKidLessonSummary,
  type KidLesson,
  type KidLessonSummary,
  type KidStage,
} from "@/types/kids";

interface KidsHomeClientProps {
  baseLessons: KidLessonSummary[];
}

const LESSONS_PER_PAGE = 12;

const AGE_GROUPS: KidStage[] = ["preschool", "primary_1_2", "primary_3_5"];

const SOUND_SPOTLIGHT_SAMPLES = [
  {
    word: "Apple",
    vi: "Quả táo",
    emoji: "🍎",
    bg: "bg-rose-50 border-rose-200 text-rose-900",
  },
  {
    word: "Dog",
    vi: "Chú chó con",
    emoji: "🐶",
    bg: "bg-amber-50 border-amber-200 text-amber-900",
  },
  {
    word: "Rainbow",
    vi: "Cầu vồng",
    emoji: "🌈",
    bg: "bg-sky-50 border-sky-200 text-sky-900",
  },
  {
    word: "Star",
    vi: "Ngôi sao",
    emoji: "⭐",
    bg: "bg-emerald-50 border-emerald-200 text-emerald-900",
  },
];

const AGE_PROGRAM_HIGHLIGHTS: Record<
  KidStage,
  {
    focus: string;
    points: string[];
    accent: string;
  }
> = {
  preschool: {
    focus: "Nghe — Nhìn hình lớn — Bắt chước âm chuẩn",
    points: [
      "Mỗi khung hình đúng 1 từ vựng — 1 hình minh họa cỡ lớn, không gây rối mắt",
      "Giọng nữ / trẻ em hướng dẫn tự động bằng tiếng Việt, bé chưa biết chữ vẫn tự học được",
      "Chủ đề gần gũi: Màu sắc cầu vồng, Con vật đáng yêu, Trái cây ngọt ngào",
    ],
    accent:
      "border-amber-200 dark:border-amber-900/70 bg-gradient-to-b from-amber-50/80 to-white dark:from-amber-950/30 dark:to-slate-900",
  },
  primary_1_2: {
    focus: "Từ vựng nền tảng — Truyện kể song ngữ — Nghe chọn hình",
    points: [
      "Làm quen phát âm chuẩn, nhận diện mặt chữ và nghĩa tiếng Việt song song",
      "Truyện kể tương tác Anh – Việt giúp bé hiểu ngay cách dùng từ trong ngữ cảnh",
      "Chủ đề sát lớp 1–2: Gia đình yêu thương, Đồ dùng học tập, Hình khối vui nhộn",
    ],
    accent:
      "border-sky-200 dark:border-sky-900/70 bg-gradient-to-b from-sky-50/80 to-white dark:from-sky-950/30 dark:to-slate-900",
  },
  primary_3_5: {
    focus: "Mẫu câu giao tiếp — Phát âm IPA — Thử thách săn sao",
    points: [
      "Rèn phát âm chuẩn kèm phiên âm IPA và đọc câu hoàn chỉnh tự nhiên",
      "Luyện nghe hiểu, điền câu và kể chuyện song ngữ nâng cao vốn từ",
      "Chủ đề phong phú: Thời tiết & Bốn mùa, Một ngày năng động, Nghề nghiệp mơ ước",
    ],
    accent:
      "border-emerald-200 dark:border-emerald-900/70 bg-gradient-to-b from-emerald-50/80 to-white dark:from-emerald-950/30 dark:to-slate-900",
  },
};

const LESSON_THEME_STYLES: Record<
  KidLesson["themeColor"],
  { card: string; badge: string; btn: string }
> = {
  rose: {
    card: "border-rose-200 dark:border-slate-700 hover:border-rose-400 bg-white dark:bg-slate-900",
    badge: "bg-rose-100 text-rose-700",
    btn: "bg-rose-500 border-rose-700 hover:bg-rose-600",
  },
  amber: {
    card: "border-amber-200 dark:border-slate-700 hover:border-amber-400 bg-white dark:bg-slate-900",
    badge: "bg-amber-100 text-amber-800",
    btn: "bg-amber-500 border-amber-700 hover:bg-amber-600",
  },
  sky: {
    card: "border-sky-200 dark:border-slate-700 hover:border-sky-400 bg-white dark:bg-slate-900",
    badge: "bg-sky-100 text-sky-800",
    btn: "bg-sky-500 border-sky-700 hover:bg-sky-600",
  },
  emerald: {
    card: "border-emerald-200 dark:border-slate-700 hover:border-emerald-400 bg-white dark:bg-slate-900",
    badge: "bg-emerald-100 text-emerald-800",
    btn: "bg-emerald-500 border-emerald-700 hover:bg-emerald-600",
  },
  violet: {
    card: "border-violet-200 dark:border-slate-700 hover:border-violet-400 bg-white dark:bg-slate-900",
    badge: "bg-violet-100 text-violet-800",
    btn: "bg-violet-500 border-violet-700 hover:bg-violet-600",
  },
  orange: {
    card: "border-orange-200 dark:border-slate-700 hover:border-orange-400 bg-white dark:bg-slate-900",
    badge: "bg-orange-100 text-orange-800",
    btn: "bg-orange-500 border-orange-700 hover:bg-orange-600",
  },
};

export function KidsHomeClient({ baseLessons }: KidsHomeClientProps) {
  const { account, isAuthReady } = useKidsAuth();
  const { progress, isReady } = useKidsProgress();

  // Guest trial selector (pick age group to try 1 sample lesson)
  const [trialAge, setTrialAge] = useState<KidStage>("preschool");
  const [guestTrial, setGuestTrial] = useState<GuestTrialState>({
    startedSlug: null,
    completedSlug: null,
    completedAt: null,
  });

  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [speakingSpotlight, setSpeakingSpotlight] = useState(false);

  // Learner catalog filter, search, and pagination (for 100+ lessons per age)
  const [selectedChapter, setSelectedChapter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Admin inventory quick search across 300 lessons
  const [adminSearch, setAdminSearch] = useState("");

  useEffect(() => {
    setGuestTrial(readGuestTrialState());
    const syncTrial = () => setGuestTrial(readGuestTrialState());
    window.addEventListener("focus", syncTrial);
    window.addEventListener("storage", syncTrial);
    // Pre-warm the 4 homepage spotlight words so tapping them plays instantaneously (0ms)
    prefetchTtsBatch(
      SOUND_SPOTLIGHT_SAMPLES.flatMap((item) => [
        { text: item.word, lang: "en" as const, rate: 0.78 },
        { text: item.vi, lang: "vi" as const },
      ])
    );
    return () => {
      window.removeEventListener("focus", syncTrial);
      window.removeEventListener("storage", syncTrial);
    };
  }, []);

  const isLoggedIn = isAuthReady && Boolean(account);
  const isAdmin = isAuthReady && account?.role === "admin";
  const accountStage: KidStage = account?.stage ?? "preschool";
  const accountStageMeta = KID_STAGE_META[accountStage];
  const mascot = account ? MASCOT_META[account.mascot] : MASCOT_META.bunny;

  const allLessons = useMemo<KidLessonSummary[]>(
    () => [
      ...(isReady ? progress.aiLessons.map(toKidLessonSummary) : []),
      ...baseLessons,
    ],
    [baseLessons, isReady, progress.aiLessons]
  );

  // STRICT AGE ISOLATION: Logged-in kids ONLY see lessons of their own exact age group
  const myAgeLessons = useMemo(
    () => allLessons.filter((l) => l.stage === accountStage),
    [accountStage, allLessons]
  );

  // Unique chapters in curriculum order for this child's age group
  const myChapters = useMemo(() => {
    const counts = new Map<string, { total: number; done: number }>();
    for (const lesson of myAgeLessons) {
      const key = lesson.topic || "Khám phá";
      const cur = counts.get(key) ?? { total: 0, done: 0 };
      cur.total += 1;
      if (progress.completedSlugs.includes(lesson.slug)) {
        cur.done += 1;
      }
      counts.set(key, cur);
    }
    return Array.from(counts.entries()).map(([name, stat]) => ({
      name,
      total: stat.total,
      done: stat.done,
    }));
  }, [myAgeLessons, progress.completedSlugs]);

  const filteredMyAgeLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myAgeLessons.filter((lesson) => {
      if (selectedChapter !== "ALL" && lesson.topic !== selectedChapter) {
        return false;
      }
      if (!q) return true;
      return (
        lesson.title.toLowerCase().includes(q) ||
        lesson.englishTitle.toLowerCase().includes(q) ||
        lesson.topic.toLowerCase().includes(q)
      );
    });
  }, [myAgeLessons, searchQuery, selectedChapter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMyAgeLessons.length / LESSONS_PER_PAGE)
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedMyAgeLessons = useMemo(() => {
    const start = (safeCurrentPage - 1) * LESSONS_PER_PAGE;
    return filteredMyAgeLessons.slice(start, start + LESSONS_PER_PAGE);
  }, [filteredMyAgeLessons, safeCurrentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedChapter, searchQuery, accountStage]);

  const myBaseAgeLessons = useMemo(
    () => baseLessons.filter((l) => l.stage === accountStage),
    [accountStage, baseLessons]
  );

  const completedMyBaseCount = useMemo(
    () =>
      myBaseAgeLessons.filter((l) => progress.completedSlugs.includes(l.slug))
        .length,
    [myBaseAgeLessons, progress.completedSlugs]
  );

  const nextRecommendedLesson = useMemo(() => {
    const unfinished = myAgeLessons.find(
      (l) => !progress.completedSlugs.includes(l.slug)
    );
    return unfinished ?? myAgeLessons[0] ?? baseLessons[0];
  }, [baseLessons, myAgeLessons, progress.completedSlugs]);

  // Designated 1 free trial lesson for the selected guest age group
  const selectedTrialLesson = useMemo(() => {
    const slug = TRIAL_LESSON_BY_STAGE[trialAge];
    return (
      baseLessons.find((l) => l.slug === slug) ??
      baseLessons.find((l) => l.stage === trialAge) ??
      baseLessons[0]
    );
  }, [baseLessons, trialAge]);

  const lockedPreviewLessonsForTrialAge = useMemo(
    () =>
      baseLessons.filter(
        (l) => l.stage === trialAge && l.slug !== selectedTrialLesson?.slug
      ),
    [baseLessons, selectedTrialLesson?.slug, trialAge]
  );

  const trialCompleted = Boolean(guestTrial.completedSlug);
  const spotlightItem = SOUND_SPOTLIGHT_SAMPLES[spotlightIdx];

  const handlePlayHeroIntro = () => {
    const intro = isLoggedIn && account
      ? `Chào bé ${account.childName}! Hôm nay cô Thỏ rất vui được đồng hành cùng bé trong chương trình tiếng Anh độ tuổi ${accountStageMeta.ageRange}. Bé hãy chọn một bài học bên dưới để bắt đầu nhé!`
      : "Xin chào ba mẹ và các bé yêu! Chào mừng đến với Tiếng anh cho bé — chương trình học tiếng Anh cá thể hóa theo từng độ tuổi từ 3 đến 10 tuổi. Mỗi bài học đều có cô Thỏ tự động hướng dẫn bằng giọng tiếng Việt thật dễ thương!";
    speakVietnamese(intro);
  };

  // ====================================================================
  // ADMIN OPERATIONS MODE ON HOMEPAGE (ZERO STUDENT LEARNING UI!)
  // ====================================================================
  if (isAdmin && account) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Admin Operations Console Hero */}
        <section className="rounded-[2rem] border-2 border-violet-200 dark:border-violet-900 bg-gradient-to-br from-violet-50 via-white to-sky-50 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/50 p-6 sm:p-9 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 dark:bg-violet-950 border border-violet-200 dark:border-violet-800 px-3.5 py-1 text-xs font-black text-violet-700 dark:text-violet-300">
                <Shield className="h-3.5 w-3.5" />
                Chế độ Quản trị viên • {account.childName}
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white leading-tight">
                Điều hành hệ thống &amp; Quản trị nội dung
              </h1>
              <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300 max-w-2xl">
                Tài khoản Quản trị được tách riêng hoàn toàn khỏi giao diện học
                tập của học viên để tập trung quản lý người đăng ký, biên tập
                kho bài học theo độ tuổi và phát thông báo toàn hệ thống.
              </p>
            </div>

            <Link
              href="/admin"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-violet-600 border-b-4 border-violet-800 px-6 py-3.5 text-sm sm:text-base font-black text-white hover:bg-violet-700 active:translate-y-0.5 transition-all"
            >
              <Shield className="h-5 w-5" />
              <span>Mở Trung tâm Quản trị</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* 3 Quick Operational Modules */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/admin?tab=users"
              className="group rounded-3xl border-2 border-sky-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-sky-400 transition-all shadow-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
                  <Users className="h-5 w-5" />
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
              </div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                Quản lý Tài khoản
              </h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Xem danh sách đăng ký, nâng cấp gói Pro/VIP, khóa/mở khóa, phân
                quyền và xuất báo cáo CSV.
              </p>
            </Link>

            <Link
              href="/admin?tab=lessons"
              className="group rounded-3xl border-2 border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-emerald-400 transition-all shadow-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                  <BookOpenCheck className="h-5 w-5" />
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
              </div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                Quản lý Bài học (CMS)
              </h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Dùng Gemini AI soạn nháp, biên tập và xuất bản bài học mới trực
                tiếp theo từng độ tuổi ({baseLessons.length} bài đang hoạt động).
              </p>
            </Link>

            <Link
              href="/admin?tab=announcements"
              className="group rounded-3xl border-2 border-violet-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-violet-400 transition-all shadow-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400">
                  <Megaphone className="h-5 w-5" />
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
              </div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                Băng rôn Thông báo
              </h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Soạn, xem trước và phát dải băng rôn thông báo chạy chữ trên đầu
                website tới đúng nhóm đối tượng.
              </p>
            </Link>
          </div>
        </section>

        {/* Content Inventory Oversight by Age Group (Inspection & Preview Only) */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                Kiểm duyệt kho nội dung đang hiển thị ({baseLessons.length} bài)
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                Tổng quan danh mục bài học theo 3 độ tuổi — gõ từ khóa để tìm
                nhanh hoặc bấm Xem để kiểm tra nội dung &amp; giọng đọc.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Tìm nhanh bài học..."
                  className="w-52 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-8 py-2 text-xs font-bold text-slate-800 dark:text-white focus:border-violet-400 focus:outline-none"
                />
                {adminSearch && (
                  <button
                    type="button"
                    aria-label="Xóa tìm kiếm"
                    onClick={() => setAdminSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <Link
                href="/admin?tab=lessons"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-4 py-2.5 text-xs sm:text-sm font-black text-white hover:bg-emerald-600"
              >
                <BookOpenCheck className="h-4 w-4" />
                <span>Thêm bài học mới</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {AGE_GROUPS.map((stageKey) => {
              const meta = KID_STAGE_META[stageKey];
              const q = adminSearch.trim().toLowerCase();
              const allStageItems = baseLessons.filter(
                (l) => l.stage === stageKey
              );
              const stageItems = q
                ? allStageItems.filter(
                    (l) =>
                      l.title.toLowerCase().includes(q) ||
                      l.englishTitle.toLowerCase().includes(q) ||
                      l.topic.toLowerCase().includes(q)
                  )
                : allStageItems;
              return (
                <div
                  key={stageKey}
                  className="rounded-3xl border-2 border-amber-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-sm font-black text-slate-900 dark:text-white">
                      {meta.emoji} {meta.label}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${meta.badgeClass}`}
                    >
                      {q
                        ? `${stageItems.length}/${allStageItems.length} bài`
                        : `${allStageItems.length} bài`}
                    </span>
                  </div>

                  <ul className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {stageItems.map((lesson, idx) => (
                      <li
                        key={lesson.slug}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-base shrink-0">
                            {lesson.iconEmoji}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 dark:text-slate-200 truncate">
                              {idx + 1}. {lesson.title}
                            </p>
                            <p className="text-[10px] font-semibold text-slate-400 truncate">
                              {lesson.topic}
                            </p>
                          </div>
                        </div>
                        <Link
                          href={`/bai-hoc/${lesson.slug}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-black text-sky-700 dark:text-sky-400 hover:bg-sky-50"
                        >
                          <span>Xem</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </li>
                    ))}
                    {stageItems.length === 0 && (
                      <li className="py-6 text-center text-xs font-bold text-slate-400">
                        Không tìm thấy bài phù hợp.
                      </li>
                    )}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <FacebookCommunitySection />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-7 sm:py-10 space-y-12">
      {/* ==================================================================== */}
      {/* 1. HERO: PROGRAM INTRODUCTION & GUIDANCE                             */}
      {/* ==================================================================== */}
      <section className="relative overflow-hidden rounded-[2rem] border-2 border-amber-200 dark:border-slate-800 bg-gradient-to-br from-sky-100 via-amber-50 to-rose-100 dark:from-slate-900 dark:via-slate-900 dark:to-sky-950 p-6 sm:p-10 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-white dark:border-slate-700 bg-white/90 dark:bg-slate-800 px-4 py-1.5 text-xs sm:text-sm font-extrabold text-orange-600 dark:text-amber-300 shadow-xs">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>
                  {isLoggedIn && account
                    ? `Chương trình riêng cho ${account.childName} • ${accountStageMeta.emoji} ${accountStageMeta.label}`
                    : "Chương trình Tiếng Anh chuẩn độ tuổi 3 – 10 tuổi"}
                </span>
              </div>

              <button
                type="button"
                onClick={handlePlayHeroIntro}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-white/90 dark:bg-slate-800 px-3.5 py-1.5 text-xs font-black text-amber-800 dark:text-amber-300 hover:bg-amber-50 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                🇻🇳 Nghe cô Thỏ giới thiệu
              </button>
            </div>

            {isLoggedIn && account ? (
              <>
                <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.15]">
                  Chào mừng bé{" "}
                  <span className="text-sky-600 dark:text-sky-400">
                    {account.childName}
                  </span>{" "}
                  quay lại học vui! {mascot.emoji}
                </h1>
                <p className="text-sm sm:text-lg font-semibold text-slate-700 dark:text-slate-300 leading-relaxed max-w-2xl">
                  Tất cả bài học bên dưới đều được cá thể hóa{" "}
                  <strong>riêng cho độ tuổi {accountStageMeta.ageRange}</strong>.
                  Ngay khi bé mở bài, Cô Thỏ sẽ tự động cất giọng hướng dẫn từng
                  bước một!
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  {nextRecommendedLesson && (
                    <Link
                      href={`/bai-hoc/${nextRecommendedLesson.slug}`}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3.5 text-base font-black text-white shadow-sm hover:bg-emerald-600 active:translate-y-0.5 transition-all"
                    >
                      <span>🚀 Học tiếp: {nextRecommendedLesson.title}</span>
                      <ArrowRight className="h-5 w-5 shrink-0" />
                    </Link>
                  )}

                  <Link
                    href="/ai-studio"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-500 border-b-4 border-violet-700 px-6 py-3.5 text-base font-black text-white shadow-sm hover:bg-violet-600 active:translate-y-0.5 transition-all"
                  >
                    <Wand2 className="h-5 w-5" />
                    <span>Tạo bài học AI ✨</span>
                  </Link>
                </div>
              </>
            ) : (
              <>
                <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.15]">
                  Khơi nguồn yêu thích Tiếng Anh cùng{" "}
                  <span className="text-sky-600 dark:text-sky-400">
                    Tiếng anh
                  </span>{" "}
                  <span className="text-orange-500">cho bé!</span>
                </h1>

                <p className="text-sm sm:text-lg font-semibold text-slate-700 dark:text-slate-300 leading-relaxed max-w-2xl">
                  Lộ trình học tiếng Anh được thiết kế riêng cho{" "}
                  <strong>trẻ em Mầm non &amp; Tiểu học Việt Nam</strong>: mỗi
                  khung hình tập trung <strong>1 hình lớn — 1 từ vựng</strong>,
                  phân chia nghiêm ngặt theo đúng độ tuổi và có{" "}
                  <strong>giọng nữ / trẻ em tự động hướng dẫn</strong> ngay khi
                  bé vào bài.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <a
                    href="#hoc-thu"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3.5 text-base font-black text-white shadow-sm hover:bg-emerald-600 active:translate-y-0.5 transition-all"
                  >
                    <Gift className="h-5 w-5" />
                    <span>
                      {trialCompleted
                        ? "Xem kết quả học thử & Mở khóa"
                        : "Học thử miễn phí ngay"}
                    </span>
                    <ArrowRight className="h-5 w-5" />
                  </a>

                  <Link
                    href="/auth/register"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-6 py-3.5 text-base font-black text-white shadow-sm hover:bg-sky-600 active:translate-y-0.5 transition-all"
                  >
                    <UserPlus className="h-5 w-5" />
                    <span>Đăng ký tài khoản miễn phí</span>
                  </Link>
                </div>

                <p className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-400">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    Bé được <strong>học thử 1 bài miễn phí</strong> ngay trên
                    trang chủ. Đăng ký tài khoản để mở toàn bộ kho bài học theo
                    đúng độ tuổi &amp; Xưởng AI!
                  </span>
                </p>
              </>
            )}
          </div>

          {/* Right: 1-Word Interactive Voice Sample Card */}
          <div className="lg:col-span-5 rounded-3xl border-2 border-white dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-5 shadow-md space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl shadow-sm ${mascot.bg}`}
                >
                  {mascot.emoji}
                </div>
                <div>
                  <p className="text-sm font-black text-slate-900 dark:text-white">
                    Nghe thử giọng cô Thỏ đáng yêu!
                  </p>
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Minh họa phương pháp 1 hình — 1 từ ({spotlightIdx + 1}/
                    {SOUND_SPOTLIGHT_SAMPLES.length})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Từ trước"
                  onClick={() =>
                    setSpotlightIdx(
                      (prev) =>
                        (prev - 1 + SOUND_SPOTLIGHT_SAMPLES.length) %
                        SOUND_SPOTLIGHT_SAMPLES.length
                    )
                  }
                  className="rounded-xl border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Từ tiếp theo"
                  onClick={() =>
                    setSpotlightIdx(
                      (prev) => (prev + 1) % SOUND_SPOTLIGHT_SAMPLES.length
                    )
                  }
                  className="rounded-xl border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                speakBilingual(spotlightItem.word, spotlightItem.vi, {
                  enRate: 0.78,
                  onStart: () => setSpeakingSpotlight(true),
                  onEnd: () => setSpeakingSpotlight(false),
                  onError: () => setSpeakingSpotlight(false),
                })
              }
              className={`w-full rounded-3xl border-2 border-b-4 p-6 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99] ${
                spotlightItem.bg
              } ${speakingSpotlight ? "ring-4 ring-sky-300 scale-[1.01]" : ""}`}
            >
              <KidVocabVisual
                word={spotlightItem.word}
                emoji={spotlightItem.emoji}
                label={spotlightItem.vi}
                size="md"
              />
              <span className="text-2xl font-black text-slate-900 mt-1">
                {spotlightItem.word}
              </span>
              <span className="text-base font-extrabold text-orange-700">
                {spotlightItem.vi}
              </span>
            </button>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() =>
                  speakEnglish(spotlightItem.word, { rate: 0.78 })
                }
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-sky-500 border-b-4 border-sky-700 py-2 text-xs font-black text-white hover:bg-sky-600 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Anh
              </button>
              <button
                type="button"
                onClick={() => speakVietnamese(spotlightItem.vi)}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-500 border-b-4 border-amber-700 py-2 text-xs font-black text-white hover:bg-amber-600 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Việt
              </button>
              <button
                type="button"
                onClick={() =>
                  speakBilingual(spotlightItem.word, spotlightItem.vi, {
                    enRate: 0.78,
                  })
                }
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 py-2 text-xs font-black text-white hover:bg-emerald-600 cursor-pointer"
              >
                <Headphones className="h-3.5 w-3.5" />
                Anh-Việt
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* 2A. IF LOGGED IN: STRICT AGE-PERSONALIZED LESSONS FOR THIS CHILD     */}
      {/* ==================================================================== */}
      {isLoggedIn && account && (
        <section id="bai-hoc-cua-be" className="scroll-mt-24 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-black ${accountStageMeta.badgeClass}`}
              >
                {accountStageMeta.emoji} Chương trình cố định cho{" "}
                {accountStageMeta.label}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                Kho bài học riêng của {account.childName} ({myAgeLessons.length}{" "}
                bài)
              </h2>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                Chia thành {myChapters.length} chặng chủ đề chuẩn cho độ tuổi{" "}
                <strong>{accountStageMeta.ageRange}</strong> — tập trung, đúng
                sức và không bị lẫn sang độ tuổi khác.
              </p>
            </div>

            <div className="space-y-1.5 min-w-[230px] rounded-2xl border-2 border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 px-4 py-2.5">
              <div className="flex items-center justify-between gap-3 text-xs sm:text-sm font-black text-emerald-800 dark:text-emerald-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  Tiến độ: {completedMyBaseCount}/{myBaseAgeLessons.length} bài
                </span>
                <span>
                  {myBaseAgeLessons.length > 0
                    ? Math.round(
                        (completedMyBaseCount / myBaseAgeLessons.length) * 100
                      )
                    : 0}
                  %
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-200/70 dark:bg-emerald-900/60">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{
                    width: `${
                      myBaseAgeLessons.length > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (completedMyBaseCount /
                                myBaseAgeLessons.length) *
                                100
                            )
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Search & 10-Chapter Filter Bar */}
          <div className="rounded-3xl border-2 border-amber-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm bài học theo tên hoặc chủ đề (VD: động vật, màu sắc)..."
                  className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-9 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:border-sky-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Xóa từ khóa"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <p className="text-xs sm:text-sm font-extrabold text-slate-500 dark:text-slate-400">
                Tìm thấy{" "}
                <span className="text-sky-600 dark:text-sky-400">
                  {filteredMyAgeLessons.length}
                </span>{" "}
                bài học
                {totalPages > 1
                  ? ` • Trang ${safeCurrentPage}/${totalPages}`
                  : ""}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedChapter("ALL")}
                className={`rounded-full border-2 px-3.5 py-1.5 text-xs font-black transition-all cursor-pointer ${
                  selectedChapter === "ALL"
                    ? "border-sky-500 bg-sky-500 text-white shadow-xs"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-300"
                }`}
              >
                Tất cả ({myAgeLessons.length})
              </button>

              {myChapters.map((chap, idx) => {
                const active = selectedChapter === chap.name;
                return (
                  <button
                    key={chap.name}
                    type="button"
                    onClick={() => setSelectedChapter(chap.name)}
                    className={`rounded-full border-2 px-3.5 py-1.5 text-xs font-black transition-all cursor-pointer ${
                      active
                        ? "border-sky-500 bg-sky-500 text-white shadow-xs"
                        : "border-amber-200/80 dark:border-slate-700 bg-amber-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-300"
                    }`}
                  >
                    <span>
                      {idx + 1}. {chap.name}
                    </span>{" "}
                    <span
                      className={
                        active ? "text-sky-100" : "text-slate-400 dark:text-slate-400"
                      }
                    >
                      ({chap.done}/{chap.total})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {paginatedMyAgeLessons.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
              <p className="text-4xl">🔍</p>
              <p className="text-base font-black text-slate-800 dark:text-white">
                Chưa tìm thấy bài học nào khớp với &ldquo;{searchQuery}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedChapter("ALL");
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2.5 text-sm font-black text-white hover:bg-sky-600 cursor-pointer"
              >
                Xem lại tất cả {myAgeLessons.length} bài học
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {paginatedMyAgeLessons.map((lesson) => {
                const style =
                  LESSON_THEME_STYLES[lesson.themeColor] ??
                  LESSON_THEME_STYLES.sky;
                const stageInfo = KID_STAGE_META[lesson.stage];
                const earnedStars = isReady
                  ? progress.starsByLesson[lesson.slug] ?? 0
                  : 0;

                return (
                  <article
                    key={lesson.slug}
                    className={`flex flex-col justify-between rounded-3xl border-2 p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-md ${style.card}`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-50 dark:bg-slate-800 border-2 border-amber-100 dark:border-slate-700 text-4xl">
                          {lesson.iconEmoji}
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${stageInfo.badgeClass}`}
                          >
                            {stageInfo.emoji} {stageInfo.shortLabel}
                          </span>
                          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 max-w-[165px] truncate">
                            {lesson.topic}
                          </span>
                          {lesson.aiGenerated && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-2.5 py-0.5 text-[10px] font-black text-white">
                              <Sparkles className="h-3 w-3" />
                              Bài học AI
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                          {lesson.englishTitle}
                        </p>
                        <h3 className="text-xl font-black text-slate-900 dark:text-white leading-snug">
                          {lesson.title}
                        </h3>
                        <div className="flex items-center gap-3 pt-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                          <span>{lesson.vocabCount} từ (1 hình/1 từ)</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {lesson.durationMinutes} phút
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between rounded-2xl bg-amber-50/70 dark:bg-slate-800/80 border border-amber-100 dark:border-slate-700 px-3.5 py-2">
                        <span className="text-xs font-extrabold text-amber-800 dark:text-amber-300">
                          {earnedStars > 0
                            ? `Bé đạt ${earnedStars}/3 sao`
                            : "Sẵn sàng học"}
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`h-5 w-5 ${
                                n <= earnedStars
                                  ? "fill-amber-400 text-amber-500"
                                  : "text-slate-300 dark:text-slate-600"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <Link
                      href={`/bai-hoc/${lesson.slug}`}
                      className={`mt-5 w-full inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 px-5 py-3 text-sm font-black text-white active:translate-y-0.5 transition-all ${style.btn}`}
                    >
                      <span>
                        {earnedStars > 0 ? "Ôn lại bài này" : "Vào học ngay"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}

          {/* Clean Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={safeCurrentPage <= 1}
                onClick={() => {
                  setCurrentPage((p) => Math.max(1, p - 1));
                  document
                    .getElementById("bai-hoc-cua-be")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 hover:border-sky-400 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Trang trước</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => {
                      setCurrentPage(pageNum);
                      document
                        .getElementById("bai-hoc-cua-be")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className={`h-9 min-w-[36px] rounded-xl border-2 px-2.5 text-xs sm:text-sm font-black transition-all cursor-pointer ${
                      pageNum === safeCurrentPage
                        ? "border-sky-500 bg-sky-500 text-white shadow-xs"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-300"
                    }`}
                  >
                    {pageNum}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={safeCurrentPage >= totalPages}
                onClick={() => {
                  setCurrentPage((p) => Math.min(totalPages, p + 1));
                  document
                    .getElementById("bai-hoc-cua-be")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 hover:border-sky-400 disabled:opacity-40 cursor-pointer"
              >
                <span>Trang sau</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* ==================================================================== */}
      {/* 2B. PROGRAM GUIDE: 4-STEP KID-FRIENDLY LEARNING METHOD               */}
      {/* ==================================================================== */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 dark:bg-sky-950 px-3.5 py-1 text-xs font-black text-sky-700 dark:text-sky-300">
            <GraduationCap className="h-4 w-4" />
            Phương pháp học chuẩn tâm lý trẻ nhỏ
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Vì sao các bé Mầm non &amp; Tiểu học thích học mỗi ngày?
          </h2>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
            Mỗi bài học ngắn gọn 4–8 phút được dẫn dắt hoàn toàn bằng âm thanh
            đáng yêu và hình ảnh sinh động.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: "01",
              emoji: "🎙️",
              title: "Tự động cất tiếng hướng dẫn",
              desc: "Vừa mở bài học, giọng nữ / trẻ em dịu dàng sẽ tự động chào và chỉ dẫn bé từng bước bằng tiếng Việt.",
              color:
                "border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900",
            },
            {
              step: "02",
              emoji: "🖼️",
              title: "1 hình lớn — 1 từ vựng",
              desc: "Không nhồi nhét nhiều từ trên cùng màn hình để bé tập trung tối đa, ghi nhớ nhanh và không bị nhầm lẫn.",
              color:
                "border-sky-200 dark:border-slate-800 bg-white dark:bg-slate-900",
            },
            {
              step: "03",
              emoji: "🎯",
              title: "Cá thể hóa đúng độ tuổi",
              desc: "Bé 3–5 tuổi, 6–7 tuổi hay 8–10 tuổi chỉ học đúng chương trình độ tuổi mình — không học nhảy hay quá sức.",
              color:
                "border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900",
            },
            {
              step: "04",
              emoji: "⭐",
              title: "Truyện song ngữ & Săn sao",
              desc: "Học xong từ vựng, bé nghe kể chuyện Anh – Việt vui nhộn và chơi mini-game săn 3 sao vàng cùng AI.",
              color:
                "border-violet-200 dark:border-slate-800 bg-white dark:bg-slate-900",
            },
          ].map((item) => (
            <div
              key={item.step}
              className={`rounded-3xl border-2 p-5 space-y-3 shadow-xs ${item.color}`}
            >
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 dark:bg-slate-800 text-2xl">
                  {item.emoji}
                </span>
                <span className="text-xs font-black text-slate-300 dark:text-slate-600">
                  BƯỚC {item.step}
                </span>
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ==================================================================== */}
      {/* 3. CURRICULUM OVERVIEW BY EXACT AGE GROUP (3–5, 6–7, 8–10)           */}
      {/* ==================================================================== */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-950 px-3.5 py-1 text-xs font-black text-amber-800 dark:text-amber-300">
            <BookOpen className="h-4 w-4" />
            Lộ trình tách biệt theo từng độ tuổi
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Bé tuổi nào — Học đúng chương trình tuổi đó
          </h2>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
            Khi đăng ký tài khoản, phụ huynh chọn đúng độ tuổi của bé để hệ
            thống tự động cá thể hóa kho bài học và bài tập AI phù hợp nhất.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {AGE_GROUPS.map((stageKey) => {
            const meta = KID_STAGE_META[stageKey];
            const detail = AGE_PROGRAM_HIGHLIGHTS[stageKey];
            const count = baseLessons.filter((l) => l.stage === stageKey).length;
            const isMyStage = isLoggedIn && account?.stage === stageKey;

            return (
              <div
                key={stageKey}
                className={`rounded-[2rem] border-2 p-6 space-y-4 shadow-xs flex flex-col justify-between ${
                  detail.accent
                } ${isMyStage ? "ring-4 ring-sky-200 dark:ring-sky-900" : ""}`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white dark:bg-slate-800 border border-amber-100 dark:border-slate-700 text-3xl shadow-xs">
                      {meta.emoji}
                    </span>
                    <div className="text-right">
                      <span
                        className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-black ${meta.badgeClass}`}
                      >
                        {meta.ageRange}
                      </span>
                      {isMyStage && (
                        <p className="mt-1 text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                          ✓ Độ tuổi của bé
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-black text-slate-900 dark:text-white">
                      {meta.label}
                    </h3>
                    <p className="mt-1 text-xs font-extrabold text-sky-700 dark:text-sky-400">
                      {detail.focus}
                    </p>
                  </div>

                  <ul className="space-y-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                    {detail.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <Heart className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-xs font-extrabold text-slate-500 dark:text-slate-400">
                  <span>{count} bài học nền tảng + bài AI</span>
                  {!isLoggedIn && (
                    <button
                      type="button"
                      onClick={() => {
                        setTrialAge(stageKey);
                        document
                          .getElementById("hoc-thu")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      Học thử tuổi này →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ==================================================================== */}
      {/* 4. GUEST ONLY: FREE TRIAL SECTION + POST-TRIAL REGISTRATION WALL     */}
      {/* ==================================================================== */}
      {!isLoggedIn && (
        <section
          id="hoc-thu"
          className="scroll-mt-24 rounded-[2rem] border-2 border-emerald-300 dark:border-emerald-900 bg-gradient-to-br from-emerald-50/90 via-white to-sky-50/90 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40 p-6 sm:p-9 shadow-sm space-y-6"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950 px-3.5 py-1 text-xs font-black text-emerald-800 dark:text-emerald-300">
                <Gift className="h-4 w-4" />
                Trải nghiệm miễn phí trước khi đăng ký
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                Góc học thử 1 bài miễn phí cho bé
              </h2>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                Phụ huynh chọn độ tuổi của bé để học thử trọn vẹn 1 bài học mẫu.
                Sau khi kết thúc bài học thử, hãy đăng ký tài khoản miễn phí để
                mở khóa toàn bộ kho bài học &amp; tính năng AI!
              </p>
            </div>

            {!trialCompleted && (
              <div className="flex flex-wrap gap-2">
                {AGE_GROUPS.map((stageKey) => {
                  const meta = KID_STAGE_META[stageKey];
                  const active = trialAge === stageKey;
                  return (
                    <button
                      key={stageKey}
                      type="button"
                      onClick={() => setTrialAge(stageKey)}
                      className={`inline-flex items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
                        active
                          ? "border-emerald-500 bg-emerald-500 text-white shadow-xs"
                          : "border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-emerald-300"
                      }`}
                    >
                      <span>{meta.emoji}</span>
                      <span>{meta.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {trialCompleted ? (
            /* Guest already completed their free trial -> Registration Wall */
            <div className="rounded-3xl border-2 border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 p-6 sm:p-8 text-center space-y-5 shadow-xs">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-100 dark:bg-amber-950 text-4xl">
                🎉
              </div>
              <div className="space-y-2 max-w-xl mx-auto">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950 px-3 py-0.5 text-xs font-black text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đã hoàn thành bài học thử miễn phí
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  Đăng ký tài khoản miễn phí để tiếp tục hành trình cho bé!
                </h3>
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                  Bé đã trải nghiệm xong bài học thử rồi! Phụ huynh chỉ cần tạo
                  tài khoản miễn phí trong 30 giây để mở khóa{" "}
                  <strong>toàn bộ bài học đúng độ tuổi của bé</strong>,{" "}
                  <strong>Xưởng tạo bài học bằng AI</strong> và{" "}
                  <strong>lưu sao vàng mỗi ngày</strong>.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                <Link
                  href="/auth/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-7 py-3.5 text-base font-black text-white hover:bg-sky-600 active:translate-y-0.5 transition-all"
                >
                  <UserPlus className="h-5 w-5" />
                  <span>Đăng ký tài khoản miễn phí ngay</span>
                </Link>
                <Link
                  href="/auth/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-6 py-3.5 text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  Đã có tài khoản? Đăng nhập
                </Link>
              </div>
            </div>
          ) : (
            /* Free Trial Card + Locked Preview of Remaining Lessons */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {selectedTrialLesson && (
                <article className="lg:col-span-6 flex flex-col justify-between rounded-3xl border-2 border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-900 p-6 shadow-md space-y-5">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-50 dark:bg-emerald-950 border-2 border-emerald-200 dark:border-emerald-800 text-4xl">
                        {selectedTrialLesson.iconEmoji}
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-0.5 text-xs font-black text-white">
                          <Gift className="h-3.5 w-3.5" />
                          Học thử miễn phí
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${KID_STAGE_META[selectedTrialLesson.stage].badgeClass}`}
                        >
                          {KID_STAGE_META[selectedTrialLesson.stage].emoji}{" "}
                          {KID_STAGE_META[selectedTrialLesson.stage].label}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                        {selectedTrialLesson.englishTitle}
                      </p>
                      <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                        {selectedTrialLesson.title}
                      </h3>
                      <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                        🐰 {selectedTrialLesson.aiTeacherIntro}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-500 dark:text-slate-400">
                      <span>
                        ✓ {selectedTrialLesson.vocabCount} thẻ 1 hình – 1 từ
                      </span>
                      <span>✓ Truyện kể song ngữ</span>
                      <span>✓ Trò chơi săn sao</span>
                    </div>
                  </div>

                  <Link
                    href={`/bai-hoc/${selectedTrialLesson.slug}`}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-4 text-base font-black text-white hover:bg-emerald-600 active:translate-y-0.5 transition-all"
                  >
                    <span>🚀 Bắt đầu học thử bài này ngay</span>
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                </article>
              )}

              {/* Locked lessons & AI studio preview -> require registration */}
              <div className="lg:col-span-6 flex flex-col justify-between rounded-3xl border-2 border-dashed border-amber-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 p-6 space-y-4">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-700 dark:text-amber-400">
                    <Lock className="h-3.5 w-3.5" />
                    Mở khóa sau khi đăng ký tài khoản miễn phí
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Toàn bộ bài học độ tuổi{" "}
                    {KID_STAGE_META[trialAge].ageRange} &amp; Xưởng AI
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {lockedPreviewLessonsForTrialAge.slice(0, 4).map((lesson) => (
                    <Link
                      key={lesson.slug}
                      href="/auth/register"
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 px-4 py-3 hover:border-sky-300 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-2xl shrink-0">
                          {lesson.iconEmoji}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-black text-slate-800 dark:text-slate-100 truncate">
                            {lesson.title}
                          </p>
                          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            {lesson.vocabCount} từ vựng •{" "}
                            {lesson.durationMinutes} phút • {lesson.topic}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950 px-2.5 py-1 text-[11px] font-black text-amber-800 dark:text-amber-300">
                        <Lock className="h-3 w-3" />
                        Đăng ký mở
                      </span>
                    </Link>
                  ))}

                  {lockedPreviewLessonsForTrialAge.length > 4 && (
                    <div className="rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-2.5 text-center text-xs font-black text-amber-800 dark:text-amber-300">
                      ✨ Và còn +{lockedPreviewLessonsForTrialAge.length - 4} bài
                      học chuẩn độ tuổi {KID_STAGE_META[trialAge].ageRange} khác
                      đang chờ bé mở khóa!
                    </div>
                  )}

                  <Link
                    href="/auth/register"
                    className="flex items-center justify-between gap-3 rounded-2xl border border-violet-200 dark:border-violet-900 bg-violet-50/70 dark:bg-violet-950/40 px-4 py-3 hover:border-violet-400 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-2xl shrink-0">🤖</span>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-violet-900 dark:text-violet-200 truncate">
                          Xưởng tạo bài học AI theo sở thích của bé
                        </p>
                        <p className="text-[11px] font-bold text-violet-700/80 dark:text-violet-300/80">
                          Tự tạo bài học mới chuẩn độ tuổi chỉ trong 3 giây
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-600 px-2.5 py-1 text-[11px] font-black text-white">
                      <Lock className="h-3 w-3" />
                      Thành viên
                    </span>
                  </Link>
                </div>

                <Link
                  href="/auth/register"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3 text-sm font-black text-white hover:bg-sky-600 active:translate-y-0.5 transition-all"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Đăng ký tài khoản mở khóa tất cả →</span>
                </Link>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ==================================================================== */}
      {/* 5. LOGGED-IN ONLY: AI LESSON CREATOR BANNER (UNLOCKED)               */}
      {/* ==================================================================== */}
      {isLoggedIn && account && (
        <section className="rounded-3xl border-2 border-violet-200 dark:border-slate-800 bg-gradient-to-r from-violet-100/80 via-white to-sky-100/80 dark:from-violet-950/60 dark:via-slate-900 dark:to-sky-950/60 p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-500 text-3xl text-white border-b-4 border-violet-700">
              🤖
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950 px-3 py-0.5 text-xs font-black text-violet-700 dark:text-violet-300">
                <Sparkles className="h-3.5 w-3.5" />
                Xưởng tạo bài học AI theo sở thích
              </span>
              <h2 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white">
                Tạo thêm bài học mới riêng cho độ tuổi{" "}
                {accountStageMeta.ageRange}!
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                Bé thích khủng long, vũ trụ hay công chúa? Cô Thỏ AI sẽ tự tạo
                bộ thẻ 1 hình – 1 từ, giọng đọc nữ dịu dàng và trò chơi săn sao
                chuẩn đúng độ tuổi của bé.
              </p>
            </div>
          </div>

          <Link
            href="/ai-studio"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-violet-600 border-b-4 border-violet-800 px-5 py-3 text-sm font-black text-white hover:bg-violet-700 active:translate-y-0.5 transition-all"
          >
            <Wand2 className="h-4 w-4" />
            Mở Xưởng Bài Học AI
          </Link>
        </section>
      )}

      {/* ==================================================================== */}
      {/* 6. FACEBOOK COMMUNITY BANNER (FOR ALL PARENTS & LEARNERS)            */}
      {/* ==================================================================== */}
      <FacebookCommunitySection />
    </div>
  );
}
