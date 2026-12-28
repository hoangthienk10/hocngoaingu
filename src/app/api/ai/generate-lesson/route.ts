import { NextResponse } from "next/server";
import { generateLessonWithGeminiFallback } from "@/lib/server/gemini-lesson-generator";
import { getServerSessionContext } from "@/lib/server/require-admin";
import type { KidStage } from "@/types/kids";

export const runtime = "nodejs";
export const maxDuration = 45;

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

    const { lesson, engine } = await generateLessonWithGeminiFallback({
      topic,
      stage,
      style: body.style,
    });

    return NextResponse.json({ ok: true, lesson, engine });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể tạo bài học AI lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
