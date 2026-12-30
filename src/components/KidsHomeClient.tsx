"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Gift,
  GraduationCap,
  Heart,
  HelpCircle,
  Loader2,
  Lock,
  Megaphone,
  Mic,
  Search,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import {
  FACEBOOK_COMMUNITY_URL,
  FacebookCommunitySection,
} from "@/components/FacebookCommunityButton";
import { KidVocabVisual, LessonCardArt } from "@/components/KidVocabVisual";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import { prefetchTtsBatch, speakEnglish, speakVietnamese } from "@/lib/speech";
import {
  readGuestTrialState,
  TRIAL_LESSON_BY_STAGE,
  type GuestTrialState,
} from "@/lib/trial-access";
import { getXpProgressToNextRank } from "@/lib/xp-ranks";
import {
  KID_DIFFICULTY_META,
  KID_STAGE_META,
  MASCOT_META,
  toKidLessonSummary,
  type KidDifficulty,
  type KidLesson,
  type KidLessonSummary,
  type KidStage,
  type StageCurriculumStats,
} from "@/types/kids";

interface KidsHomeClientProps {
  stageStats: Record<KidStage, StageCurriculumStats>;
  initialLessonsByStage: Record<KidStage, KidLessonSummary[]>;
}

const AGE_GROUPS: KidStage[] = ["preschool", "primary_1_2", "primary_3_5"];
const LESSONS_PER_PAGE = 12;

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
    focus: "1.000 bài từ Dễ → Khó • 20 chủ đề • Hình ảnh độc bản",
    points: [
      "Mỗi khung hình đúng 1 từ vựng — 1 hình minh họa riêng biệt, không trùng lặp",
      "Giọng nữ phổ thông chuẩn dễ nghe, chỉ cần bấm Tiếng Anh hoặc Tiếng Việt là phát tức thì",
      "360 bài Cơ bản, 340 bài Trung bình, 300 bài Nâng cao — học tích điểm XP đua bảng xếp hạng",
    ],
    accent:
      "border-amber-200 dark:border-amber-900/70 bg-gradient-to-b from-amber-50/80 to-white dark:from-amber-950/30 dark:to-slate-900",
  },
  primary_1_2: {
    focus: "1.000 bài từ Dễ → Khó • 20 chủ đề chuẩn Starters",
    points: [
      "Từ vựng gia đình, trường học, thời gian, thiên nhiên sắp xếp khoa học từ dễ đến khó",
      "Truyện kể vui nhộn, luyện đọc bằng micro và trò chơi ghép chữ cái tương tác",
      "Tích lũy điểm kinh nghiệm (XP) mỗi bài học để thăng cấp danh hiệu & tranh top chung",
    ],
    accent:
      "border-sky-200 dark:border-sky-900/70 bg-gradient-to-b from-sky-50/80 to-white dark:from-sky-950/30 dark:to-slate-900",
  },
  primary_3_5: {
    focus: "1.000 bài từ Dễ → Khó • 20 chủ đề chuẩn Movers",
    points: [
      "Mở rộng vốn từ khoa học, công nghệ, địa lý, văn hóa và giao tiếp hàng ngày kèm IPA",
      "Hoàn thành thử thách săn sao từng mức độ để nhận +50 / +80 / +120 XP mỗi bài",
      "Leo bảng xếp hạng thành tích toàn hệ thống và chinh phục danh hiệu Quán Quân Tiếng Anh",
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

function buildPageNumbers(current: number, total: number): Array<number | "..."> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "..."> = [1];
  if (current > 3) pages.push("...");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push("...");
  pages.push(total);
  return pages;
}

export function KidsHomeClient({
  stageStats,
  initialLessonsByStage,
}: KidsHomeClientProps) {
  const { account, isAuthReady } = useKidsAuth();
  const { progress, isReady } = useKidsProgress();

  // Guest trial selector
  const [trialAge, setTrialAge] = useState<KidStage>("preschool");
  const [guestTrial, setGuestTrial] = useState<GuestTrialState>({
    startedSlug: null,
    completedSlug: null,
    completedAt: null,
  });

  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [speakingSpotlight, setSpeakingSpotlight] = useState(false);

  // Learner catalog state (backed by fast paginated /api/lessons for 1,000 lessons/stage)
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    KidDifficulty | "ALL"
  >("ALL");
  const [selectedTopic, setSelectedTopic] = useState<string>("ALL");
  const [showAllTopics, setShowAllTopics] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [remoteLessons, setRemoteLessons] = useState<KidLessonSummary[] | null>(
    null
  );
  const [remoteTotal, setRemoteTotal] = useState<number | null>(null);
  const [remoteTotalPages, setRemoteTotalPages] = useState<number | null>(null);
  const [loadingPage, setLoadingPage] = useState(false);

  // Admin inventory inspector state (fast server-backed search across all 3,000 lessons)
  const [adminStage, setAdminStage] = useState<KidStage>("preschool");
  const [adminDiff, setAdminDiff] = useState<KidDifficulty | "ALL">("ALL");
  const [adminTopic, setAdminTopic] = useState<string>("ALL");
  const [adminSearch, setAdminSearch] = useState("");
  const [adminPage, setAdminPage] = useState(1);
  const [adminItems, setAdminItems] = useState<KidLessonSummary[]>(
    initialLessonsByStage.preschool
  );
  const [adminTotal, setAdminTotal] = useState(stageStats.preschool.total);
  const [adminTotalPages, setAdminTotalPages] = useState(
    Math.ceil(stageStats.preschool.total / 12)
  );
  const [adminLoading, setAdminLoading] = useState(false);

  useEffect(() => {
    setGuestTrial(readGuestTrialState());
    const syncTrial = () => setGuestTrial(readGuestTrialState());
    window.addEventListener("focus", syncTrial);
    window.addEventListener("storage", syncTrial);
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

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 260);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const isLoggedIn = isAuthReady && Boolean(account);
  const isAdmin = isAuthReady && account?.role === "admin";
  const accountStage: KidStage = account?.stage ?? "preschool";
  const accountStageMeta = KID_STAGE_META[accountStage];
  const myStageStats = stageStats[accountStage];
  const mascot = account ? MASCOT_META[account.mascot] : MASCOT_META.bunny;
  const myXpInfo = getXpProgressToNextRank(isReady ? progress.xp : 0);

  const totalAllStagesLessons =
    stageStats.preschool.total +
    stageStats.primary_1_2.total +
    stageStats.primary_3_5.total;

  // Reset page to 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDifficulty, selectedTopic, debouncedQuery, accountStage]);

  // Fetch paginated lessons from /api/lessons whenever learner changes page or filter
  const isDefaultFirstPage =
    selectedDifficulty === "ALL" &&
    selectedTopic === "ALL" &&
    debouncedQuery === "" &&
    currentPage === 1;

  useEffect(() => {
    if (!isLoggedIn || isAdmin) return;
    if (isDefaultFirstPage) {
      setRemoteLessons(null);
      setRemoteTotal(null);
      setRemoteTotalPages(null);
      return;
    }

    let cancelled = false;
    setLoadingPage(true);
    const params = new URLSearchParams({
      stage: accountStage,
      topic: selectedTopic,
      difficulty: selectedDifficulty,
      q: debouncedQuery,
      page: String(currentPage),
      limit: String(LESSONS_PER_PAGE),
    });

    fetch(`/api/lessons?${params.toString()}`)
      .then((res) => res.json())
      .then(
        (json: {
          ok?: boolean;
          items?: KidLessonSummary[];
          total?: number;
          totalPages?: number;
        }) => {
          if (!cancelled && json.ok && Array.isArray(json.items)) {
            setRemoteLessons(json.items);
            setRemoteTotal(json.total ?? json.items.length);
            setRemoteTotalPages(json.totalPages ?? 1);
          }
        }
      )
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingPage(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    accountStage,
    currentPage,
    debouncedQuery,
    isAdmin,
    isDefaultFirstPage,
    isLoggedIn,
    selectedDifficulty,
    selectedTopic,
  ]);

  // Admin inventory fetch
  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    setAdminLoading(true);
    const params = new URLSearchParams({
      stage: adminStage,
      topic: adminTopic,
      difficulty: adminDiff,
      q: adminSearch.trim(),
      page: String(adminPage),
      limit: "15",
    });

    fetch(`/api/lessons?${params.toString()}`)
      .then((r) => r.json())
      .then(
        (json: {
          ok?: boolean;
          items?: KidLessonSummary[];
          total?: number;
          totalPages?: number;
        }) => {
          if (!cancelled && json.ok && Array.isArray(json.items)) {
            setAdminItems(json.items);
            setAdminTotal(json.total ?? json.items.length);
            setAdminTotalPages(json.totalPages ?? 1);
          }
        }
      )
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setAdminLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [adminDiff, adminPage, adminSearch, adminStage, adminTopic, isAdmin]);

  // Merge user's personal AI lessons onto Page 1 when viewing default list
  const myAiSummaries = useMemo<KidLessonSummary[]>(
    () =>
      isReady
        ? progress.aiLessons
            .filter((l) => l.stage === accountStage)
            .map((l, i) => toKidLessonSummary(l, i + 1))
        : [],
    [accountStage, isReady, progress.aiLessons]
  );

  const displayedLessons = useMemo<KidLessonSummary[]>(() => {
    if (!isDefaultFirstPage && remoteLessons) return remoteLessons;
    const basePage1 = initialLessonsByStage[accountStage] ?? [];
    if (myAiSummaries.length === 0) return basePage1;
    const seen = new Set<string>();
    return [...myAiSummaries, ...basePage1]
      .filter((l) => {
        if (seen.has(l.slug)) return false;
        seen.add(l.slug);
        return true;
      })
      .slice(0, LESSONS_PER_PAGE);
  }, [
    accountStage,
    initialLessonsByStage,
    isDefaultFirstPage,
    myAiSummaries,
    remoteLessons,
  ]);

  const effectiveTotalLessons = isDefaultFirstPage
    ? myStageStats.total + myAiSummaries.length
    : remoteTotal ?? myStageStats.total;
  const effectiveTotalPages = isDefaultFirstPage
    ? Math.max(1, Math.ceil(effectiveTotalLessons / LESSONS_PER_PAGE))
    : remoteTotalPages ?? 1;

  const nextRecommendedLesson = useMemo(() => {
    const firstPage = initialLessonsByStage[accountStage] ?? [];
    const unfinished = firstPage.find(
      (l) => !progress.completedSlugs.includes(l.slug)
    );
    return unfinished ?? firstPage[0];
  }, [accountStage, initialLessonsByStage, progress.completedSlugs]);

  // Designated 1 free trial lesson for guest selected age
  const selectedTrialLesson = useMemo(() => {
    const list = initialLessonsByStage[trialAge] ?? [];
    const slug = TRIAL_LESSON_BY_STAGE[trialAge];
    return list.find((l) => l.slug === slug) ?? list[0];
  }, [initialLessonsByStage, trialAge]);

  const lockedPreviewLessonsForTrialAge = useMemo(() => {
    const list = initialLessonsByStage[trialAge] ?? [];
    return list
      .filter((l) => l.slug !== selectedTrialLesson?.slug)
      .slice(0, 4);
  }, [initialLessonsByStage, selectedTrialLesson?.slug, trialAge]);

  const trialCompleted = Boolean(guestTrial.completedSlug);
  const spotlightItem = SOUND_SPOTLIGHT_SAMPLES[spotlightIdx];

  const handlePlayHeroIntro = () => {
    const intro =
      isLoggedIn && account
        ? `Chào bé ${account.childName}! Hôm nay cô rất vui được đồng hành cùng bé trong chương trình một nghìn bài học cho độ tuổi ${accountStageMeta.ageRange}. Bé hãy chọn bài học bên dưới để tích lũy điểm kinh nghiệm nhé!`
        : "Xin chào ba mẹ và các bé yêu! Chào mừng đến với Tiếng anh cho bé — chương trình học tiếng Anh cá thể hóa theo từng độ tuổi từ 3 đến 10 tuổi. Mỗi bài học đều có giọng nữ chuẩn dễ nghe và hình ảnh riêng biệt cho bé!";
    speakVietnamese(intro);
  };

  // ====================================================================
  // ADMIN OPERATIONS MODE ON HOMEPAGE (ZERO STUDENT LEARNING UI!)
  // ====================================================================
  if (isAdmin && account) {
    const activeAdminStats = stageStats[adminStage];
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <section className="rounded-[2rem] border-2 border-violet-200 dark:border-violet-900 bg-gradient-to-br from-violet-50 via-white to-sky-50 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/50 p-6 sm:p-9 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 dark:bg-violet-950 border border-violet-200 dark:border-violet-800 px-3.5 py-1 text-xs font-black text-violet-700 dark:text-violet-300">
                <Shield className="h-3.5 w-3.5" />
                Chế độ Quản trị viên • {account.childName}
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white leading-tight">
                Điều hành hệ thống &amp; Kho{" "}
                {totalAllStagesLessons.toLocaleString("vi-VN")} bài học
              </h1>
              <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300 max-w-2xl">
                Quản lý người đăng ký, kiểm duyệt kho 1.000 bài học riêng biệt
                cho mỗi độ tuổi (20 chủ đề × 3 mức độ Dễ – Trung bình – Nâng
                cao) và phát băng rôn thông báo toàn hệ thống.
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
                Quản lý người đăng ký, nâng cấp Pro/VIP, phân quyền và xuất CSV.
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
                Kho {totalAllStagesLessons.toLocaleString("vi-VN")} bài nền tảng
                (1.000 bài/độ tuổi) + soạn thêm bài mới bằng Gemini AI.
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
                Phát băng rôn thông báo chạy chữ đầu trang web tới học viên.
              </p>
            </Link>
          </div>
        </section>

        {/* Admin 3,000-Lesson Statistical Oversight */}
        <section className="rounded-3xl border-2 border-amber-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                Thống kê &amp; Kiểm duyệt kho{" "}
                {totalAllStagesLessons.toLocaleString("vi-VN")} bài học
              </h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Mỗi độ tuổi gồm 1.000 bài riêng biệt (20 chủ đề × 50 bài: 360 Dễ
                • 340 Trung bình • 300 Nâng cao).
              </p>
            </div>
            <Link
              href="/admin?tab=lessons"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-4 py-2 text-xs font-black text-white hover:bg-emerald-600"
            >
              <BookOpenCheck className="h-4 w-4" />
              Thêm bài học CMS
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {AGE_GROUPS.map((st) => {
              const meta = KID_STAGE_META[st];
              const stat = stageStats[st];
              const active = adminStage === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setAdminStage(st);
                    setAdminTopic("ALL");
                    setAdminPage(1);
                  }}
                  className={`rounded-2xl border-2 px-4 py-2 text-xs font-black cursor-pointer ${
                    active
                      ? "border-violet-600 bg-violet-600 text-white"
                      : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  {meta.emoji} {meta.shortLabel} ({stat.total.toLocaleString("vi-VN")} bài)
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={adminSearch}
              onChange={(e) => {
                setAdminSearch(e.target.value);
                setAdminPage(1);
              }}
              placeholder="Tìm tên bài, chủ đề hoặc số #..."
              className="sm:col-span-5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-white"
            />
            <select
              value={adminDiff}
              onChange={(e) => {
                setAdminDiff(e.target.value as KidDifficulty | "ALL");
                setAdminPage(1);
              }}
              className="sm:col-span-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value="ALL">Tất cả mức độ ({activeAdminStats.total})</option>
              <option value="easy">🌱 Dễ ({activeAdminStats.easy})</option>
              <option value="medium">🌿 Trung bình ({activeAdminStats.medium})</option>
              <option value="hard">🌟 Nâng cao ({activeAdminStats.hard})</option>
            </select>
            <select
              value={adminTopic}
              onChange={(e) => {
                setAdminTopic(e.target.value);
                setAdminPage(1);
              }}
              className="sm:col-span-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value="ALL">Tất cả 20 chủ đề</option>
              {activeAdminStats.topics.map((t) => (
                <option key={t.topic} value={t.topic}>
                  {t.topic} ({t.total} bài)
                </option>
              ))}
            </select>
          </div>

          {adminLoading ? (
            <div className="py-10 text-center text-xs font-bold text-slate-400">
              Đang tải danh sách bài học...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {adminItems.map((lesson) => (
                <div
                  key={lesson.slug}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-black text-slate-800 dark:text-slate-100 truncate">
                      #{lesson.lessonNumber} • {lesson.title}
                    </p>
                    <p className="text-[10px] font-bold text-slate-400 truncate">
                      {KID_DIFFICULTY_META[lesson.difficulty].emoji}{" "}
                      {KID_DIFFICULTY_META[lesson.difficulty].shortLabel} •{" "}
                      {lesson.topic}
                    </p>
                  </div>
                  <Link
                    href={`/bai-hoc/${lesson.slug}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-black text-sky-700 dark:text-sky-400 hover:bg-sky-50"
                  >
                    Xem
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 text-xs font-extrabold text-slate-500">
            <span>
              Hiển thị {adminItems.length} / {adminTotal.toLocaleString("vi-VN")}{" "}
              bài (Trang {adminPage}/{adminTotalPages})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={adminPage <= 1}
                onClick={() => setAdminPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 disabled:opacity-40 cursor-pointer"
              >
                ← Trước
              </button>
              <button
                type="button"
                disabled={adminPage >= adminTotalPages}
                onClick={() =>
                  setAdminPage((p) => Math.min(adminTotalPages, p + 1))
                }
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 disabled:opacity-40 cursor-pointer"
              >
                Sau →
              </button>
            </div>
          </div>
        </section>

        <FacebookCommunitySection />
      </div>
    );
  }

  // ====================================================================
  // LEARNER & GUEST HOMEPAGE
  // ====================================================================
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-7 sm:py-10 space-y-12">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-[2rem] border-2 border-amber-200 dark:border-slate-800 bg-gradient-to-br from-sky-100 via-amber-50 to-rose-100 dark:from-slate-900 dark:via-slate-900 dark:to-sky-950 p-6 sm:p-10 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-white dark:border-slate-700 bg-white/90 dark:bg-slate-800 px-4 py-1.5 text-xs sm:text-sm font-extrabold text-orange-600 dark:text-amber-300 shadow-xs">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>
                  {isLoggedIn && account
                    ? `Kho 1.000 bài riêng cho ${account.childName} • ${accountStageMeta.emoji} ${accountStageMeta.label}`
                    : "3.000 bài học Tiếng Anh (1.000 bài / mỗi độ tuổi 3 – 10 tuổi)"}
                </span>
              </div>

              <button
                type="button"
                onClick={handlePlayHeroIntro}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-white/90 dark:bg-slate-800 px-3.5 py-1.5 text-xs font-black text-amber-800 dark:text-amber-300 hover:bg-amber-50 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                🇻🇳 Nghe giới thiệu
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50/90 dark:bg-emerald-950/70 px-3 py-1.5 text-[11px] font-black text-emerald-800 dark:text-emerald-300">
                <Smartphone className="h-3.5 w-3.5" />
                Bản Điện thoại &amp; Học ngoại tuyến
              </span>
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
                  <strong>1.000 bài học hoàn toàn khác nhau</strong> dành riêng
                  cho độ tuổi <strong>{accountStageMeta.ageRange}</strong>, sắp
                  xếp khoa học theo <strong>20 chủ đề</strong> từ{" "}
                  <strong>Dễ → Trung bình → Nâng cao</strong>. Học mỗi ngày để
                  kiếm điểm kinh nghiệm (XP) và leo bảng xếp hạng nhé!
                </p>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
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
                    href="/on-tap"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3.5 text-sm sm:text-base font-black text-white shadow-sm hover:bg-sky-600 active:translate-y-0.5 transition-all"
                  >
                    <Brain className="h-5 w-5" />
                    <span>Ôn tập thông minh</span>
                  </Link>

                  <Link
                    href="/phu-huynh"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white dark:bg-slate-800 border-2 border-amber-300 dark:border-amber-700 px-4 py-3.5 text-sm font-black text-amber-900 dark:text-amber-200 shadow-xs hover:bg-amber-50 transition-all"
                  >
                    <ShieldCheck className="h-5 w-5 text-amber-600" />
                    <span>Báo cáo Phụ huynh</span>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-extrabold">
                  <Link
                    href="/kiem-tra-dau-vao"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/85 dark:bg-slate-800/90 border border-sky-200 dark:border-slate-700 px-3 py-1.5 text-sky-800 dark:text-sky-300 hover:border-sky-400"
                  >
                    <Award className="h-3.5 w-3.5" />
                    Kiểm tra đầu vào CEFR
                  </Link>
                  <Link
                    href="/bang-xep-hang"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/85 dark:bg-slate-800/90 border border-amber-200 dark:border-slate-700 px-3 py-1.5 text-amber-800 dark:text-amber-300 hover:border-amber-400"
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    Bảng xếp hạng XP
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
                  <strong>1.000 bài học riêng biệt cho mỗi độ tuổi</strong> (3–5
                  tuổi, 6–7 tuổi, 8–10 tuổi), sắp xếp từ{" "}
                  <strong>Dễ đến Khó</strong> theo 20 chủ đề quen thuộc. Kèm{" "}
                  <strong>Ôn tập thông minh SRS</strong>, chấm điểm phát âm AI
                  và <strong>Báo cáo tiến độ tuần</strong> cho phụ huynh.
                </p>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
                  <a
                    href="#hoc-thu"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-5 py-3.5 text-sm sm:text-base font-black text-white shadow-sm hover:bg-emerald-600 active:translate-y-0.5 transition-all"
                  >
                    <Gift className="h-5 w-5" />
                    <span>
                      {trialCompleted
                        ? "Xem kết quả học thử"
                        : "Học thử miễn phí"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </a>

                  <Link
                    href="/auth/register"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3.5 text-sm sm:text-base font-black text-white shadow-sm hover:bg-sky-600 active:translate-y-0.5 transition-all"
                  >
                    <UserPlus className="h-5 w-5" />
                    <span>Đăng ký cho bé</span>
                  </Link>

                  <Link
                    href="/auth/login?next=/phu-huynh"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-amber-400 bg-white dark:bg-slate-800 px-4 py-3.5 text-sm font-black text-amber-900 dark:text-amber-200 shadow-xs hover:bg-amber-50 dark:hover:bg-slate-700 transition-all"
                  >
                    <ShieldCheck className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    <span>Đăng nhập Phụ huynh</span>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-extrabold">
                  <Link
                    href="/kiem-tra-dau-vao"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-slate-800 border border-sky-200 dark:border-slate-700 px-3 py-1.5 text-sky-800 dark:text-sky-300 hover:border-sky-400"
                  >
                    🎯 Kiểm tra đầu vào 3 phút
                  </Link>
                  <Link
                    href="/phuong-phap"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 px-3 py-1.5 text-emerald-800 dark:text-emerald-300 hover:border-emerald-400"
                  >
                    🎓 Xem phương pháp giáo dục
                  </Link>
                </div>

                <p className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-400">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    Bé được <strong>học thử 1 bài miễn phí</strong> ngay trên
                    trang chủ. Đăng ký tài khoản để mở toàn bộ 1.000 bài theo
                    đúng độ tuổi &amp; đua top Bảng xếp hạng!
                  </span>
                </p>
              </>
            )}
          </div>

          {/* Right: 1-Word Interactive Voice Sample Card (2 instant buttons: EN / VI) */}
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
                    Nghe thử giọng đọc chuẩn!
                  </p>
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Minh họa 1 hình — 1 từ ({spotlightIdx + 1}/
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
                speakEnglish(spotlightItem.word, {
                  rate: 0.78,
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
                visualSeed={`home-spotlight-${spotlightItem.word}`}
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

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  speakEnglish(spotlightItem.word, { rate: 0.78 })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 border-b-4 border-sky-700 py-2.5 text-sm font-black text-white hover:bg-sky-600 cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
                🔊 Tiếng Anh
              </button>
              <button
                type="button"
                onClick={() => speakVietnamese(spotlightItem.vi)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 border-b-4 border-amber-700 py-2.5 text-sm font-black text-white hover:bg-amber-600 cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
                🇻🇳 Tiếng Việt
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* 2A. IF LOGGED IN: 1,000-LESSON PERSONALIZED CATALOG + XP & STATS     */}
      {/* ==================================================================== */}
      {isLoggedIn && account && (
        <section id="bai-hoc-cua-be" className="scroll-mt-24 space-y-6">
          {/* Header + XP Rank & Progress Summary */}
          <div className="rounded-[2rem] border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-black ${accountStageMeta.badgeClass}`}
                >
                  {accountStageMeta.emoji} Lộ trình riêng •{" "}
                  {accountStageMeta.label}
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                  Kho {myStageStats.total.toLocaleString("vi-VN")} bài học của{" "}
                  {account.childName}
                </h2>
                <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400">
                  Thống kê đầy đủ theo <strong>{myStageStats.topicCount} chủ đề</strong>{" "}
                  và sắp xếp từ <strong>Dễ → Trung bình → Nâng cao</strong>.
                </p>
              </div>

              {/* XP & Rank Quick Widget */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="rounded-2xl border-2 border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/40 px-4 py-2.5 min-w-[220px] space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs font-black">
                    <span className="text-amber-800 dark:text-amber-300">
                      {myXpInfo.rank.emoji} {myXpInfo.rank.title}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-orange-600 dark:text-orange-400">
                      <Zap className="h-3.5 w-3.5 fill-amber-400 text-orange-500" />
                      {(isReady ? progress.xp : 0).toLocaleString("vi-VN")} XP
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-amber-200/70 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
                      style={{ width: `${myXpInfo.percent}%` }}
                    />
                  </div>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    Đã hoàn thành {progress.completedSlugs.length} /{" "}
                    {myStageStats.total.toLocaleString("vi-VN")} bài •{" "}
                    {myXpInfo.rank.nextXp
                      ? `Còn ${myXpInfo.remainingXp} XP lên cấp`
                      : "Đạt cấp tối đa 👑"}
                  </p>
                </div>

                <Link
                  href="/bang-xep-hang"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 border-b-4 border-orange-700 px-4 py-3 text-xs sm:text-sm font-black text-white hover:brightness-105 shrink-0"
                >
                  <Trophy className="h-4 w-4" />
                  <span>Bảng xếp hạng</span>
                </Link>
              </div>
            </div>

            {/* Difficulty Statistics Bar (Dễ -> Trung bình -> Nâng cao) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  {
                    key: "ALL" as const,
                    label: "Tất cả bài học",
                    count: myStageStats.total,
                    emoji: "📚",
                    sub: "Từ Dễ → Khó",
                    activeCls: "border-sky-500 bg-sky-500 text-white",
                  },
                  {
                    key: "easy" as const,
                    label: "Cấp 1 • Dễ",
                    count: myStageStats.easy,
                    emoji: "🌱",
                    sub: "+50 XP / bài",
                    activeCls: "border-emerald-500 bg-emerald-500 text-white",
                  },
                  {
                    key: "medium" as const,
                    label: "Cấp 2 • Trung bình",
                    count: myStageStats.medium,
                    emoji: "🌿",
                    sub: "+80 XP / bài",
                    activeCls: "border-sky-500 bg-sky-500 text-white",
                  },
                  {
                    key: "hard" as const,
                    label: "Cấp 3 • Nâng cao",
                    count: myStageStats.hard,
                    emoji: "🌟",
                    sub: "+120 XP / bài",
                    activeCls: "border-violet-500 bg-violet-500 text-white",
                  },
                ] as const
              ).map((tab) => {
                const active = selectedDifficulty === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSelectedDifficulty(tab.key)}
                    className={`rounded-2xl border-2 px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                      active
                        ? `${tab.activeCls} shadow-xs`
                        : "border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-slate-800 dark:text-slate-100 hover:border-sky-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-black">
                      <span>
                        {tab.emoji} {tab.label}
                      </span>
                      <span className="text-sm">
                        {tab.count.toLocaleString("vi-VN")}
                      </span>
                    </div>
                    <p
                      className={`text-[10px] font-bold mt-0.5 ${
                        active ? "text-white/90" : "text-slate-400"
                      }`}
                    >
                      {tab.sub}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Search Bar & 20-Topic Statistics Pills */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên bài, chủ đề hoặc nhập số bài (VD: 120)..."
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

                <div className="flex items-center gap-3 text-xs font-extrabold text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <BarChart3 className="h-4 w-4 text-sky-500" />
                    {effectiveTotalLessons.toLocaleString("vi-VN")} bài khớp •
                    Trang {currentPage}/{effectiveTotalPages}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedTopic("ALL")}
                  className={`rounded-full border-2 px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                    selectedTopic === "ALL"
                      ? "border-sky-500 bg-sky-500 text-white shadow-xs"
                      : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-300"
                  }`}
                >
                  Tất cả 20 chủ đề ({myStageStats.total.toLocaleString("vi-VN")})
                </button>

                {(showAllTopics
                  ? myStageStats.topics
                  : myStageStats.topics.slice(0, 8)
                ).map((t, idx) => {
                  const active = selectedTopic === t.topic;
                  return (
                    <button
                      key={t.topic}
                      type="button"
                      onClick={() => setSelectedTopic(t.topic)}
                      className={`rounded-full border-2 px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                        active
                          ? "border-sky-500 bg-sky-500 text-white shadow-xs"
                          : "border-amber-200/80 dark:border-slate-700 bg-amber-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-300"
                      }`}
                    >
                      {idx + 1}. {t.topic}{" "}
                      <span
                        className={
                          active ? "text-sky-100" : "text-slate-400"
                        }
                      >
                        ({t.total})
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setShowAllTopics((prev) => !prev)}
                  className="rounded-full border-2 border-dashed border-sky-300 dark:border-sky-700 px-3 py-1.5 text-xs font-black text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950 cursor-pointer"
                >
                  {showAllTopics
                    ? "Thu gọn chủ đề ▲"
                    : `Xem đủ 20 chủ đề (+${myStageStats.topics.length - 8}) ▼`}
                </button>
              </div>
            </div>
          </div>

          {/* Paginated Lesson Cards Grid */}
          {loadingPage ? (
            <div className="rounded-3xl border-2 border-amber-100 dark:border-slate-800 bg-white dark:bg-slate-900 py-14 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-sky-500" />
              <p className="text-sm font-bold">Đang tải danh sách bài học...</p>
            </div>
          ) : displayedLessons.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
              <p className="text-4xl">🔍</p>
              <p className="text-base font-black text-slate-800 dark:text-white">
                Không tìm thấy bài học nào phù hợp bộ lọc hiện tại
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedTopic("ALL");
                  setSelectedDifficulty("ALL");
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2.5 text-sm font-black text-white hover:bg-sky-600 cursor-pointer"
              >
                Xem lại tất cả 1.000 bài học
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {displayedLessons.map((lesson) => {
                const style =
                  LESSON_THEME_STYLES[lesson.themeColor] ??
                  LESSON_THEME_STYLES.sky;
                const diffMeta =
                  KID_DIFFICULTY_META[lesson.difficulty ?? "easy"];
                const earnedStars = isReady
                  ? progress.starsByLesson[lesson.slug] ?? 0
                  : 0;

                return (
                  <article
                    key={lesson.slug}
                    className={`flex flex-col justify-between rounded-3xl border-2 p-5 shadow-xs transition-all hover:-translate-y-1 hover:shadow-md ${style.card}`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <LessonCardArt
                          visualSeed={lesson.visualSeed || lesson.slug}
                          emoji={lesson.iconEmoji}
                          lessonNumber={lesson.lessonNumber}
                        />
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black ${diffMeta.badgeClass}`}
                          >
                            {diffMeta.emoji} {diffMeta.shortLabel}
                          </span>
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 dark:bg-amber-950 px-2.5 py-0.5 text-[10px] font-black text-amber-800 dark:text-amber-300">
                            <Zap className="h-3 w-3" />+{lesson.xpReward} XP
                          </span>
                          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300 max-w-[155px] truncate">
                            {lesson.topic}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 truncate">
                          {lesson.englishTitle}
                        </p>
                        <h3 className="text-lg font-black text-slate-900 dark:text-white leading-snug line-clamp-2">
                          {lesson.title}
                        </h3>
                        <div className="flex items-center gap-2.5 pt-0.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                          <span>{lesson.vocabCount} từ độc bản</span>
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
                            : "Chưa học"}
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`h-4 w-4 ${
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
                      className={`mt-4 w-full inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 px-5 py-3 text-sm font-black text-white active:translate-y-0.5 transition-all ${style.btn}`}
                    >
                      <span>
                        {earnedStars > 0 ? "Ôn lại (+15 XP)" : "Vào học ngay"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}

          {/* Smart Ellipsis Pagination for 1..84 Pages */}
          {effectiveTotalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => {
                  setCurrentPage((p) => Math.max(1, p - 1));
                  document
                    .getElementById("bai-hoc-cua-be")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 hover:border-sky-400 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Trước</span>
              </button>

              {buildPageNumbers(currentPage, effectiveTotalPages).map(
                (item, idx) =>
                  item === "..." ? (
                    <span
                      key={`dots-${idx}`}
                      className="px-2 text-sm font-black text-slate-400"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setCurrentPage(item);
                        document
                          .getElementById("bai-hoc-cua-be")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className={`h-9 min-w-[36px] rounded-xl border-2 px-2.5 text-xs sm:text-sm font-black transition-all cursor-pointer ${
                        item === currentPage
                          ? "border-sky-500 bg-sky-500 text-white shadow-xs"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-300"
                      }`}
                    >
                      {item}
                    </button>
                  )
              )}

              <button
                type="button"
                disabled={currentPage >= effectiveTotalPages}
                onClick={() => {
                  setCurrentPage((p) => Math.min(effectiveTotalPages, p + 1));
                  document
                    .getElementById("bai-hoc-cua-be")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 hover:border-sky-400 disabled:opacity-40 cursor-pointer"
              >
                <span>Sau</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* 2B. 4-STEP KID-FRIENDLY LEARNING METHOD */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 dark:bg-sky-950 px-3.5 py-1 text-xs font-black text-sky-700 dark:text-sky-300">
            <GraduationCap className="h-4 w-4" />
            Phương pháp học chuẩn tâm lý trẻ nhỏ
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Học vui mỗi ngày — Tích lũy kinh nghiệm lên hạng
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: "01",
              emoji: "🔊",
              title: "Phát âm chuẩn tức thì",
              desc: "Chỉ 2 nút Tiếng Anh hoặc Tiếng Việt giọng phổ thông chuẩn 24 kHz, bấm là phát ngay không chờ đợi.",
              color:
                "border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900",
            },
            {
              step: "02",
              emoji: "🖼️",
              title: "Hình ảnh độc bản 100%",
              desc: "Mỗi từ vựng có 1 khung hình minh họa riêng biệt (dải màu thuần, thẻ đếm số, tranh phong cảnh) không trùng lặp.",
              color:
                "border-sky-200 dark:border-slate-800 bg-white dark:bg-slate-900",
            },
            {
              step: "03",
              emoji: "📈",
              title: "1.000 bài từ Dễ đến Khó",
              desc: "Mỗi độ tuổi có 1.000 bài học khác nhau chia thành 20 chủ đề và 3 mức độ Cơ bản – Trung bình – Nâng cao.",
              color:
                "border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900",
            },
            {
              step: "04",
              emoji: "🏆",
              title: "Kiếm XP & Đua Top chung",
              desc: "Hoàn thành bài học nhận +50 đến +120 XP để thăng 6 cấp danh hiệu và ghi tên trên Bảng xếp hạng chung.",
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

      {/* 2C. EVIDENCE OF EFFECTIVENESS, CONTENT QUALITY, PARENT PORTAL & CHILD SAFETY */}
      <section className="rounded-[2rem] border-2 border-sky-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-9 shadow-sm space-y-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950 px-3.5 py-1 text-xs font-black text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              Bằng chứng hiệu quả • Minh bạch học thuật • An toàn trẻ 3–10 tuổi
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight">
              Vì sao phụ huynh tin chọn Tiếng anh cho bé?
            </h2>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
              Mọi bài học đều đo lường được tiến bộ thực tế theo tuần, áp dụng
              khoa học ghi nhớ ngắt quãng (SRS) và bảo vệ quyền riêng tư trẻ em
              theo 8 lớp an toàn chuyên biệt.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={FACEBOOK_COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#1877F2] px-4 py-2.5 text-xs font-black text-white hover:bg-[#1464cf] shadow-xs"
            >
              💬 Liên hệ Hỗ trợ Phụ huynh
            </a>
            <Link
              href="/hoi-dap"
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-black text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <HelpCircle className="h-4 w-4" />
              Xem FAQ
            </Link>
          </div>
        </div>

        {/* 4 Verifiable Quality & Proof Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              value: "3.000",
              label: "Bài học độc bản",
              detail: "1.000 bài/độ tuổi • 20 chủ đề • Chuẩn CEFR Pre-A1 → A2",
              cls: "border-sky-200 bg-sky-50/70 dark:bg-sky-950/30 dark:border-sky-900 text-sky-900 dark:text-sky-200",
            },
            {
              value: "15.000",
              label: "Hình minh họa riêng",
              detail: "1 thẻ = 1 từ + 1 hình riêng biệt, không trùng lặp gây nhiễu",
              cls: "border-amber-200 bg-amber-50/70 dark:bg-amber-950/30 dark:border-amber-900 text-amber-900 dark:text-amber-200",
            },
            {
              value: "24 kHz",
              label: "Giọng chuẩn & AI chấm %",
              detail: "Bấm phát tức thì + chấm điểm phát âm AI theo thời gian thực",
              cls: "border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/30 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200",
            },
            {
              value: "8 lớp",
              label: "Bảo vệ trẻ 3–10 tuổi",
              detail: "0 quảng cáo • Khóa PIN phụ huynh • Đồng thuận & Nhật ký đăng nhập",
              cls: "border-violet-200 bg-violet-50/70 dark:bg-violet-950/30 dark:border-violet-900 text-violet-900 dark:text-violet-200",
            },
          ].map((m) => (
            <div key={m.label} className={`rounded-3xl border-2 p-4 space-y-1 ${m.cls}`}>
              <p className="text-2xl sm:text-3xl font-black">{m.value}</p>
              <p className="text-xs sm:text-sm font-black">{m.label}</p>
              <p className="text-[11px] font-semibold opacity-80 leading-relaxed">
                {m.detail}
              </p>
            </div>
          ))}
        </div>

        {/* 2 Flagship Investment Pillars: Parent Weekly Report + Smart SRS Review */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Pillar 1: Parent Weekly Progress Report */}
          <div className="rounded-3xl border-2 border-amber-200 dark:border-amber-900/70 bg-gradient-to-br from-amber-50/80 via-white to-orange-50/50 dark:from-slate-900 dark:to-amber-950/30 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-950 px-3 py-1 text-xs font-black text-amber-800 dark:text-amber-300">
                  👨‍👩‍👧 Trọng tâm #1 • Cổng Phụ huynh
                </span>
                <span className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                  🔒 Khóa PIN 4 số
                </span>
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Báo cáo tiến độ tuần &amp; Kiểm soát an toàn cho bé
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                Phụ huynh nắm rõ ngay biểu đồ số phút bé học 7 ngày qua, điểm
                phát âm AI trung bình, danh sách từ bé hay quên, đồng thời đặt
                giới hạn thời gian học/ngày (15–60 phút), khóa chỉnh sửa tài
                khoản và sao lưu dữ liệu JSON.
              </p>

              {/* Visual Mini Weekly Chart Preview */}
              <div className="rounded-2xl border border-amber-200/80 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-black text-slate-600 dark:text-slate-300">
                  <span>📊 Mẫu biểu đồ 7 ngày (phút/ngày)</span>
                  <span className="text-emerald-600">Mục tiêu: 20p/ngày ✓</span>
                </div>
                <div className="grid grid-cols-7 gap-1.5 items-end h-16 pt-2">
                  {[
                    { d: "T2", h: 55 },
                    { d: "T3", h: 75 },
                    { d: "T4", h: 45 },
                    { d: "T5", h: 90 },
                    { d: "T6", h: 70 },
                    { d: "T7", h: 100 },
                    { d: "CN", h: 80 },
                  ].map((bar) => (
                    <div key={bar.d} className="flex flex-col items-center gap-1 h-full justify-end">
                      <div
                        className="w-full rounded-t-md bg-gradient-to-t from-amber-500 to-sky-400"
                        style={{ height: `${bar.h}%` }}
                      />
                      <span className="text-[10px] font-bold text-slate-400">
                        {bar.d}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={isLoggedIn ? "/phu-huynh" : "/auth/login?next=/phu-huynh"}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-amber-500 border-b-4 border-amber-700 px-4 py-2.5 text-xs sm:text-sm font-black text-white hover:bg-amber-600"
              >
                <ShieldCheck className="h-4 w-4" />
                {isLoggedIn ? "Mở Báo cáo tuần Phụ huynh" : "Đăng nhập Phụ huynh"}
              </Link>
              <Link
                href="/quyen-rieng-tu"
                className="inline-flex items-center justify-center gap-1 rounded-2xl border-2 border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs font-black text-slate-700 dark:text-slate-200"
              >
                🛡️ Quyền riêng tư
              </Link>
            </div>
          </div>

          {/* Pillar 2: Smart SRS Review + AI Pronunciation + Placement + Offline */}
          <div className="rounded-3xl border-2 border-sky-200 dark:border-sky-900/70 bg-gradient-to-br from-sky-50/80 via-white to-emerald-50/50 dark:from-slate-900 dark:to-sky-950/30 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 dark:bg-sky-950 px-3 py-1 text-xs font-black text-sky-800 dark:text-sky-300">
                  🧠 Trọng tâm #2 • Ôn tập thông minh SRS
                </span>
                <span className="text-xs font-black text-sky-700 dark:text-sky-400">
                  +15 XP / phiên
                </span>
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Tự nhắc từ bé hay quên • Chấm phát âm AI &amp; Học ngoại tuyến
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                Mỗi câu bé trả lời sai trong bài học được tự động đưa vào sổ tay
                SRS 3 hộp trí nhớ (1 ngày → 3 ngày → 7 ngày). Kết hợp kiểm tra
                đầu vào CEFR, chấm điểm phát âm AI và tải bài học không cần
                Internet.
              </p>

              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <div className="rounded-2xl border border-sky-100 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 flex items-center gap-2">
                  <Mic className="h-4 w-4 text-rose-500 shrink-0" />
                  <span className="text-slate-700 dark:text-slate-200">
                    AI chấm % phát âm
                  </span>
                </div>
                <div className="rounded-2xl border border-sky-100 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 flex items-center gap-2">
                  <Download className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="text-slate-700 dark:text-slate-200">
                    Tải bài học ngoại tuyến
                  </span>
                </div>
                <div className="rounded-2xl border border-sky-100 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-500 shrink-0" />
                  <span className="text-slate-700 dark:text-slate-200">
                    12 Huy hiệu thành tích
                  </span>
                </div>
                <div className="rounded-2xl border border-sky-100 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-sky-600 shrink-0" />
                  <span className="text-slate-700 dark:text-slate-200">
                    Mượt trên điện thoại
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/on-tap"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-4 py-2.5 text-xs sm:text-sm font-black text-white hover:bg-sky-600"
              >
                <Brain className="h-4 w-4" />
                Mở Ôn tập thông minh
              </Link>
              <Link
                href="/kiem-tra-dau-vao"
                className="inline-flex items-center justify-center gap-1 rounded-2xl border-2 border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs font-black text-sky-800 dark:text-sky-300"
              >
                🎯 Kiểm tra đầu vào
              </Link>
            </div>
          </div>
        </div>

        {/* Dedicated Trust Pages Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {[
            {
              href: "/phuong-phap",
              emoji: "🎓",
              title: "Phương pháp giáo dục",
              sub: "4 trụ cột sư phạm cho trẻ 3–10 tuổi",
            },
            {
              href: "/doi-ngu",
              emoji: "👩‍🏫",
              title: "Đội ngũ & Nguồn nội dung",
              sub: "Chuẩn Cambridge Starters/Movers & kiểm duyệt 4 bước",
            },
            {
              href: "/hoi-dap",
              emoji: "❓",
              title: "Câu hỏi thường gặp",
              sub: "Giải đáp học phí, thiết bị, ngoại tuyến & bảo mật",
            },
            {
              href: "/quyen-rieng-tu",
              emoji: "🛡️",
              title: "Quyền riêng tư trẻ em",
              sub: "8 cam kết bảo vệ dữ liệu & đồng thuận phụ huynh",
            },
          ].map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="group rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 hover:border-sky-400 transition-all flex items-start gap-3"
            >
              <span className="text-2xl shrink-0">{card.emoji}</span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-sky-600 flex items-center gap-1">
                  {card.title}
                  <ArrowRight className="h-3.5 w-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                </p>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {card.sub}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. CURRICULUM OVERVIEW BY EXACT AGE GROUP */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-950 px-3.5 py-1 text-xs font-black text-amber-800 dark:text-amber-300">
            <BookOpen className="h-4 w-4" />
            Thống kê lộ trình 3.000 bài học (1.000 bài / mỗi độ tuổi)
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Bé tuổi nào — Học đúng 1.000 bài tuổi đó
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {AGE_GROUPS.map((stageKey) => {
            const meta = KID_STAGE_META[stageKey];
            const detail = AGE_PROGRAM_HIGHLIGHTS[stageKey];
            const stat = stageStats[stageKey];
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

                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 py-1.5">
                      <p className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                        {stat.easy}
                      </p>
                      <p className="text-[10px] font-bold text-slate-500">🌱 Dễ</p>
                    </div>
                    <div className="rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-900 py-1.5">
                      <p className="text-sm font-black text-sky-700 dark:text-sky-300">
                        {stat.medium}
                      </p>
                      <p className="text-[10px] font-bold text-slate-500">🌿 Vừa</p>
                    </div>
                    <div className="rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-900 py-1.5">
                      <p className="text-sm font-black text-violet-700 dark:text-violet-300">
                        {stat.hard}
                      </p>
                      <p className="text-[10px] font-bold text-slate-500">🌟 Khó</p>
                    </div>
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
                  <span>
                    {stat.total.toLocaleString("vi-VN")} bài • {stat.topicCount} chủ đề
                  </span>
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

      {/* 4. GUEST ONLY: FREE TRIAL SECTION */}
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
                Chọn đúng độ tuổi của bé để trải nghiệm ngay 1 bài học chuẩn.
                Sau khi học thử, đăng ký tài khoản miễn phí để mở trọn bộ 1.000
                bài học &amp; ghi danh trên Bảng xếp hạng XP!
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
                  Đăng ký tài khoản miễn phí để mở khóa 1.000 bài học cho bé!
                </h3>
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                  Tạo tài khoản miễn phí trong 30 giây để học trọn bộ 1.000 bài
                  từ Dễ đến Khó, tích lũy điểm kinh nghiệm (XP) và ghi danh vào
                  Bảng xếp hạng thành tích chung!
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                <Link
                  href="/auth/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-7 py-3.5 text-base font-black text-white hover:bg-sky-600"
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {selectedTrialLesson && (
                <article className="lg:col-span-6 flex flex-col justify-between rounded-3xl border-2 border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-900 p-6 shadow-md space-y-5">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <LessonCardArt
                        visualSeed={selectedTrialLesson.visualSeed}
                        emoji={selectedTrialLesson.iconEmoji}
                        lessonNumber={1}
                      />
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
                  </div>

                  <Link
                    href={`/bai-hoc/${selectedTrialLesson.slug}`}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-4 text-base font-black text-white hover:bg-emerald-600"
                  >
                    <span>🚀 Bắt đầu học thử bài này ngay</span>
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                </article>
              )}

              <div className="lg:col-span-6 flex flex-col justify-between rounded-3xl border-2 border-dashed border-amber-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 p-6 space-y-4">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-700 dark:text-amber-400">
                    <Lock className="h-3.5 w-3.5" />
                    Mở khóa sau khi đăng ký tài khoản miễn phí
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Trọn bộ 1.000 bài độ tuổi{" "}
                    {KID_STAGE_META[trialAge].ageRange} &amp; Bảng xếp hạng XP
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {lockedPreviewLessonsForTrialAge.map((lesson) => (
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
                            #{lesson.lessonNumber} • {lesson.title}
                          </p>
                          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            {lesson.topic} • +{lesson.xpReward} XP
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950 px-2.5 py-1 text-[11px] font-black text-amber-800 dark:text-amber-300">
                        <Lock className="h-3 w-3" />
                        Mở khóa
                      </span>
                    </Link>
                  ))}

                  <div className="rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-2.5 text-center text-xs font-black text-amber-800 dark:text-amber-300">
                    ✨ Và còn +{(stageStats[trialAge].total - 5).toLocaleString("vi-VN")}{" "}
                    bài học riêng biệt khác (20 chủ đề từ Dễ → Khó) đang chờ bé!
                  </div>
                </div>

                <Link
                  href="/auth/register"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3 text-sm font-black text-white hover:bg-sky-600"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Đăng ký mở khóa toàn bộ 1.000 bài →</span>
                </Link>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 5. LOGGED-IN ONLY: AI LESSON CREATOR BANNER */}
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
                Ngoài 1.000 bài học có sẵn, bé còn có thể tự tạo bài học theo sở
                thích riêng với giọng đọc chuẩn và phần thưởng XP!
              </p>
            </div>
          </div>

          <Link
            href="/ai-studio"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-violet-600 border-b-4 border-violet-800 px-5 py-3 text-sm font-black text-white hover:bg-violet-700"
          >
            <Wand2 className="h-4 w-4" />
            Mở Xưởng Bài Học AI
          </Link>
        </section>
      )}

      {/* 6. FACEBOOK COMMUNITY BANNER */}
      <FacebookCommunitySection />
    </div>
  );
}
