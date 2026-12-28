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

export async function generateLessonWithGeminiFallback(params: {
  topic: string;
  stage: KidStage;
  style?: "cards" | "story" | "game";
}): Promise<{ lesson: KidLesson; engine: "gemini-helium" | "local-ai" }> {
  const { topic, stage, style } = params;
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    ""
  ).trim();

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const stageMeta = KID_STAGE_META[stage];
      const ageGuidance =
        stage === "preschool"
          ? "Trẻ mầm non 3–5 tuổi chưa biết đọc: dùng 5 từ đơn thật ngắn gọn, quen thuộc; câu ví dụ cực ngắn 3–5 chữ."
          : stage === "primary_1_2"
          ? "Trẻ tiểu học 6–7 tuổi (lớp 1–2): 5 từ vựng rõ nghĩa, câu ví dụ 5–8 chữ dễ đọc."
          : "Trẻ tiểu học 8–10 tuổi (lớp 3–5): 5 từ vựng phong phú, câu ví dụ tự nhiên 7–11 chữ kèm phiên âm IPA chính xác.";

      const prompt = `Bạn là giáo viên tiếng Anh mầm non & tiểu học Việt Nam siêu thân thiện (Cô Thỏ AI).
Hãy tạo 1 bài học tiếng Anh vui nhộn, an toàn tuyệt đối cho trẻ em thuộc nhóm "${stageMeta.label}" về chủ đề: "${topic}".
Quy tắc sư phạm:
- ${ageGuidance}
- 5 thẻ từ vựng tiếng Anh thông dụng nhất về chủ đề, mỗi thẻ gồm: word, ipa, 1 emoji minh họa rõ ràng duy nhất, meaningVi ngắn gọn, exampleEn và exampleVi.
- 3 câu truyện kể song ngữ ngắn gọn giữa các nhân vật đáng yêu (Thỏ Bông 🐰, Gấu Mật 🐻) lồng ghép các từ vựng vừa học.
- Lời chào mở đầu (aiTeacherIntro) ấm áp, ngắn gọn bằng tiếng Việt (KHÔNG dùng ký hiệu lạ).
Chỉ trả về JSON đúng schema.`;

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: prompt,
        store: false,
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
        if (Array.isArray(parsed.vocabCards) && parsed.vocabCards.length >= 3) {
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
            storyLines: (parsed.storyLines ?? []).slice(0, 4).map((s, idx) => ({
              ...s,
              id: `gem-s-${idx + 1}`,
            })),
            quiz: buildQuizFromCards(vocabCards),
            createdAt: new Date().toISOString(),
          };

          return { lesson, engine: "gemini-helium" };
        }
      }
    } catch (err) {
      console.warn(
        "[AI Lesson] Gemini call failed, falling back to local AI engine:",
        err
      );
    }
  }

  const fallbackLesson = generateLocalAiKidLesson({ topic, stage, style });
  return { lesson: fallbackLesson, engine: "local-ai" };
}
