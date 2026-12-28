export type KidStage = "preschool" | "primary_1_2" | "primary_3_5";

export type MascotId = "bear" | "bunny" | "cat" | "fox" | "dino" | "panda";

export type ContactType = "email" | "phone";

export interface KidAccount {
  id: string;
  username?: string | null;
  childName: string;
  email?: string;
  parentContact: string;
  contactType: ContactType;
  role: "user" | "admin";
  plan?: "free" | "pro" | "vip";
  status?: "active" | "suspended";
  estimatedLevel?: "Pre-A1" | "A1" | "A2" | "B1" | "B2" | "C1" | null;
  completedLessonsCount?: number;
  verified: boolean;
  verifiedAt: string | null;
  stage: KidStage;
  mascot: MascotId;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export type PublicKidAccount = Omit<KidAccount, "passwordHash" | "salt">;

export interface KidVocabCard {
  id: string;
  word: string;
  ipa: string;
  emoji: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  cardBg: string;
}

export interface KidStoryLine {
  id: string;
  speaker: string;
  emoji: string;
  en: string;
  vi: string;
}

export interface KidQuizOption {
  label: string;
  emoji?: string;
}

export interface KidQuizItem {
  id: string;
  mode: "listen_pick" | "picture_word" | "fill_sentence";
  promptVi: string;
  audioText?: string;
  visualEmoji?: string;
  options: KidQuizOption[];
  correctLabel: string;
  praiseVi: string;
}

export interface KidLesson {
  slug: string;
  title: string;
  englishTitle: string;
  stage: KidStage;
  topic: string;
  iconEmoji: string;
  themeColor: "sky" | "amber" | "emerald" | "rose" | "violet" | "orange";
  durationMinutes: number;
  aiGenerated?: boolean;
  aiSource?: "gemini" | "local-ai";
  aiTeacherIntro: string;
  vocabCards: KidVocabCard[];
  storyLines: KidStoryLine[];
  quiz: KidQuizItem[];
  createdAt?: string;
}

export interface KidLessonSummary {
  slug: string;
  title: string;
  englishTitle: string;
  stage: KidStage;
  topic: string;
  iconEmoji: string;
  themeColor: KidLesson["themeColor"];
  durationMinutes: number;
  vocabCount: number;
  aiTeacherIntro: string;
  aiGenerated?: boolean;
  aiSource?: "gemini" | "local-ai";
}

export function toKidLessonSummary(lesson: KidLesson): KidLessonSummary {
  return {
    slug: lesson.slug,
    title: lesson.title,
    englishTitle: lesson.englishTitle,
    stage: lesson.stage,
    topic: lesson.topic,
    iconEmoji: lesson.iconEmoji,
    themeColor: lesson.themeColor,
    durationMinutes: lesson.durationMinutes,
    vocabCount: lesson.vocabCards?.length ?? 5,
    aiTeacherIntro: lesson.aiTeacherIntro,
    aiGenerated: lesson.aiGenerated,
    aiSource: lesson.aiSource,
  };
}

export interface KidProgressState {
  version: 3;
  starsByLesson: Record<string, number>;
  completedSlugs: string[];
  totalStars: number;
  streakDays: number;
  lastStudiedDate: string | null;
  reviewSessionsCount: number;
  lastPlacementLevel: "Pre-A1" | "A1" | "A2" | "B1" | "B2" | "C1" | null;
  lastPlacementScore: number | null;
  aiLessons: KidLesson[];
}

export const KID_STAGE_META: Record<
  KidStage,
  {
    label: string;
    shortLabel: string;
    ageRange: string;
    emoji: string;
    badgeClass: string;
    description: string;
  }
> = {
  preschool: {
    label: "Bé 3 – 5 tuổi (Mầm non)",
    shortLabel: "3 – 5 tuổi",
    ageRange: "3 – 5 tuổi",
    emoji: "🐣",
    badgeClass:
      "bg-amber-100 text-amber-800 border-amber-300",
    description:
      "Chạm 1 hình lớn — nghe 1 từ ngắn kèm giọng tiếng Việt dịu dàng. Làm quen màu sắc, con vật, trái cây không cần biết chữ.",
  },
  primary_1_2: {
    label: "Bé 6 – 7 tuổi (Lớp 1 – 2)",
    shortLabel: "6 – 7 tuổi",
    ageRange: "6 – 7 tuổi",
    emoji: "🎒",
    badgeClass:
      "bg-sky-100 text-sky-800 border-sky-300",
    description:
      "Ghi nhớ từ vựng gia đình, đồ dùng học tập, hình khối & số đếm qua truyện song ngữ và trò chơi nghe chọn hình.",
  },
  primary_3_5: {
    label: "Bé 8 – 10 tuổi (Lớp 3 – 5)",
    shortLabel: "8 – 10 tuổi",
    ageRange: "8 – 10 tuổi",
    emoji: "🚀",
    badgeClass:
      "bg-emerald-100 text-emerald-800 border-emerald-300",
    description:
      "Mở rộng mẫu câu giao tiếp hàng ngày, thời tiết, nghề nghiệp mơ ước, luyện phát âm chuẩn IPA và thử thách săn sao.",
  },
};

export const MASCOT_META: Record<
  MascotId,
  { name: string; emoji: string; bg: string; greeting: string }
> = {
  bunny: {
    name: "Thỏ Bông",
    emoji: "🐰",
    bg: "from-pink-400 to-rose-500",
    greeting: "Chào bé! Cùng Thỏ Bông nghe và đọc tiếng Anh nhé!",
  },
  bear: {
    name: "Gấu Mật",
    emoji: "🐻",
    bg: "from-amber-400 to-orange-500",
    greeting: "Gấu Mật sẵn sàng cùng bé săn thật nhiều sao vàng!",
  },
  dino: {
    name: "Khủng Long Xanh",
    emoji: "🦕",
    bg: "from-emerald-400 to-teal-500",
    greeting: "Gầm vui nào! Hôm nay bé thích học chủ đề gì?",
  },
  cat: {
    name: "Mèo Mướp",
    emoji: "🐱",
    bg: "from-sky-400 to-blue-500",
    greeting: "Meo meo! Chạm vào hình để nghe tiếng Anh thật rõ nhé!",
  },
  fox: {
    name: "Cáo Nhỏ",
    emoji: "🦊",
    bg: "from-orange-400 to-red-500",
    greeting: "Cáo Nhỏ sẽ kể cho bé nghe câu chuyện tiếng Anh cực hay!",
  },
  panda: {
    name: "Gấu Trúc",
    emoji: "🐼",
    bg: "from-violet-400 to-purple-500",
    greeting: "Chào bạn nhỏ! Học 5 phút mỗi ngày siêu giỏi luôn!",
  },
};
