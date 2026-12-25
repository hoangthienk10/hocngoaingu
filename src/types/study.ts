import type { AudienceGroup } from "@/types/user";

export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1";

export type StudySkill = "listening" | "reading" | "vocabulary" | "grammar";

export interface TrackStage {
  id: string;
  title: string;
  description: string;
  lessonSlugs: string[];
}

export interface LearningTrack {
  slug: string;
  title: string;
  subtitle: string;
  goal: string;
  audienceGroup: AudienceGroup;
  targetLevel: CefrLevel;
  recommendedFor: CefrLevel[];
  estimatedWeeks: number;
  color: "indigo" | "emerald" | "violet" | "amber" | "sky" | "rose";
  stages: TrackStage[];
}

export interface TranscriptSentence {
  id: string;
  speaker: string;
  text: string;
  translation: string;
  startSec: number;
  endSec: number;
}

export interface GlossaryEntry {
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
}

export interface LessonKeyItem {
  id: string;
  term: string;
  ipa: string;
  itemType: "vocab" | "structure";
  meaningVi: string;
  usageNote: string;
  exampleEn: string;
  exampleVi: string;
}

export type ExerciseType =
  | "multiple_choice"
  | "fill_blank"
  | "reorder_sentence";

export interface LessonExercise {
  id: string;
  type: ExerciseType;
  skill: StudySkill;
  prompt: string;
  contextSentence?: string;
  options?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  scrambledTokens?: string[];
  hint?: string;
  explanationVi: string;
}

export interface Lesson {
  slug: string;
  title: string;
  subtitle: string;
  trackSlug: string;
  audienceGroup: AudienceGroup;
  orderInTrack: number;
  topic: string;
  level: CefrLevel;
  skills: StudySkill[];
  durationMinutes: number;
  passScorePercent: number;
  objective: string;
  isFreePreview: boolean;
  published?: boolean;
  audio: {
    src: string | null;
    durationSec: number;
    fallbackLabel: string;
  };
  transcript: TranscriptSentence[];
  glossary: GlossaryEntry[];
  keyItems: LessonKeyItem[];
  exercises: LessonExercise[];
  nextLessonSlug: string | null;
}

export interface PlacementQuestion {
  id: string;
  skill: StudySkill;
  level: CefrLevel;
  prompt: string;
  passage?: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
}

export type SrsRating = "forgot" | "vague" | "remembered";

export interface SavedVocabItem {
  id: string;
  term: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  lessonSlug?: string;
  lessonTitle?: string;
  savedAt: string;
  lastReviewedAt: string | null;
  nextReviewAt: string;
  rating: SrsRating | "new";
  reviewCount: number;
}

export interface WrongAnswerItem {
  id: string;
  sourceType: "lesson" | "placement" | "daily_check";
  sourceSlug: string;
  sourceTitle: string;
  exerciseId: string;
  skill: StudySkill;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  options?: string[];
  explanationVi: string;
  recordedAt: string;
  resolved: boolean;
}

export interface PlacementResult {
  estimatedCefr: CefrLevel;
  baselineScore: number;
  score: number;
  total: number;
  scorePercent: number;
  skillScores: Record<
    StudySkill,
    { correct: number; total: number; percent: number }
  >;
  strengths: StudySkill[];
  weaknesses: StudySkill[];
  recommendedTrackSlug: string;
  audienceGroup?: AudienceGroup;
  completedAt: string;
}

export interface LessonProgressRecord {
  slug: string;
  completed: boolean;
  passedTest: boolean;
  bestQuizPercent: number;
  completedAt: string | null;
  lastOpenedAt: string;
  quizCorrect: number;
  quizTotal: number;
  minutesLogged: number;
}

export interface DailyCheckRecord {
  dateKey: string;
  score: number;
  total: number;
  completedAt: string;
}

export interface StudyState {
  version: 2;
  placementResult: PlacementResult | null;
  lessons: Record<string, LessonProgressRecord>;
  lastActiveLessonSlug: string | null;
  notebook: SavedVocabItem[];
  wrongAnswers: WrongAnswerItem[];
  dailyMinutes: Record<string, number>;
  dailyCheckHistory: Record<string, DailyCheckRecord>;
  xp: number;
  skillStats: Record<StudySkill, { correct: number; total: number }>;
  reviewSessionsCompleted: number;
}

export const SKILL_LABELS: Record<StudySkill, string> = {
  listening: "Nghe hiểu",
  reading: "Đọc hiểu",
  vocabulary: "Từ vựng",
  grammar: "Ngữ pháp",
};

export const CEFR_SCORE_BANDS: {
  level: CefrLevel;
  min: number;
  max: number;
  label: string;
}[] = [
  { level: "A1", min: 0, max: 199, label: "Sơ khởi (A1)" },
  { level: "A2", min: 200, max: 399, label: "Sơ cấp (A2)" },
  { level: "B1", min: 400, max: 599, label: "Trung cấp (B1)" },
  { level: "B2", min: 600, max: 799, label: "Trên trung cấp (B2)" },
  { level: "C1", min: 800, max: 1000, label: "Nâng cao (C1)" },
];
