import { NextResponse } from "next/server";
import {
  getUserLearningStateRepo,
  recordLearningEventRepo,
} from "@/lib/server/learning-store";
import { getServerSessionContext } from "@/lib/server/require-admin";
import type { EstimatedCefrLevel } from "@/types/admin";
import type { LearningEventType } from "@/types/learning";

export const runtime = "nodejs";

const VALID_EVENT_TYPES = new Set<LearningEventType>([
  "lesson_completed",
  "review_session_completed",
  "placement_completed",
]);

const VALID_LEVELS = new Set(["Pre-A1", "A1", "A2", "B1", "B2", "C1"]);

export async function GET(request: Request) {
  const ctx = await getServerSessionContext();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized: Vui lòng đăng nhập." },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const limit = Number.parseInt(searchParams.get("limit") ?? "20", 10) || 20;
    const state = await getUserLearningStateRepo(ctx.user.id, {
      sbAccessToken: ctx.session.sbAccessToken,
      eventLimit: limit,
    });

    return NextResponse.json({
      ok: true,
      backend: state.backend,
      events: state.recentEvents,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể tải lịch sử sự kiện học tập." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const ctx = await getServerSessionContext();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized: Vui lòng đăng nhập." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      eventType?: string;
      lessonSlug?: string | null;
      score?: number | null;
      stars?: number | null;
      estimatedLevel?: string | null;
      payload?: Record<string, unknown>;
    };

    if (
      !body.eventType ||
      !VALID_EVENT_TYPES.has(body.eventType as LearningEventType)
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "eventType không hợp lệ. Chỉ chấp nhận: lesson_completed, review_session_completed, placement_completed.",
        },
        { status: 400 }
      );
    }

    const eventType = body.eventType as LearningEventType;
    if (eventType === "lesson_completed" && !body.lessonSlug?.trim()) {
      return NextResponse.json(
        { ok: false, error: "lesson_completed cần có lessonSlug." },
        { status: 400 }
      );
    }

    const estimatedLevel: EstimatedCefrLevel =
      body.estimatedLevel && VALID_LEVELS.has(body.estimatedLevel)
        ? (body.estimatedLevel as EstimatedCefrLevel)
        : null;

    if (eventType === "placement_completed" && !estimatedLevel) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "placement_completed cần có estimatedLevel hợp lệ (Pre-A1, A1, A2, B1, B2, C1).",
        },
        { status: 400 }
      );
    }

    const result = await recordLearningEventRepo(
      ctx.user.id,
      {
        eventType,
        lessonSlug: body.lessonSlug?.trim() || null,
        score: typeof body.score === "number" ? body.score : null,
        stars: typeof body.stars === "number" ? body.stars : null,
        estimatedLevel,
        payload:
          body.payload && typeof body.payload === "object" ? body.payload : {},
      },
      { sbAccessToken: ctx.session.sbAccessToken }
    );

    return NextResponse.json(
      {
        ok: true,
        backend: result.backend,
        event: result.event,
        progress: result.progress,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Không thể lưu sự kiện học tập vào DB.",
      },
      { status: 500 }
    );
  }
}
