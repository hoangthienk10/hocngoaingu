export type UserRole = "student" | "admin";

export type AudienceGroup =
  | "primary"
  | "middle"
  | "high"
  | "university"
  | "working";

export type EnglishLevel = "beginner" | "intermediate" | "advanced";

export type AvatarColor =
  | "indigo"
  | "violet"
  | "emerald"
  | "amber"
  | "rose"
  | "sky";

export type CoverTheme =
  | "aurora"
  | "ocean"
  | "sunset"
  | "forest"
  | "midnight";

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: UserRole;
  audienceGroup: AudienceGroup;
  level: EnglishLevel;
  dailyGoal: number;
  headline: string;
  bio: string;
  interests: string[];
  avatarColor: AvatarColor;
  coverTheme: CoverTheme;
  honoredTitle?: string | null;
  createdAt: string;
}

export type PublicUser = Omit<UserAccount, "passwordHash" | "salt">;

export const AUDIENCE_LABELS: Record<AudienceGroup, string> = {
  primary: "Tiểu học",
  middle: "Trung học cơ sở",
  high: "Trung học phổ thông",
  university: "Đại học",
  working: "Người đi làm",
};

export const AUDIENCE_META: Record<
  AudienceGroup,
  {
    label: string;
    shortLabel: string;
    ageRange: string;
    trackSlug: string;
    description: string;
    cefrRange: string;
  }
> = {
  primary: {
    label: "Học sinh Tiểu học",
    shortLabel: "Tiểu học",
    ageRange: "6 – 11 tuổi",
    trackSlug: "tieu-hoc-vui-hoc",
    description:
      "Làm quen phát âm chuẩn, từ vựng trường học – gia đình và mẫu câu ngắn trực quan, sinh động.",
    cefrRange: "Pre-A1 → A1+",
  },
  middle: {
    label: "Học sinh Trung học cơ sở",
    shortLabel: "THCS",
    ageRange: "11 – 15 tuổi",
    trackSlug: "thcs-nen-tang-vung",
    description:
      "Củng cố ngữ pháp cốt lõi, nghe-đọc tình huống hàng ngày và xây dựng nền tảng giao tiếp tự tin.",
    cefrRange: "A1 → A2+",
  },
  high: {
    label: "Học sinh Trung học phổ thông",
    shortLabel: "THPT",
    ageRange: "15 – 18 tuổi",
    trackSlug: "thpt-chinh-phuc-hoc-thuat",
    description:
      "Phát triển kỹ năng đọc hiểu học thuật, viết câu phức chuẩn xác và chuẩn bị nền tảng thi chứng chỉ.",
    cefrRange: "A2 → B1+/B2",
  },
  university: {
    label: "Sinh viên Đại học",
    shortLabel: "Đại học",
    ageRange: "18 – 22 tuổi",
    trackSlug: "dai-hoc-hoc-thuat-va-nghe-nghiep",
    description:
      "Thuyết trình học thuật, viết email trao đổi giảng viên/học bổng và phỏng vấn thực tập tiếng Anh.",
    cefrRange: "B1 → B2+",
  },
  working: {
    label: "Người đã đi làm",
    shortLabel: "Người đi làm",
    ageRange: "22+ tuổi",
    trackSlug: "giao-tiep-cong-so",
    description:
      "Họp nhóm, báo cáo tiến độ, viết email khách hàng và thương lượng deadline chuyên nghiệp.",
    cefrRange: "B1 → C1",
  },
};

export const LEVEL_LABELS: Record<EnglishLevel, string> = {
  beginner: "Cơ bản (A1 - A2)",
  intermediate: "Trung cấp (B1 - B2)",
  advanced: "Nâng cao (C1+)",
};

export const AVATAR_COLOR_CLASSES: Record<AvatarColor, string> = {
  indigo: "from-indigo-500 to-blue-600",
  violet: "from-violet-500 to-purple-600",
  emerald: "from-emerald-500 to-teal-600",
  amber: "from-amber-500 to-orange-500",
  rose: "from-rose-500 to-pink-600",
  sky: "from-sky-500 to-cyan-600",
};

export const COVER_THEME_CLASSES: Record<
  CoverTheme,
  { label: string; gradient: string }
> = {
  aurora: {
    label: "Cực quang Indigo",
    gradient: "from-indigo-600 via-violet-600 to-fuchsia-600",
  },
  ocean: {
    label: "Đại dương Xanh",
    gradient: "from-sky-500 via-blue-600 to-indigo-700",
  },
  sunset: {
    label: "Hoàng hôn Ấm",
    gradient: "from-amber-500 via-orange-500 to-rose-600",
  },
  forest: {
    label: "Rừng Ngọc bích",
    gradient: "from-emerald-500 via-teal-600 to-cyan-700",
  },
  midnight: {
    label: "Đêm Sâu",
    gradient: "from-slate-800 via-indigo-900 to-slate-900",
  },
};
