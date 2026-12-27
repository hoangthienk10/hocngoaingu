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
    label: "Mầm non (3 – 5 tuổi)",
    shortLabel: "Mầm non",
    ageRange: "3 – 5 tuổi",
    emoji: "🐣",
    badgeClass:
      "bg-amber-100 text-amber-800 border-amber-300",
    description:
      "Chạm hình lớn nghe phát âm chậm, làm quen màu sắc, con vật, trái cây qua trò chơi vui.",
  },
  primary_1_2: {
    label: "Tiểu học • Lớp 1 – 2",
    shortLabel: "Lớp 1 – 2",
    ageRange: "6 – 8 tuổi",
    emoji: "🎒",
    badgeClass:
      "bg-sky-100 text-sky-800 border-sky-300",
    description:
      "Ghi nhớ từ vựng trường lớp, gia đình, ghép câu ngắn và nghe truyện song ngữ dễ hiểu.",
  },
  primary_3_5: {
    label: "Tiểu học • Lớp 3 – 5",
    shortLabel: "Lớp 3 – 5",
    ageRange: "8 – 11 tuổi",
    emoji: "🚀",
    badgeClass:
      "bg-emerald-100 text-emerald-800 border-emerald-300",
    description:
      "Mở rộng mẫu câu giao tiếp, đọc hiểu đoạn ngắn, phát âm chuẩn IPA và thử thách săn sao.",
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
