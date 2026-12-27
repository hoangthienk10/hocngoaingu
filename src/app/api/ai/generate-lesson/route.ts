import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  buildQuizFromCards,
  generateLocalAiKidLesson,
} from "@/lib/ai-lesson-engine";
import { getServerSessionContext } from "@/lib/server/require-admin";
import { KID_STAGE_META, type KidLesson, type KidStage } from "@/types/kids";

const CARD_BGS = [
  "bg-rose-50 border-rose-200",
  "bg-sky-50 border-sky-200",
  "bg-amber-50 border-amber-200",
  "bg-emerald-50 border-emerald-200",
  "bg-violet-50 border-violet-200",
];

interface GeminiLessonJson {
  title: string;
  englishTitle: string;
  iconEmoji: string;
  aiTeacherIntro: string;
  vocabCards: {
    word: string;
    ipa: string;
    emoji: string;
    meaningVi: string;
    exampleEn: string;
    exampleVi: string;
  }[];
  storyLines: {
    speaker: string;
    emoji: string;
    en: string;
    vi: string;
  }[];
}

export async function POST(request: Request) {
  try {
    const session = await getServerSessionContext();
    if (!session) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Vui lòng đăng ký hoặc đăng nhập tài khoản để sử dụng Xưởng tạo bài học AI!",
        },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      topic?: string;
      stage?: KidStage;
      style?: "cards" | "story" | "game";
    };

    const topic = (body.topic ?? "").trim();
    if (topic.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Bé hoặc phụ huynh hãy nhập chủ đề muốn học nhé!" },
        { status: 400 }
      );
    }

    const requestedStage: KidStage =
      body.stage === "preschool" ||
      body.stage === "primary_1_2" ||
      body.stage === "primary_3_5"
        ? body.stage
        : session.user.stage;

    // Strict age enforcement: learners can only generate lessons for their own age group
    const stage: KidStage =
      session.user.role === "admin" ? requestedStage : session.user.stage;

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const stageLabel = KID_STAGE_META[stage].label;

        const prompt = `Bạn là giáo viên tiếng Anh tiểu học và mầm non Việt Nam cực kỳ thân thiện (Cô Thỏ AI).
Hãy tạo 1 bài học tiếng Anh siêu vui, an toàn và phù hợp độ tuổi "${stageLabel}" về chủ đề: "${topic}".
Yêu cầu:
- 5 từ vựng tiếng Anh thông dụng nhất, kèm phiên âm IPA chuẩn, 1 emoji minh họa rõ ràng, nghĩa tiếng Việt ngắn gọn, câu ví dụ tiếng Anh dễ hiểu cho trẻ nhỏ và bản dịch tiếng Việt.
- 3 câu chuyện kể song ngữ ngắn gọn giữa các nhân vật đáng yêu (Thỏ Bông 🐰, Gấu Mật 🐻) lồng ghép các từ vựng vừa học.
- Lời chào mở đầu (aiTeacherIntro) ấm áp bằng tiếng Việt.
Chỉ trả về JSON đúng schema.`;

        const interaction = await ai.interactions.create({
          model: "gemini-helium",
          input: prompt,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                title: { type: "string" },
                englishTitle: { type: "string" },
                iconEmoji: { type: "string" },
                aiTeacherIntro: { type: "string" },
                vocabCards: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      word: { type: "string" },
                      ipa: { type: "string" },
                      emoji: { type: "string" },
                      meaningVi: { type: "string" },
                      exampleEn: { type: "string" },
                      exampleVi: { type: "string" },
                    },
                    required: [
                      "word",
                      "ipa",
                      "emoji",
                      "meaningVi",
                      "exampleEn",
                      "exampleVi",
                    ],
                  },
                },
                storyLines: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      speaker: { type: "string" },
                      emoji: { type: "string" },
                      en: { type: "string" },
                      vi: { type: "string" },
                    },
                    required: ["speaker", "emoji", "en", "vi"],
                  },
                },
              },
              required: [
                "title",
                "englishTitle",
                "iconEmoji",
                "aiTeacherIntro",
                "vocabCards",
                "storyLines",
              ],
            },
          },
        });

        const rawText = interaction.output_text;
        if (rawText) {
          const parsed = JSON.parse(rawText) as GeminiLessonJson;
          if (parsed.vocabCards && parsed.vocabCards.length >= 3) {
            const slugBase = topic
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "")
              .slice(0, 30);

            const vocabCards = parsed.vocabCards.slice(0, 5).map((c, idx) => ({
              ...c,
              id: `gem-v-${idx + 1}`,
              cardBg: CARD_BGS[idx % CARD_BGS.length],
            }));

            const lesson: KidLesson = {
              slug: `ai-${slugBase || "lesson"}-${Date.now().toString(36).slice(-4)}`,
              title: parsed.title,
              englishTitle: parsed.englishTitle,
              stage,
              topic,
              iconEmoji: parsed.iconEmoji || "✨",
              themeColor: "sky",
              durationMinutes: stage === "preschool" ? 5 : 7,
              aiGenerated: true,
              aiSource: "gemini",
              aiTeacherIntro: parsed.aiTeacherIntro,
              vocabCards,
              storyLines: (parsed.storyLines ?? []).map((s, idx) => ({
                ...s,
                id: `gem-s-${idx + 1}`,
              })),
              quiz: buildQuizFromCards(vocabCards),
              createdAt: new Date().toISOString(),
            };

            return NextResponse.json({
              ok: true,
              lesson,
              engine: "gemini-helium",
            });
          }
        }
      } catch (err) {
        console.warn(
          "[AI Lesson] Gemini call failed, falling back to local AI engine:",
          err
        );
      }
    }

    const fallbackLesson = generateLocalAiKidLesson({
      topic,
      stage,
      style: body.style,
    });

    return NextResponse.json({
      ok: true,
      lesson: fallbackLesson,
      engine: "local-ai",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể tạo bài học AI lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
