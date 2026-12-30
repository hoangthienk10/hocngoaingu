import { NextResponse } from "next/server";
import {
  checkAndConsumeAiQuota,
  checkKidSafeTopic,
} from "@/lib/server/ai-safety";
import { generateLessonWithGeminiFallback } from "@/lib/server/gemini-lesson-generator";
import { getServerSessionContext } from "@/lib/server/require-admin";
import {
  getParentControlsRepo,
  recordSecurityEventRepo,
} from "@/lib/server/security-store";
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

    // 1. Kid-safe AI content filter (blocks adult/violent/PII prompts for ages 3-10)
    const safety = checkKidSafeTopic(topic);
    if (!safety.safe) {
      void recordSecurityEventRepo(
        session.user.id,
        {
          eventType: "ai_topic_blocked",
          request,
          details: "Chặn chủ đề AI không phù hợp lứa tuổi",
        },
        { sbAccessToken: session.session.sbAccessToken }
      ).catch(() => {});
      return NextResponse.json(
        { ok: false, error: safety.reason },
        { status: 400 }
      );
    }

    // 2. Enforce parent-configured daily AI quota for learners (Admin exempt)
    let quotaInfo: { usedToday: number; limit: number; remaining: number } | null =
      null;
    if (session.user.role !== "admin") {
      const { controls } = await getParentControlsRepo(session.user.id, {
        sbAccessToken: session.session.sbAccessToken,
      });
      const quota = checkAndConsumeAiQuota(
        session.user.id,
        controls.aiDailyLimit
      );
      if (!quota.allowed) {
        return NextResponse.json(
          {
            ok: false,
            error: `Bé đã sử dụng hết giới hạn ${quota.limit} bài học AI trong hôm nay (theo cài đặt Phụ huynh). Bé hãy ôn lại các bài đã học hoặc quay lại vào ngày mai nhé!`,
          },
          { status: 429 }
        );
      }
      quotaInfo = {
        usedToday: quota.usedToday,
        limit: quota.limit,
        remaining: quota.remaining,
      };
    }

    const requestedStage: KidStage =
      body.stage === "preschool" ||
      body.stage === "primary_1_2" ||
      body.stage === "primary_3_5"
        ? body.stage
        : session.user.stage;

    const stage: KidStage =
      session.user.role === "admin" ? requestedStage : session.user.stage;

    const { lesson, engine } = await generateLessonWithGeminiFallback({
      topic,
      stage,
      style: body.style,
    });

    return NextResponse.json({
      ok: true,
      lesson,
      engine,
      aiQuota: quotaInfo,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể tạo bài học AI lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
