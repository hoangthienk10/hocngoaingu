import { NextResponse } from "next/server";
import { buildQuizFromCards } from "@/lib/ai-lesson-engine";
import {
  createCustomLessonRepo,
  listAllCustomLessonsAdminRepo,
} from "@/lib/server/custom-lessons-store";
import { generateLessonWithGeminiFallback } from "@/lib/server/gemini-lesson-generator";
import { requireAdmin } from "@/lib/server/require-admin";
import type {
  KidLesson,
  KidQuizItem,
  KidStage,
  KidStoryLine,
  KidVocabCard,
} from "@/types/kids";

export const runtime = "nodejs";
export const maxDuration = 45;

const VALID_STAGES: KidStage[] = ["preschool", "primary_1_2", "primary_3_5"];
const VALID_COLORS: KidLesson["themeColor"][] = [
  "sky",
  "amber",
  "emerald",
  "rose",
  "violet",
  "orange",
];

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  try {
    const lessons = await listAllCustomLessonsAdminRepo(
      guard.session.sbAccessToken
    );
    return NextResponse.json({ ok: true, lessons });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách bài học CMS.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  try {
    const body = (await request.json()) as {
      action?: "draft" | "publish";
      topic?: string;
      stage?: KidStage;
      title?: string;
      englishTitle?: string;
      iconEmoji?: string;
      themeColor?: KidLesson["themeColor"];
      durationMinutes?: number;
      aiTeacherIntro?: string;
      vocabCards?: KidVocabCard[];
      storyLines?: KidStoryLine[];
      quiz?: KidQuizItem[];
      isPublished?: boolean;
    };

    const stage: KidStage =
      body.stage && VALID_STAGES.includes(body.stage)
        ? body.stage
        : "preschool";

    // AI draft generation for Admin before publishing (uses live Gemini AI with local fallback)
    if (body.action === "draft") {
      const topic = (body.topic ?? "").trim();
      if (topic.length < 2) {
        return NextResponse.json(
          { ok: false, error: "Hãy nhập chủ đề (tối thiểu 2 ký tự) để AI soạn nháp." },
          { status: 400 }
        );
      }
      const { lesson: draft, engine } = await generateLessonWithGeminiFallback({
        topic,
        stage,
      });
      return NextResponse.json({ ok: true, draft, engine });
    }

    // Publish custom lesson to Supabase CMS
    const title = (body.title ?? "").trim();
    if (title.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Tiêu đề bài học cần ít nhất 2 ký tự." },
        { status: 400 }
      );
    }

    const vocabCards = Array.isArray(body.vocabCards)
      ? body.vocabCards.filter((c) => c.word?.trim() && c.meaningVi?.trim())
      : [];

    if (vocabCards.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Bài học cần ít nhất 2 thẻ từ vựng hợp lệ." },
        { status: 400 }
      );
    }

    const themeColor =
      body.themeColor && VALID_COLORS.includes(body.themeColor)
        ? body.themeColor
        : "sky";

    const storyLines =
      Array.isArray(body.storyLines) && body.storyLines.length > 0
        ? body.storyLines
        : [
            {
              id: `st-${Date.now()}-1`,
              speaker: "Thỏ Bông",
              emoji: "🐰",
              en: `Hello! Today we learn about ${vocabCards[0].word} and ${vocabCards[1].word}!`,
              vi: `Xin chào! Hôm nay chúng mình học về ${vocabCards[0].meaningVi} và ${vocabCards[1].meaningVi}!`,
            },
          ];

    const quiz =
      Array.isArray(body.quiz) && body.quiz.length > 0
        ? body.quiz
        : buildQuizFromCards(vocabCards);

    const lesson = await createCustomLessonRepo(
      {
        title,
        englishTitle: (body.englishTitle ?? title).trim(),
        stage,
        topic: (body.topic ?? title).trim(),
        iconEmoji: (body.iconEmoji ?? "📚").trim() || "📚",
        themeColor,
        durationMinutes: Number(body.durationMinutes) || 5,
        aiTeacherIntro:
          (body.aiTeacherIntro ?? "").trim() ||
          `Chào bé yêu! Hôm nay cô Thỏ sẽ cùng bé khám phá bài học ${title} thật vui nhé!`,
        vocabCards,
        storyLines,
        quiz,
        isPublished: body.isPublished ?? true,
      },
      guard.user.id,
      guard.session.sbAccessToken
    );

    return NextResponse.json({ ok: true, lesson }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error ? err.message : "Không thể lưu bài học mới.",
      },
      { status: 500 }
    );
  }
}
