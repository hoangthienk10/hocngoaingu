import { NextResponse } from "next/server";
import {
  getUserLearningStateRepo,
  upsertUserLearningProgressRepo,
} from "@/lib/server/learning-store";
import { getServerSessionContext } from "@/lib/server/require-admin";
import type { KidProgressState } from "@/types/kids";
import type { LearningEventInput } from "@/types/learning";

export const runtime = "nodejs";

export async function GET() {
  const ctx = await getServerSessionContext();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized: Vui lòng đăng nhập." },
      { status: 401 }
    );
  }

  try {
    const state = await getUserLearningStateRepo(ctx.user.id, {
      sbAccessToken: ctx.session.sbAccessToken,
    });
    return NextResponse.json({
      ok: true,
      backend: state.backend,
      progress: state.progress,
      recentEvents: state.recentEvents,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Không thể tải tiến độ học tập từ DB.",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const ctx = await getServerSessionContext();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized: Vui lòng đăng nhập." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      progress?: Partial<KidProgressState>;
      mode?: "merge" | "replace";
      guestEvents?: LearningEventInput[];
    };

    if (!body.progress || typeof body.progress !== "object") {
      return NextResponse.json(
        { ok: false, error: "Thiếu dữ liệu progress cần đồng bộ." },
        { status: 400 }
      );
    }

    const updated = await upsertUserLearningProgressRepo(
      ctx.user.id,
      body.progress,
      {
        sbAccessToken: ctx.session.sbAccessToken,
        mode: body.mode === "replace" ? "replace" : "merge",
        guestEvents: Array.isArray(body.guestEvents)
          ? body.guestEvents.slice(0, 30)
          : undefined,
      }
    );

    return NextResponse.json({
      ok: true,
      backend: updated.backend,
      progress: updated.progress,
      recentEvents: updated.recentEvents,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Không thể đồng bộ tiến độ học tập lên DB.",
      },
      { status: 500 }
    );
  }
}
