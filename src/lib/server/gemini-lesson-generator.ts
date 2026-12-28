import { GoogleGenAI } from "@google/genai";
import {
  buildQuizFromCards,
  generateLocalAiKidLesson,
} from "@/lib/ai-lesson-engine";
import { KID_STAGE_META, type KidLesson, type KidStage } from "@/types/kids";

const CARD_BGS = [
  "bg-rose-50 border-rose-200",
  "bg-sky-50 border-sky-200",
  "bg-amber-50 border-amber-200",
  "bg-emerald-50 border-emerald-200",
  "bg-violet-50 border-violet-200",
];

// Fast, low-latency current Gemini models so serverless functions return in ~2–5s
// and NEVER hit Vercel's timeout.
const FAST_GEMINI_MODELS = [
  { name: "gemini-3.5-flash-lite", timeoutMs: 14_000 },
  { name: "gemini-3.1-flash-lite", timeoutMs: 12_000 },
] as const;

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

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${ms}ms`)),
      ms
    );
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

const LESSON_JSON_SCHEMA = {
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
};

export async function generateLessonWithGeminiFallback(params: {
  topic: string;
  stage: KidStage;
  style?: "cards" | "story" | "game";
}): Promise<{ lesson: KidLesson; engine: string }> {
  const { topic, stage, style } = params;
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    ""
  ).trim();

  if (apiKey) {
    const ai = new GoogleGenAI({ apiKey });
    const stageMeta = KID_STAGE_META[stage];
    const ageGuidance =
      stage === "preschool"
        ? "Trẻ mầm non 3 đến 5 tuổi chưa biết đọc: dùng 5 từ đơn thật ngắn gọn, quen thuộc; câu ví dụ cực ngắn 3 đến 5 chữ."
        : stage === "primary_1_2"
        ? "Trẻ tiểu học 6 đến 7 tuổi (lớp 1 và 2): 5 từ vựng rõ nghĩa, câu ví dụ 5 đến 8 chữ dễ đọc."
        : "Trẻ tiểu học 8 đến 10 tuổi (lớp 3 đến 5): 5 từ vựng phong phú, câu ví dụ tự nhiên 7 đến 11 chữ kèm phiên âm IPA chính xác.";

    const prompt = `Bạn là giáo viên tiếng Anh mầm non và tiểu học Việt Nam siêu thân thiện (Cô Thỏ AI).
Hãy tạo 1 bài học tiếng Anh vui nhộn, an toàn tuyệt đối cho trẻ em thuộc nhóm "${stageMeta.label}" về chủ đề: "${topic}".
Quy tắc:
- ${ageGuidance}
- 5 thẻ từ vựng tiếng Anh thông dụng nhất về chủ đề, mỗi thẻ gồm: word, ipa, 1 emoji minh họa rõ ràng duy nhất, meaningVi ngắn gọn, exampleEn và exampleVi.
- 3 câu truyện kể song ngữ ngắn gọn giữa các nhân vật đáng yêu (Thỏ Bông 🐰, Gấu Mật 🐻) lồng ghép các từ vựng vừa học.
- Lời chào mở đầu (aiTeacherIntro) ấm áp, ngắn gọn bằng tiếng Việt (không dùng ký hiệu lạ).
Chỉ trả về JSON đúng schema.`;

    for (const candidate of FAST_GEMINI_MODELS) {
      try {
        const interaction = await withTimeout(
          ai.interactions.create({
            model: candidate.name,
            input: prompt,
            store: false,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: LESSON_JSON_SCHEMA,
            },
          }),
          candidate.timeoutMs,
          candidate.name
        );

        const rawText = interaction.output_text;
        if (rawText) {
          const parsed = JSON.parse(rawText) as GeminiLessonJson;
          if (
            Array.isArray(parsed.vocabCards) &&
            parsed.vocabCards.length >= 3
          ) {
            const slugBase = topic
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/đ/g, "d")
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
              storyLines: (parsed.storyLines ?? [])
                .slice(0, 4)
                .map((s, idx) => ({
                  ...s,
                  id: `gem-s-${idx + 1}`,
                })),
              quiz: buildQuizFromCards(vocabCards),
              createdAt: new Date().toISOString(),
            };

            return { lesson, engine: candidate.name };
          }
        }
      } catch (err) {
        console.warn(
          `[AI Lesson] ${candidate.name} failed, trying next:`,
          err instanceof Error ? err.message : err
        );
      }
    }
  }

  const fallbackLesson = generateLocalAiKidLesson({ topic, stage, style });
  return { lesson: fallbackLesson, engine: "local-ai" };
}
