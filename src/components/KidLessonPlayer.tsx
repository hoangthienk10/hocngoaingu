"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Gamepad2,
  Gift,
  Lock,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Star,
  Trophy,
  UserPlus,
  Volume2,
  VolumeX,
  Wand2,
  Zap,
} from "lucide-react";
import {
  LetterTileSpelling,
  VoiceRepeatButton,
} from "@/components/KidInteractiveExtras";
import { KidVocabVisual } from "@/components/KidVocabVisual";
import { useKidsAuth } from "@/context/KidsAuthContext";
import { useKidsProgress } from "@/hooks/use-kids-progress";
import {
  getOfflineLessonBySlug,
  isLessonSavedOffline,
  saveLessonOffline,
} from "@/lib/offline-lessons";
import {
  addStudiedCardsToSrs,
  addStudyMinutesToday,
  getTodayMinutesStudied,
  incrementLessonsToday,
  recordSrsMistake,
} from "@/lib/smart-review";
import {
  ensureVoicesLoaded,
  prefetchTtsBatch,
  speakEnglish,
  speakSequence,
  speakVietnamese,
  stopSpeaking,
  type SpeechStep,
} from "@/lib/speech";
import {
  getGuestLessonAccess,
  markGuestTrialCompleted,
  markGuestTrialStarted,
  readGuestTrialState,
  type GuestTrialState,
} from "@/lib/trial-access";
import {
  KID_DIFFICULTY_META,
  KID_STAGE_META,
  type KidLesson,
  type KidStage,
} from "@/types/kids";

interface KidLessonPlayerProps {
  slug: string;
  staticLesson: KidLesson | null;
}

export function KidLessonPlayer({ slug, staticLesson }: KidLessonPlayerProps) {
  const { account, isAuthReady } = useKidsAuth();
  const { progress, isReady, recordLessonStars } = useKidsProgress();

  const lesson: KidLesson | null =
    staticLesson ??
    (isReady ? progress.aiLessons.find((l) => l.slug === slug) ?? null : null) ??
    (typeof window !== "undefined" ? getOfflineLessonBySlug(slug) : null);

  const studyScope = account ? account.id : "guest";
  const [savedOffline, setSavedOffline] = useState(false);
  const [savingOffline, setSavingOffline] = useState(false);
  const [screenTimeExceeded, setScreenTimeExceeded] = useState(false);
  const [dailyLimitMinutes, setDailyLimitMinutes] = useState<number>(60);

  const [step, setStep] = useState<"cards" | "story" | "game">("cards");
  const [speechRate, setSpeechRate] = useState<0.78 | 0.94>(0.78);
  const [autoGuideEnabled, setAutoGuideEnabled] = useState(true);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Guest trial tracking (1 free trial lesson, then must register)
  const [guestTrial, setGuestTrial] = useState<GuestTrialState>({
    startedSlug: null,
    completedSlug: null,
    completedAt: null,
  });
  const [trialStateLoaded, setTrialStateLoaded] = useState(false);
  const [trialSessionActive, setTrialSessionActive] = useState(false);

  // Single-focus vocab carousel (1 word + 1 big illustration per frame!)
  const [vocabIndex, setVocabIndex] = useState(0);
  const [visitedVocab, setVisitedVocab] = useState<number[]>([0]);

  // Story playback (single-language EN or VI for instant response)
  const [isStoryPlaying, setIsStoryPlaying] = useState(false);
  const [storyLangMode, setStoryLangMode] = useState<"en" | "vi">("en");
  const [activeStoryIndex, setActiveStoryIndex] = useState(-1);
  const storySessionRef = useRef(0);
  const welcomedLessonRef = useRef<string | null>(null);

  // Game quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [gameFinished, setGameFinished] = useState(false);
  const [earnedStars, setEarnedStars] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);

  useEffect(() => {
    setGuestTrial(readGuestTrialState());
    setTrialStateLoaded(true);
    setSavedOffline(isLessonSavedOffline(slug));
  }, [slug]);

  // Track study minutes & respect parent daily screen-time limit
  useEffect(() => {
    if (!lesson || !account || account.role === "admin") return;
    let cancelled = false;
    fetch("/api/account/parent-controls")
      .then((r) => r.json())
      .then((d: { ok?: boolean; controls?: { dailyLimitMinutes?: number } }) => {
        if (!cancelled && d.ok && d.controls?.dailyLimitMinutes) {
          const limit = d.controls.dailyLimitMinutes;
          setDailyLimitMinutes(limit);
          if (getTodayMinutesStudied(studyScope) >= limit) {
            setScreenTimeExceeded(true);
          }
        }
      })
      .catch(() => {});

    const interval = setInterval(() => {
      const updatedMin = addStudyMinutesToday(studyScope, 1);
      if (updatedMin >= dailyLimitMinutes) {
        setScreenTimeExceeded(true);
      }
    }, 60_000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [account, dailyLimitMinutes, lesson, studyScope]);

  const stopAllAudio = useCallback(() => {
    storySessionRef.current += 1;
    stopSpeaking();
    setIsStoryPlaying(false);
    setActiveStoryIndex(-1);
    setSpeakingId(null);
  }, []);

  useEffect(() => {
    return () => {
      storySessionRef.current += 1;
      stopSpeaking();
    };
  }, []);

  const isLoggedIn = isAuthReady && Boolean(account);
  const isAdmin = account?.role === "admin";
  const accountStage: KidStage = account?.stage ?? "preschool";

  // Check access status for both Guests and Logged-in Kids
  const accessCheck = useMemo(() => {
    if (!lesson || !isAuthReady || !isReady || !trialStateLoaded) {
      return { status: "loading" as const };
    }

    // 1. Guest access: ONLY 1 designated free trial lesson before registration
    if (!account) {
      // Keep active trial session open through completion screen so kid sees their stars & registration CTA
      if (trialSessionActive) {
        return { status: "allowed" as const, isTrial: true };
      }
      const trialGate = getGuestLessonAccess(lesson.slug, guestTrial);
      if (!trialGate.allowed) {
        return {
          status: "guest_locked" as const,
          reason: trialGate.reason,
        };
      }
      return { status: "allowed" as const, isTrial: true };
    }

    // 2. Logged-in learner: STRICT age-group isolation (no jumping to other ages!)
    if (!isAdmin && lesson.stage !== accountStage) {
      return { status: "wrong_age" as const };
    }

    return { status: "allowed" as const, isTrial: false };
  }, [
    account,
    accountStage,
    guestTrial,
    isAdmin,
    isAuthReady,
    isReady,
    lesson,
    trialSessionActive,
    trialStateLoaded,
  ]);

  // Mark guest trial session active as soon as guest enters their allowed trial lesson
  useEffect(() => {
    if (
      lesson &&
      accessCheck.status === "allowed" &&
      accessCheck.isTrial &&
      !trialSessionActive
    ) {
      setTrialSessionActive(true);
      const updated = markGuestTrialStarted(lesson.slug);
      setGuestTrial(updated);
    }
  }, [accessCheck, lesson, trialSessionActive]);

  // Helper to speak snappy single-clip Vietnamese welcome upon entering lesson
  const playWelcomeGuidance = useCallback(
    (targetLesson: KidLesson) => {
      speakVietnamese(`Chào bé yêu! Cùng học bài ${targetLesson.title} nhé!`, {
        onStart: () => {
          setAutoplayBlocked(false);
          setSpeakingId("intro");
        },
        onEnd: () => {
          setSpeakingId(null);
        },
        onError: () => {
          setSpeakingId(null);
        },
        onBlocked: () => {
          setSpeakingId(null);
          setAutoplayBlocked(true);
        },
      });
    },
    []
  );

  // AGGRESSIVE BACKGROUND PREFETCH: Warm up current & upcoming card/story/quiz audio
  // so clicking ANY English/Vietnamese audio button plays INSTANTLY (0ms)!
  useEffect(() => {
    if (!lesson || accessCheck.status !== "allowed") return;
    const queue: Array<{ text: string; lang: "vi" | "en"; rate?: number }> = [];

    if (step === "cards") {
      // Prefetch current card + next 2 cards (only pre-baked static MP3s, 0 AI calls!)
      const cardsToWarm = lesson.vocabCards.slice(vocabIndex, vocabIndex + 3);
      for (const card of cardsToWarm) {
        queue.push({ text: card.word, lang: "en", rate: speechRate });
        queue.push({ text: card.meaningVi, lang: "vi" });
        queue.push({ text: card.exampleEn, lang: "en", rate: speechRate });
        queue.push({ text: card.exampleVi, lang: "vi" });
      }
      queue.push({ text: "Bé hãy đọc theo cô nào!", lang: "vi" });
      // Also warm the story intro prompt if near the last card
      if (vocabIndex >= lesson.vocabCards.length - 1) {
        queue.push({
          text: "Bây giờ chúng mình cùng nghe câu chuyện song ngữ thật vui nhé!",
          lang: "vi",
        });
      }
    } else if (step === "story") {
      for (const line of lesson.storyLines) {
        queue.push({ text: line.en, lang: "en", rate: speechRate });
        queue.push({ text: line.vi, lang: "vi" });
      }
    } else if (step === "game" && !gameFinished) {
      const upcoming = lesson.quiz.slice(quizIndex, quizIndex + 2);
      for (const q of upcoming) {
        queue.push({ text: q.promptVi, lang: "vi" });
        if (q.audioText) {
          queue.push({ text: q.audioText, lang: "en", rate: speechRate });
        }
        queue.push({ text: q.correctLabel, lang: "en", rate: 0.84 });
        queue.push({ text: q.praiseVi, lang: "vi" });
      }
    }

    prefetchTtsBatch(queue);
  }, [accessCheck.status, gameFinished, lesson, quizIndex, speechRate, step, vocabIndex]);

  // AUTO-PLAY VOICE GUIDANCE IMMEDIATELY UPON ENTERING LESSON
  useEffect(() => {
    if (!lesson || accessCheck.status !== "allowed" || !autoGuideEnabled) return;
    if (welcomedLessonRef.current === lesson.slug) return;
    welcomedLessonRef.current = lesson.slug;

    let cancelled = false;
    const startTimer = setTimeout(() => {
      void ensureVoicesLoaded(500).then(() => {
        if (cancelled) return;
        playWelcomeGuidance(lesson);
      });
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(startTimer);
    };
  }, [accessCheck.status, autoGuideEnabled, lesson, playWelcomeGuidance]);

  // If browser blocked autoplay on cold load, unlock automatically on the first tap anywhere
  useEffect(() => {
    if (!autoplayBlocked || !lesson || accessCheck.status !== "allowed") return;
    const unlockOnce = () => {
      setAutoplayBlocked(false);
      playWelcomeGuidance(lesson);
    };
    window.addEventListener("pointerdown", unlockOnce, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlockOnce);
    };
  }, [accessCheck.status, autoplayBlocked, lesson, playWelcomeGuidance]);

  // Auto-read gentle Vietnamese explanation if learner lands on a wrong-age lesson
  useEffect(() => {
    if (!lesson || accessCheck.status !== "wrong_age") return;
    const lessonAge = KID_STAGE_META[lesson.stage].ageRange;
    const myAge = KID_STAGE_META[accountStage].ageRange;
    const timer = setTimeout(() => {
      void ensureVoicesLoaded(400).then(() => {
        speakVietnamese(
          `Bài học này dành riêng cho các bạn ${lessonAge}. Bé đang học chương trình độ tuổi ${myAge}, mình cùng quay về học đúng các bài phù hợp với tuổi của bé nhé!`
        );
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [accessCheck.status, accountStage, lesson]);

  // Auto-read Vietnamese question prompt + English audio word in Quiz mode
  const currentQuiz = lesson?.quiz[quizIndex] ?? null;
  useEffect(() => {
    if (
      accessCheck.status !== "allowed" ||
      !autoGuideEnabled ||
      step !== "game" ||
      gameFinished ||
      !currentQuiz
    ) {
      return;
    }
    const timer = setTimeout(() => {
      const steps: SpeechStep[] = [
        {
          lang: "vi",
          text: currentQuiz.promptVi,
          pauseAfterMs: currentQuiz.audioText ? 480 : 0,
        },
      ];
      if (currentQuiz.audioText) {
        steps.push({
          lang: "en",
          text: currentQuiz.audioText,
          rate: speechRate,
        });
      }
      speakSequence(steps);
    }, 380);
    return () => {
      clearTimeout(timer);
    };
  }, [
    accessCheck.status,
    autoGuideEnabled,
    currentQuiz,
    gameFinished,
    quizIndex,
    speechRate,
    step,
  ]);

  // Focused quiz options: for preschool (3–5) keep max 3 large clear options to avoid visual overload
  const focusedQuizOptions = useMemo(() => {
    if (!currentQuiz || !lesson) return [];
    if (lesson.stage !== "preschool" || currentQuiz.options.length <= 3) {
      return currentQuiz.options;
    }
    const correct = currentQuiz.options.find(
      (o) => o.label === currentQuiz.correctLabel
    );
    const others = currentQuiz.options
      .filter((o) => o.label !== currentQuiz.correctLabel)
      .slice(0, 2);
    return correct
      ? [others[0], correct, others[1]].filter(Boolean)
      : currentQuiz.options.slice(0, 3);
  }, [currentQuiz, lesson]);

  if (!lesson) {
    if (!isReady || !isAuthReady) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-slate-500 font-bold">
          Đang mở bài học vui của bé...
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <div className="text-5xl">🐰</div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
          Không tìm thấy bài học này rồi!
        </h1>
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
          Bé hãy quay về trang chủ chọn bài học đúng độ tuổi nhé.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            href="/"
            className="rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2.5 text-sm font-black text-white"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  if (accessCheck.status === "loading") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-slate-500 font-bold">
        Đang chuẩn bị bài học cho bé...
      </div>
    );
  }

  const stageMeta = KID_STAGE_META[lesson.stage];

  // ====================================================================
  // GATE 1: GUEST REGISTRATION REQUIRED (AFTER TRIAL OR NON-TRIAL LESSON)
  // ====================================================================
  if (accessCheck.status === "guest_locked") {
    const isAfterTrial = accessCheck.reason === "trial_finished";
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-[2rem] border-2 border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 p-7 sm:p-9 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
            <Lock className="h-10 w-10" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 px-3 py-0.5 text-xs font-black text-amber-800 dark:text-amber-300">
              {isAfterTrial
                ? "🎉 Đã hoàn thành bài học thử miễn phí"
                : "🔒 Nội dung dành cho thành viên"}
            </span>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              {isAfterTrial
                ? "Đăng ký tài khoản để tiếp tục học cùng bé!"
                : "Đăng ký tài khoản để mở khóa bài học này!"}
            </h1>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
              {isAfterTrial
                ? "Bé vừa hoàn thành phần học thử miễn phí rồi! Phụ huynh hãy đăng ký tài khoản miễn phí để mở toàn bộ kho bài học theo đúng độ tuổi của bé, Xưởng tạo bài học AI và lưu tiến độ sao vàng."
                : "Bài học này nằm trong kho bài học chính thức dành cho thành viên. Phụ huynh có thể đăng ký miễn phí trong 30 giây hoặc quay lại Góc học thử trên trang chủ để trải nghiệm trước 1 bài mẫu!"}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href={`/auth/register?next=${encodeURIComponent(`/bai-hoc/${lesson.slug}`)}`}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3.5 text-sm font-black text-white hover:bg-sky-600"
            >
              <UserPlus className="h-4 w-4" />
              Đăng ký miễn phí ngay
            </Link>
            <Link
              href={`/auth/login?next=${encodeURIComponent(`/bai-hoc/${lesson.slug}`)}`}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-5 py-3.5 text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
            >
              Đã có tài khoản? Đăng nhập
            </Link>
          </div>

          {!isAfterTrial && (
            <div className="pt-1">
              <Link
                href="/#hoc-thu"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                <Gift className="h-3.5 w-3.5" />
                Quay lại Góc học thử 1 bài miễn phí trên trang chủ
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ====================================================================
  // GATE 2: STRICT AGE-GROUP LOCK (NO CROSS-AGE ACCESS!)
  // ====================================================================
  if (accessCheck.status === "wrong_age") {
    const myAgeMeta = KID_STAGE_META[accountStage];
    const wrongAgeSpeech = `Bài học này dành riêng cho các bạn độ tuổi ${stageMeta.ageRange}. Bé ${
      account?.childName ?? ""
    } đang học chương trình độ tuổi ${
      myAgeMeta.ageRange
    }. Mình cùng quay về học đúng các bài phù hợp với tuổi của bé nhé!`;

    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-[2rem] border-2 border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-7 sm:p-9 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-sky-100 dark:bg-sky-950 text-4xl">
            {myAgeMeta.emoji}
          </div>

          <div className="space-y-2">
            <span
              className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-extrabold ${stageMeta.badgeClass}`}
            >
              🎯 Bài học riêng của độ tuổi {stageMeta.ageRange}
            </span>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              Bé tuổi nào — Học đúng bài tuổi đó nhé!
            </h1>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
              Bài <strong>&ldquo;{lesson.title}&rdquo;</strong> được thiết kế
              riêng cho độ tuổi <strong>{stageMeta.ageRange}</strong>. Tài khoản
              của bé <strong>{account?.childName}</strong> đang học chương trình{" "}
              <strong>{myAgeMeta.label}</strong> — hãy tập trung học đúng độ
              tuổi của mình để đạt hiệu quả tốt nhất nhé!
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={() => speakVietnamese(wrongAgeSpeech)}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-200 bg-amber-50 px-4 py-2 text-xs font-black text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              <Volume2 className="h-4 w-4" />
              🇻🇳 Nghe Cô Thỏ giải thích
            </button>
          </div>

          <div className="pt-2">
            <Link
              href="/"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3.5 text-sm sm:text-base font-black text-white hover:bg-emerald-600"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay về kho bài học {myAgeMeta.shortLabel} của bé
            </Link>
          </div>

          <p className="text-[11px] font-bold text-slate-400">
            Phụ huynh cần cập nhật lại độ tuổi của bé? Hãy điều chỉnh trong mục{" "}
            <Link
              href="/ho-so"
              className="text-sky-600 dark:text-sky-400 underline"
            >
              Góc của bé
            </Link>
            .
          </p>
        </div>
      </div>
    );
  }

  const isGuestTrialMode = accessCheck.isTrial;
  const currentCard =
    lesson.vocabCards[vocabIndex] ?? lesson.vocabCards[0] ?? null;

  const handleSpeakEn = (text: string, id: string, customRate?: number) => {
    storySessionRef.current += 1;
    setIsStoryPlaying(false);
    setAutoplayBlocked(false);
    setSpeakingId(id);
    speakEnglish(text, {
      rate: customRate ?? speechRate,
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId((prev) => (prev === id ? null : prev)),
      onError: () => setSpeakingId(null),
    });
  };

  const handleSpeakVi = (text: string, id: string) => {
    storySessionRef.current += 1;
    setIsStoryPlaying(false);
    setAutoplayBlocked(false);
    setSpeakingId(id);
    speakVietnamese(text, {
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId((prev) => (prev === id ? null : prev)),
      onError: () => setSpeakingId(null),
    });
  };

  const goToVocab = (nextIdx: number) => {
    stopAllAudio();
    const bounded = Math.max(0, Math.min(lesson.vocabCards.length - 1, nextIdx));
    setVocabIndex(bounded);
    setVisitedVocab((prev) =>
      prev.includes(bounded) ? prev : [...prev, bounded]
    );

    // Auto-read ONLY the newly focused English word immediately (0ms single clip!)
    const targetCard = lesson.vocabCards[bounded];
    if (autoGuideEnabled && targetCard) {
      setTimeout(() => {
        setSpeakingId(`en-${targetCard.id}`);
        speakEnglish(targetCard.word, {
          rate: speechRate,
          onStart: () => setSpeakingId(`en-${targetCard.id}`),
          onEnd: () =>
            setSpeakingId((prev) =>
              prev === `en-${targetCard.id}` ? null : prev
            ),
          onError: () => setSpeakingId(null),
        });
      }, 120);
    }
  };

  const switchStep = (nextStep: "cards" | "story" | "game") => {
    stopAllAudio();
    setStep(nextStep);
    if (autoGuideEnabled && nextStep === "story") {
      setTimeout(() => {
        speakVietnamese(
          "Bây giờ chúng mình cùng nghe câu chuyện song ngữ thật vui nhé!"
        );
      }, 120);
    }
  };

  const playStoryFrom = (startIdx: number, lang: "en" | "vi") => {
    const sid = ++storySessionRef.current;
    setStoryLangMode(lang);
    setIsStoryPlaying(true);

    const steps: SpeechStep[] = [];
    const stepLineMap: number[] = [];

    for (let i = startIdx; i < lesson.storyLines.length; i++) {
      const line = lesson.storyLines[i];
      const isLastLine = i === lesson.storyLines.length - 1;
      steps.push({
        lang,
        text: lang === "en" ? line.en : line.vi,
        rate: lang === "en" ? speechRate : 1.0,
        pauseAfterMs: isLastLine ? 0 : 480,
      });
      stepLineMap.push(i);
    }

    speakSequence(steps, {
      onStepStart: (stepIdx) => {
        if (storySessionRef.current === sid) {
          setActiveStoryIndex(stepLineMap[stepIdx] ?? -1);
        }
      },
      onComplete: () => {
        if (storySessionRef.current === sid) {
          setIsStoryPlaying(false);
          setActiveStoryIndex(-1);
        }
      },
      onError: () => {
        if (storySessionRef.current === sid) {
          setIsStoryPlaying(false);
          setActiveStoryIndex(-1);
        }
      },
    });
  };

  const handleSelectQuizOption = (label: string) => {
    if (!currentQuiz || selectedOpt !== null) return;
    setSelectedOpt(label);
    const isCorrect = label === currentQuiz.correctLabel;
    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      speakVietnamese(currentQuiz.praiseVi);
    } else {
      const missedCard = lesson.vocabCards.find(
        (c) => c.word === currentQuiz.correctLabel
      );
      if (missedCard) {
        recordSrsMistake(studyScope, lesson.stage, lesson.slug, missedCard);
      }
      speakEnglish(currentQuiz.correctLabel, { rate: speechRate });
    }
  };

  const handleNextQuiz = () => {
    stopAllAudio();
    if (quizIndex + 1 < lesson.quiz.length) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOpt(null);
    } else {
      const ratio =
        lesson.quiz.length > 0 ? correctCount / lesson.quiz.length : 1;
      const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1;
      const score = Math.round(ratio * 100);
      const alreadyCompleted = progress.completedSlugs.includes(lesson.slug);
      setEarnedStars(stars);
      const gainedXp = recordLessonStars(lesson.slug, stars, {
        score,
        isReview: alreadyCompleted,
        difficulty: lesson.difficulty ?? "easy",
      });
      setEarnedXp(gainedXp);
      addStudiedCardsToSrs(studyScope, lesson.stage, lesson.slug, lesson.vocabCards);
      incrementLessonsToday(studyScope);
      addStudyMinutesToday(studyScope, Math.max(2, lesson.durationMinutes));

      if (isGuestTrialMode) {
        const doneState = markGuestTrialCompleted(lesson.slug);
        setGuestTrial(doneState);
      }

      setGameFinished(true);
      speakVietnamese(
        isGuestTrialMode
          ? `Hoan hô! Bé đã hoàn thành bài học thử miễn phí và giành được ${stars} trên 3 sao vàng! Ba mẹ hãy đăng ký tài khoản miễn phí để mở khóa toàn bộ các bài học hay tiếp theo cho bé nhé!`
          : `Hoan hô! Bé giành được ${stars} trên 3 sao vàng. Bé thật là xuất sắc!`
      );
    }
  };

  const handleRestartGame = () => {
    stopAllAudio();
    setQuizIndex(0);
    setSelectedOpt(null);
    setCorrectCount(0);
    setGameFinished(false);
  };

  const handleSaveOffline = async () => {
    if (savingOffline) return;
    setSavingOffline(true);
    try {
      const res = await saveLessonOffline(lesson);
      if (res.ok) setSavedOffline(true);
    } finally {
      setSavingOffline(false);
    }
  };

  if (screenTimeExceeded && !isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-14">
        <div className="rounded-[2rem] border-2 border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 p-8 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-100 dark:bg-amber-950 text-amber-600">
            <Clock className="h-9 w-9" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Bé đã học đủ {dailyLimitMinutes} phút hôm nay rồi! 🌙
          </h1>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
            Theo cài đặt bảo vệ mắt của Ba Mẹ, hôm nay bé nghỉ ngơi, uống nước
            và vận động nhé. Ngày mai mình cùng học tiếp nha!
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Link
              href="/phu-huynh"
              className="rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3 text-sm font-black text-white"
            >
              Phụ huynh điều chỉnh thời lượng
            </Link>
            <Link
              href="/"
              className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 px-5 py-3 text-sm font-extrabold text-slate-700 dark:text-slate-200"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-9 space-y-6">
      {/* Top Back Bar + Auto-Guide Toggle + Speed Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <Link
          href="/"
          onClick={stopAllAudio}
          className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          {isLoggedIn ? "Về bài học của bé" : "Về trang chủ"}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {/* Auto Voice Guide Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = !autoGuideEnabled;
              setAutoGuideEnabled(next);
              if (!next) stopAllAudio();
            }}
            className={`inline-flex items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
              autoGuideEnabled
                ? "border-amber-300 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500"
            }`}
          >
            {autoGuideEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span>{autoGuideEnabled ? "Tự hướng dẫn: BẬT" : "Tự hướng dẫn: TẮT"}</span>
          </button>

          {/* Speed Selector: Turtle Slow vs Bunny Normal */}
          <div className="inline-flex items-center gap-1 rounded-2xl border-2 border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setSpeechRate(0.78)}
              className={`rounded-xl px-2.5 py-1 text-xs font-extrabold transition-colors cursor-pointer ${
                speechRate === 0.78
                  ? "bg-emerald-500 text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              🐢 Chậm
            </button>
            <button
              type="button"
              onClick={() => setSpeechRate(0.94)}
              className={`rounded-xl px-2.5 py-1 text-xs font-extrabold transition-colors cursor-pointer ${
                speechRate === 0.94
                  ? "bg-sky-500 text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              🐇 Vừa
            </button>
          </div>
        </div>
      </div>

      {/* Autoplay Fallback Banner (Only shown if mobile browser paused initial auto-speech) */}
      {autoplayBlocked && (
        <button
          type="button"
          onClick={() => {
            setAutoplayBlocked(false);
            playWelcomeGuidance(lesson);
          }}
          className="w-full flex items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-100 via-orange-50 to-amber-100 dark:from-amber-950 dark:to-orange-950 px-4 py-3 text-sm font-black text-amber-900 dark:text-amber-200 shadow-xs animate-pulse cursor-pointer"
        >
          <Volume2 className="h-5 w-5 text-orange-600 shrink-0" />
          <span>🐰 Chạm vào đây để Cô Thỏ cất tiếng hướng dẫn bé học nhé!</span>
        </button>
      )}

      {/* Compact Lesson Header + Vietnamese Voice Intro */}
      <header className="rounded-[2rem] border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-amber-50 dark:bg-slate-800 border-2 border-amber-200 dark:border-slate-700 text-4xl">
            {lesson.iconEmoji}
          </div>
          <div className="space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {typeof lesson.lessonNumber === "number" && (
                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-black text-slate-700 dark:text-slate-200">
                  Bài #{lesson.lessonNumber}
                </span>
              )}
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-extrabold ${stageMeta.badgeClass}`}
              >
                {stageMeta.emoji} {stageMeta.label}
              </span>
              {lesson.difficulty && (
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-black ${KID_DIFFICULTY_META[lesson.difficulty].badgeClass}`}
                >
                  {KID_DIFFICULTY_META[lesson.difficulty].emoji}{" "}
                  {KID_DIFFICULTY_META[lesson.difficulty].shortLabel}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950 px-2.5 py-0.5 text-xs font-black text-amber-800 dark:text-amber-300">
                <Zap className="h-3 w-3" />+{lesson.xpReward ?? 50} XP
              </span>
              {isGuestTrialMode && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-0.5 text-xs font-black text-white">
                  <Gift className="h-3 w-3" />
                  Bài học thử miễn phí
                </span>
              )}
              {lesson.aiGenerated && (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-3 py-0.5 text-xs font-black text-white">
                  <Sparkles className="h-3 w-3" />
                  Bài học AI
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {lesson.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 flex-1">
                🐰 {lesson.aiTeacherIntro}
              </p>
              <button
                type="button"
                onClick={() => playWelcomeGuidance(lesson)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-black transition-colors cursor-pointer ${
                  speakingId === "intro"
                    ? "border-amber-500 bg-amber-500 text-white"
                    : "border-amber-200 dark:border-slate-700 bg-amber-50 dark:bg-slate-800 text-amber-800 dark:text-amber-300 hover:bg-amber-100"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                🇻🇳 Nghe hướng dẫn
              </button>
              <button
                type="button"
                disabled={savingOffline}
                onClick={() => void handleSaveOffline()}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-black transition-colors cursor-pointer ${
                  savedOffline
                    ? "border-emerald-300 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                    : "border-sky-200 dark:border-slate-700 bg-sky-50 dark:bg-slate-800 text-sky-700 dark:text-sky-300 hover:bg-sky-100"
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                {savingOffline
                  ? "Đang lưu..."
                  : savedOffline
                  ? "✓ Đã lưu ngoại tuyến"
                  : "Lưu học ngoại tuyến"}
              </button>
            </div>
          </div>
        </div>

        {/* 3 Big Step Tabs */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={() => switchStep("cards")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 py-3 px-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
              step === "cards"
                ? "bg-sky-500 border-sky-600 text-white shadow-xs"
                : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-sky-50"
            }`}
          >
            <Volume2 className="h-4 w-4 shrink-0" />
            <span>1. Học từng từ</span>
          </button>

          <button
            type="button"
            onClick={() => switchStep("story")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 py-3 px-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
              step === "story"
                ? "bg-orange-500 border-orange-600 text-white shadow-xs"
                : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-orange-50"
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>2. Truyện kể</span>
          </button>

          <button
            type="button"
            onClick={() => switchStep("game")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 py-3 px-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
              step === "game"
                ? "bg-emerald-500 border-emerald-600 text-white shadow-xs"
                : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-emerald-50"
            }`}
          >
            <Gamepad2 className="h-4 w-4 shrink-0" />
            <span>3. Săn sao ⭐</span>
          </button>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* STEP 1: SINGLE-FOCUS VOCABULARY (1 WORD — 1 GIANT ILLUSTRATION)      */}
      {/* ==================================================================== */}
      {step === "cards" && currentCard && (
        <section className="space-y-5">
          {/* Top Progress Dots */}
          <div className="flex items-center justify-between gap-3 px-1">
            <span className="rounded-full bg-sky-100 dark:bg-sky-950 px-3.5 py-1 text-xs font-black text-sky-800 dark:text-sky-300">
              Từ {vocabIndex + 1} / {lesson.vocabCards.length} • Tập trung 1 từ
            </span>
            <div className="flex items-center gap-1.5">
              {lesson.vocabCards.map((c, idx) => {
                const isActive = idx === vocabIndex;
                const isDone = visitedVocab.includes(idx);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Xem từ số ${idx + 1}: ${c.word}`}
                    onClick={() => goToVocab(idx)}
                    className={`h-3.5 rounded-full transition-all cursor-pointer ${
                      isActive
                        ? "w-9 bg-sky-500"
                        : isDone
                        ? "w-3.5 bg-emerald-400"
                        : "w-3.5 bg-slate-200 dark:bg-slate-700"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* SINGLE LARGE FOCUSED FLASHCARD */}
          <div
            className={`rounded-[2.25rem] border-2 border-b-4 p-6 sm:p-8 shadow-sm space-y-6 transition-all ${currentCard.cardBg} dark:bg-slate-900 dark:border-slate-700`}
          >
            {/* Giant 1-Picture Illustration Frame */}
            <button
              type="button"
              onClick={() =>
                handleSpeakEn(currentCard.word, `en-${currentCard.id}`)
              }
              className={`relative w-full h-52 sm:h-60 rounded-[2rem] bg-white dark:bg-slate-950 border-2 border-white dark:border-slate-800 shadow-inner flex flex-col items-center justify-center gap-2 overflow-hidden transition-transform active:scale-[0.99] cursor-pointer ${
                speakingId === `en-${currentCard.id}`
                  ? "ring-4 ring-sky-400 scale-[1.01]"
                  : "hover:ring-4 hover:ring-amber-200"
              }`}
            >
              <span className="pointer-events-none absolute top-4 left-6 text-2xl opacity-35">
                ☁️
              </span>
              <span className="pointer-events-none absolute top-5 right-7 text-xl opacity-45">
                ✨
              </span>
              <span className="pointer-events-none absolute bottom-4 right-6 text-2xl opacity-35">
                🌟
              </span>
              {/* Subtle pastel storybook horizon backdrop */}
              <svg
                aria-hidden="true"
                viewBox="0 0 400 90"
                className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-16 opacity-35 dark:opacity-15"
                preserveAspectRatio="none"
              >
                <path
                  d="M0,65 Q100,20 200,55 T400,45 L400,90 L0,90 Z"
                  fill="#bae6fd"
                />
                <path
                  d="M0,78 Q120,42 240,72 T400,64 L400,90 L0,90 Z"
                  fill="#bbf7d0"
                />
              </svg>

              <KidVocabVisual
                word={currentCard.word}
                emoji={currentCard.emoji}
                visualSeed={currentCard.visualSeed ?? currentCard.id}
                label={currentCard.meaningVi}
                size="lg"
              />
              <span className="relative z-10 inline-flex items-center gap-1 rounded-full bg-sky-50 dark:bg-sky-950 px-3 py-0.5 text-[11px] font-extrabold text-sky-700 dark:text-sky-300">
                <Volume2 className="h-3.5 w-3.5" />
                Chạm vào hình để nghe Tiếng Anh
              </span>
            </button>

            {/* Word & Vietnamese Meaning (Centered, Large, Uncluttered) */}
            <div className="text-center space-y-1.5">
              <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white">
                {currentCard.word}
              </h2>
              {lesson.stage !== "preschool" && (
                <p className="font-mono text-sm font-bold text-slate-500 dark:text-slate-400">
                  {currentCard.ipa}
                </p>
              )}
              <p className="text-2xl sm:text-3xl font-black text-orange-600 dark:text-orange-400 pt-1">
                {currentCard.meaningVi}
              </p>
            </div>

            {/* 2 Big Instant Audio Buttons (English OR Vietnamese — 0ms response!) */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  handleSpeakEn(currentCard.word, `en-${currentCard.id}`)
                }
                className={`inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-4 text-base font-black transition-all active:translate-y-0.5 cursor-pointer ${
                  speakingId === `en-${currentCard.id}`
                    ? "bg-sky-600 border-sky-800 text-white ring-4 ring-sky-200"
                    : "bg-sky-500 border-sky-700 text-white hover:bg-sky-600"
                }`}
              >
                <Volume2 className="h-5 w-5" />
                <span>🔊 Tiếng Anh</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSpeakVi(currentCard.meaningVi, `vi-${currentCard.id}`)
                }
                className={`inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-4 text-base font-black transition-all active:translate-y-0.5 cursor-pointer ${
                  speakingId === `vi-${currentCard.id}`
                    ? "bg-amber-600 border-amber-800 text-white ring-4 ring-amber-200"
                    : "bg-amber-500 border-amber-700 text-white hover:bg-amber-600"
                }`}
              >
                <Volume2 className="h-5 w-5" />
                <span>🇻🇳 Tiếng Việt</span>
              </button>
            </div>

            {/* Single Clean Example Sentence Strip */}
            <div className="rounded-2xl bg-white/95 dark:bg-slate-950/90 border border-amber-100 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  &ldquo;{currentCard.exampleEn}&rdquo;
                </p>
                <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400">
                  👉 {currentCard.exampleVi}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakEn(
                      currentCard.exampleEn,
                      `ex-en-${currentCard.id}`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-sky-100 dark:bg-sky-950 px-3 py-2 text-xs font-black text-sky-800 dark:text-sky-300 hover:bg-sky-200 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Câu Anh
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakVi(
                      currentCard.exampleVi,
                      `ex-vi-${currentCard.id}`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-100 dark:bg-amber-950 px-3 py-2 text-xs font-black text-amber-800 dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Câu Việt
                </button>
              </div>
            </div>

            {/* Free Voice Speaking Practice (all ages) + Letter-Tile Spelling (6–10 ages only) */}
            <VoiceRepeatButton
              word={currentCard.word}
              speechRate={speechRate}
            />
            {lesson.stage !== "preschool" && (
              <LetterTileSpelling
                word={currentCard.word}
                meaningVi={currentCard.meaningVi}
              />
            )}
          </div>

          {/* Big Prev / Next Card Controls */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={vocabIndex === 0}
              onClick={() => goToVocab(vocabIndex - 1)}
              className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3.5 text-sm font-black text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Từ trước</span>
            </button>

            {vocabIndex + 1 < lesson.vocabCards.length ? (
              <button
                type="button"
                onClick={() => goToVocab(vocabIndex + 1)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-7 py-3.5 text-base font-black text-white hover:bg-sky-600 active:translate-y-0.5 cursor-pointer"
              >
                <span>Từ tiếp theo</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchStep("story")}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 border-b-4 border-orange-700 px-7 py-3.5 text-base font-black text-white hover:bg-orange-600 active:translate-y-0.5 cursor-pointer"
              >
                <span>Sang Truyện kể song ngữ 📖</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* STEP 2: BILINGUAL MINI STORY WITH EN + VI VOICE                      */}
      {/* ==================================================================== */}
      {step === "story" && (
        <section className="rounded-[2rem] border-2 border-orange-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                📖 Truyện kể của bé
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                Chọn nghe toàn bộ truyện bằng Tiếng Anh hoặc Tiếng Việt
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isStoryPlaying ? (
                <button
                  type="button"
                  onClick={stopAllAudio}
                  className="inline-flex items-center gap-2 rounded-2xl bg-rose-500 border-b-4 border-rose-700 px-5 py-2.5 text-sm font-black text-white hover:bg-rose-600 active:translate-y-0.5 cursor-pointer"
                >
                  <Pause className="h-4 w-4" />
                  Tạm dừng ({storyLangMode === "en" ? "Tiếng Anh" : "Tiếng Việt"})
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => playStoryFrom(0, "en")}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-4 py-2.5 text-xs sm:text-sm font-black text-white hover:bg-sky-600 active:translate-y-0.5 cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    🔊 Nghe Tiếng Anh
                  </button>
                  <button
                    type="button"
                    onClick={() => playStoryFrom(0, "vi")}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-500 border-b-4 border-amber-700 px-4 py-2.5 text-xs sm:text-sm font-black text-white hover:bg-amber-600 active:translate-y-0.5 cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    🇻🇳 Nghe Tiếng Việt
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {lesson.storyLines.map((line, idx) => {
              const active = activeStoryIndex === idx;
              return (
                <div
                  key={line.id}
                  className={`flex flex-col sm:flex-row sm:items-center gap-3.5 rounded-3xl border-2 p-4 sm:p-5 transition-all ${
                    active
                      ? "border-orange-400 bg-orange-50 dark:bg-orange-950/40 ring-4 ring-orange-100 dark:ring-orange-950"
                      : "border-amber-100 dark:border-slate-800 bg-amber-50/40 dark:bg-slate-950/40"
                  }`}
                >
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-slate-900 border-2 border-amber-100 dark:border-slate-800 text-2xl">
                      {line.emoji}
                    </div>
                    <div className="space-y-1 flex-1 min-w-0">
                      <span className="text-xs font-black text-orange-600 dark:text-orange-400">
                        {line.speaker}
                      </span>
                      <p className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                        {line.en}
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                        {line.vi}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSpeakEn(line.en, `st-en-${line.id}`)}
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-100 dark:bg-sky-950 px-3 py-2 text-xs font-black text-sky-800 dark:text-sky-300 hover:bg-sky-200 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Anh
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSpeakVi(line.vi, `st-vi-${line.id}`)}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-100 dark:bg-amber-950 px-3 py-2 text-xs font-black text-amber-800 dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Việt
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => switchStep("game")}
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-7 py-3.5 text-base font-black text-white hover:bg-emerald-600 active:translate-y-0.5 cursor-pointer"
            >
              <span>Chơi trò chơi săn Sao vàng! ⭐</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* STEP 3: STAR-HUNTING MINI GAME (WITH VIETNAMESE VOICE PROMPTS)       */}
      {/* ==================================================================== */}
      {step === "game" && (
        <section className="rounded-[2rem] border-2 border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs">
          {gameFinished ? (
            <div className="text-center space-y-6 py-4">
              <div className="flex justify-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-14 w-14 transition-transform ${
                      n <= earnedStars
                        ? "fill-amber-400 text-amber-500 scale-110"
                        : "text-slate-200 dark:text-slate-700"
                    }`}
                  />
                ))}
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                  Hoan hô! Bé giành được {earnedStars}/3 Sao vàng! 🎉
                </h2>
                <p className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                  Bé trả lời đúng {correctCount}/{lesson.quiz.length} câu hỏi.
                  Thật là xuất sắc!
                </p>
                {earnedXp > 0 && (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-1.5 text-sm font-black text-white shadow-xs">
                    <Zap className="h-4 w-4 fill-white" />
                    <span>+{earnedXp} điểm kinh nghiệm (XP)!</span>
                  </div>
                )}
              </div>

              {isGuestTrialMode ? (
                /* POST-TRIAL MANDATORY REGISTRATION CALL-TO-ACTION */
                <div className="rounded-3xl border-2 border-sky-200 dark:border-sky-800 bg-gradient-to-br from-sky-50 via-white to-amber-50 dark:from-sky-950/60 dark:to-slate-900 p-6 space-y-4 max-w-lg mx-auto">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950 px-3 py-0.5 text-xs font-black text-amber-800 dark:text-amber-300">
                      <Lock className="h-3.5 w-3.5" />
                      Kết thúc bài học thử miễn phí
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                      Đăng ký tài khoản để mở khóa toàn bộ kho bài học &amp; AI!
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                      Phụ huynh hãy đăng ký tài khoản miễn phí để lưu sao vàng
                      của bé, mở khóa tất cả các bài học chuẩn độ tuổi và trải
                      nghiệm Xưởng tạo bài học AI nhé!
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                    <Link
                      href="/auth/register"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-6 py-3.5 text-sm sm:text-base font-black text-white hover:bg-sky-600"
                    >
                      <UserPlus className="h-4 w-4" />
                      Đăng ký tài khoản miễn phí
                    </Link>
                    <Link
                      href="/auth/login"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-3 text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                    >
                      Đăng nhập
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleRestartGame}
                    className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Chơi lại lần nữa
                  </button>
                  <Link
                    href="/ai-studio"
                    className="inline-flex items-center gap-2 rounded-2xl bg-violet-500 border-b-4 border-violet-700 px-5 py-3 text-sm font-black text-white hover:bg-violet-600"
                  >
                    <Wand2 className="h-4 w-4" />
                    Tạo bài học AI ✨
                  </Link>
                  <Link
                    href="/bang-xep-hang"
                    className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 border-b-4 border-amber-700 px-5 py-3 text-sm font-black text-white hover:bg-amber-600"
                  >
                    <Trophy className="h-4 w-4" />
                    Xem Bảng xếp hạng
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3 text-sm font-black text-white hover:bg-sky-600"
                  >
                    Về bài học của bé →
                  </Link>
                </div>
              )}
            </div>
          ) : currentQuiz ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-100 dark:bg-emerald-950 px-3.5 py-1 text-xs font-black text-emerald-800 dark:text-emerald-300">
                  Câu hỏi {quizIndex + 1} / {lesson.quiz.length}
                </span>
                <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
                  ⭐ Đúng: {correctCount}
                </span>
              </div>

              <div className="text-center space-y-4">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  {currentQuiz.promptVi}
                </h2>

                {currentQuiz.visualEmoji && (
                  <div className="mx-auto flex h-32 w-40 items-center justify-center rounded-3xl bg-amber-50 dark:bg-slate-800 border-2 border-amber-200 dark:border-slate-700 p-2 shadow-xs">
                    <KidVocabVisual
                      word={currentQuiz.correctLabel}
                      emoji={currentQuiz.visualEmoji}
                      visualSeed={currentQuiz.visualSeed ?? currentQuiz.id}
                      label={currentQuiz.correctLabel}
                      size="md"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleSpeakVi(currentQuiz.promptVi, `qv-${currentQuiz.id}`)
                    }
                    className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-300 bg-amber-50 dark:bg-amber-950 px-4 py-2.5 text-xs sm:text-sm font-black text-amber-800 dark:text-amber-300 hover:bg-amber-100 cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                    🇻🇳 Nghe câu hỏi
                  </button>

                  {currentQuiz.audioText && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSpeakEn(
                          currentQuiz.audioText!,
                          `qe-${currentQuiz.id}`
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2.5 text-sm sm:text-base font-black text-white hover:bg-sky-600 active:translate-y-0.5 cursor-pointer"
                    >
                      <Volume2 className="h-5 w-5" />
                      <span>🔊 Nghe từ tiếng Anh</span>
                    </button>
                  )}
                </div>
              </div>

              <div
                className={`grid gap-3 sm:gap-4 ${
                  focusedQuizOptions.length === 3
                    ? "grid-cols-1 sm:grid-cols-3"
                    : "grid-cols-2"
                }`}
              >
                {focusedQuizOptions.map((opt) => {
                  const isPicked = selectedOpt === opt.label;
                  const isRight = opt.label === currentQuiz.correctLabel;
                  let cls =
                    "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-sky-400 hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white";
                  if (selectedOpt !== null) {
                    if (isRight) {
                      cls =
                        "border-emerald-500 bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 ring-4 ring-emerald-200";
                    } else if (isPicked && !isRight) {
                      cls =
                        "border-rose-400 bg-rose-100 dark:bg-rose-950 text-rose-900 dark:text-rose-200";
                    } else {
                      cls =
                        "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 opacity-45";
                    }
                  }

                  return (
                    <button
                      key={opt.label}
                      type="button"
                      disabled={selectedOpt !== null}
                      onClick={() => handleSelectQuizOption(opt.label)}
                      className={`flex flex-col items-center justify-center gap-2 rounded-3xl border-2 border-b-4 p-5 text-center transition-all ${
                        selectedOpt === null
                          ? "cursor-pointer active:translate-y-0.5"
                          : "cursor-default"
                      } ${cls}`}
                    >
                      {opt.emoji && (
                        <KidVocabVisual
                          word={opt.label}
                          emoji={opt.emoji}
                          visualSeed={opt.visualSeed}
                          label={opt.label}
                          size="sm"
                        />
                      )}
                      <span className="text-lg sm:text-xl font-black">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border-2 border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4">
                  <div className="flex items-center gap-2.5 text-sm sm:text-base font-extrabold text-slate-800 dark:text-slate-100">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    <span>
                      {selectedOpt === currentQuiz.correctLabel
                        ? currentQuiz.praiseVi
                        : `Đáp án đúng là "${currentQuiz.correctLabel}" nhé! ${currentQuiz.praiseVi}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextQuiz}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-5 py-2.5 text-sm font-black text-white hover:bg-emerald-600 cursor-pointer"
                  >
                    <span>
                      {quizIndex + 1 < lesson.quiz.length
                        ? "Câu tiếp theo"
                        : "Nhận Sao vàng ⭐"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
