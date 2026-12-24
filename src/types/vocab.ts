export type TopicColor = "indigo" | "violet" | "emerald" | "amber" | "rose" | "sky";

export type TopicIconName =
  | "message"
  | "briefcase"
  | "plane"
  | "book"
  | "globe"
  | "sparkles";

export interface VocabWord {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  exampleEn: string;
  exampleVi: string;
}

export interface VocabTopic {
  id: string;
  title: string;
  englishTitle: string;
  description: string;
  level: string;
  icon: string;
  color: string;
  words: VocabWord[];
}

export interface VocabularyDataset {
  topics: VocabTopic[];
}

export interface TopicProgress {
  learnedWordIds: string[];
  bestScore: number;
  bestTotal: number;
  bestPercentage: number;
  quizAttempts: number;
  lastStudiedAt: string | null;
}

export interface LearningProgress {
  version: 1;
  topics: Record<string, TopicProgress>;
  dailyActivity?: Record<string, number>;
}
