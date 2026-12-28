import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  createSupabaseAdminClient,
  createSupabaseAnonClient,
  createSupabaseUserClient,
  hasSupabaseServiceRole,
  isSupabaseConfigured,
} from "@/lib/server/supabase";
import type {
  KidLesson,
  KidQuizItem,
  KidStage,
  KidStoryLine,
  KidVocabCard,
} from "@/types/kids";

const DB_DIR = path.join(process.cwd(), ".data");
const LESSONS_FILE = path.join(DB_DIR, "custom-lessons-db.json");

export interface CustomLessonRecord extends KidLesson {
  id: string;
  isPublished: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCustomLessonInput {
  slug?: string;
  title: string;
  englishTitle: string;
  stage: KidStage;
  topic: string;
  iconEmoji: string;
  themeColor: KidLesson["themeColor"];
  durationMinutes: number;
  aiTeacherIntro: string;
  vocabCards: KidVocabCard[];
  storyLines: KidStoryLine[];
  quiz: KidQuizItem[];
  isPublished?: boolean;
}

interface SupabaseCustomLessonRow {
  id: string;
  slug: string;
  title: string;
  english_title: string;
  stage: KidStage;
  topic: string;
  icon_emoji: string;
  theme_color: KidLesson["themeColor"];
  duration_minutes: number;
  ai_teacher_intro: string;
  vocab_cards: KidVocabCard[];
  story_lines: KidStoryLine[];
  quiz: KidQuizItem[];
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

function mapSupabaseLesson(row: SupabaseCustomLessonRow): CustomLessonRecord {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    englishTitle: row.english_title,
    stage: row.stage,
    topic: row.topic,
    iconEmoji: row.icon_emoji || "📚",
    themeColor: row.theme_color || "sky",
    durationMinutes: row.duration_minutes || 5,
    aiTeacherIntro: row.ai_teacher_intro || "",
    vocabCards: Array.isArray(row.vocab_cards) ? row.vocab_cards : [],
    storyLines: Array.isArray(row.story_lines) ? row.story_lines : [],
    quiz: Array.isArray(row.quiz) ? row.quiz : [],
    isPublished: Boolean(row.is_published),
    createdBy: row.created_by ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function slugifyVietnamese(raw: string): string {
  const cleaned = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned || "bai-hoc-moi";
}

function readLocalCustomLessons(): CustomLessonRecord[] {
  try {
    if (!fs.existsSync(LESSONS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(LESSONS_FILE, "utf8"));
    return Array.isArray(parsed) ? (parsed as CustomLessonRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalCustomLessons(items: CustomLessonRecord[]): void {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(LESSONS_FILE, JSON.stringify(items, null, 2), "utf8");
  } catch {
    // Ignore read-only fs errors
  }
}

function getAdminSupabaseClient(sbAccessToken?: string) {
  if (sbAccessToken) return createSupabaseUserClient(sbAccessToken);
  if (hasSupabaseServiceRole()) return createSupabaseAdminClient();
  throw new Error("Thiếu phiên quản trị hợp lệ.");
}

export async function listPublishedCustomLessonsRepo(): Promise<KidLesson[]> {
  if (!isSupabaseConfigured()) {
    return readLocalCustomLessons().filter((l) => l.isPublished);
  }

  try {
    const anon = createSupabaseAnonClient();
    const { data, error } = await anon
      .from("custom_lessons")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return (data as SupabaseCustomLessonRow[]).map(mapSupabaseLesson);
  } catch {
    return [];
  }
}

export async function getPublishedCustomLessonBySlugRepo(
  slug: string
): Promise<KidLesson | null> {
  if (!isSupabaseConfigured()) {
    return (
      readLocalCustomLessons().find(
        (l) => l.slug === slug && l.isPublished
      ) ?? null
    );
  }

  try {
    const anon = createSupabaseAnonClient();
    const { data, error } = await anon
      .from("custom_lessons")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error || !data) return null;
    return mapSupabaseLesson(data as SupabaseCustomLessonRow);
  } catch {
    return null;
  }
}

export async function listAllCustomLessonsAdminRepo(
  sbAccessToken?: string
): Promise<CustomLessonRecord[]> {
  if (!isSupabaseConfigured()) {
    return readLocalCustomLessons().sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  const client = getAdminSupabaseClient(sbAccessToken);
  const { data, error } = await client
    .from("custom_lessons")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Không thể tải danh sách bài học.");
  }

  return ((data ?? []) as SupabaseCustomLessonRow[]).map(mapSupabaseLesson);
}

export async function createCustomLessonRepo(
  input: CreateCustomLessonInput,
  createdBy: string,
  sbAccessToken?: string
): Promise<CustomLessonRecord> {
  const baseSlug = slugifyVietnamese(input.slug || input.title);
  const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
  const now = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const record: CustomLessonRecord = {
      id: crypto.randomUUID(),
      slug: uniqueSlug,
      title: input.title.trim(),
      englishTitle: input.englishTitle.trim() || "Fun English Lesson",
      stage: input.stage,
      topic: input.topic.trim() || "Mở rộng",
      iconEmoji: input.iconEmoji.trim() || "📚",
      themeColor: input.themeColor,
      durationMinutes: input.durationMinutes || 5,
      aiTeacherIntro: input.aiTeacherIntro.trim(),
      vocabCards: input.vocabCards,
      storyLines: input.storyLines,
      quiz: input.quiz,
      isPublished: input.isPublished ?? true,
      createdBy,
      createdAt: now,
      updatedAt: now,
    };
    const items = readLocalCustomLessons();
    items.unshift(record);
    writeLocalCustomLessons(items);
    return record;
  }

  const client = getAdminSupabaseClient(sbAccessToken);
  const { data, error } = await client
    .from("custom_lessons")
    .insert({
      slug: uniqueSlug,
      title: input.title.trim(),
      english_title: input.englishTitle.trim() || "Fun English Lesson",
      stage: input.stage,
      topic: input.topic.trim() || "Mở rộng",
      icon_emoji: input.iconEmoji.trim() || "📚",
      theme_color: input.themeColor,
      duration_minutes: Math.max(1, Math.min(60, input.durationMinutes || 5)),
      ai_teacher_intro: input.aiTeacherIntro.trim(),
      vocab_cards: input.vocabCards,
      story_lines: input.storyLines,
      quiz: input.quiz,
      is_published: input.isPublished ?? true,
      created_by: createdBy,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Không thể xuất bản bài học mới.");
  }

  return mapSupabaseLesson(data as SupabaseCustomLessonRow);
}

export async function toggleCustomLessonPublishedRepo(
  id: string,
  isPublished: boolean,
  sbAccessToken?: string
): Promise<CustomLessonRecord> {
  if (!isSupabaseConfigured()) {
    const items = readLocalCustomLessons();
    const idx = items.findIndex((x) => x.id === id);
    if (idx === -1) throw new Error("Không tìm thấy bài học.");
    items[idx] = {
      ...items[idx],
      isPublished,
      updatedAt: new Date().toISOString(),
    };
    writeLocalCustomLessons(items);
    return items[idx];
  }

  const client = getAdminSupabaseClient(sbAccessToken);
  const { data, error } = await client
    .from("custom_lessons")
    .update({
      is_published: isPublished,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Không thể cập nhật trạng thái bài học.");
  }

  return mapSupabaseLesson(data as SupabaseCustomLessonRow);
}

export async function deleteCustomLessonRepo(
  id: string,
  sbAccessToken?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const items = readLocalCustomLessons().filter((x) => x.id !== id);
    writeLocalCustomLessons(items);
    return;
  }

  const client = getAdminSupabaseClient(sbAccessToken);
  const { error } = await client.from("custom_lessons").delete().eq("id", id);
  if (error) {
    throw new Error(error.message || "Không thể xóa bài học.");
  }
}
