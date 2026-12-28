import { NextResponse } from "next/server";
import {
  deleteCustomLessonRepo,
  toggleCustomLessonPublishedRepo,
} from "@/lib/server/custom-lessons-store";
import { requireAdmin } from "@/lib/server/require-admin";

export const runtime = "nodejs";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const body = (await request.json()) as { isPublished?: boolean };
    if (typeof body.isPublished !== "boolean") {
      return NextResponse.json(
        { ok: false, error: "Thiếu trạng thái xuất bản hợp lệ." },
        { status: 400 }
      );
    }

    const lesson = await toggleCustomLessonPublishedRepo(
      id,
      body.isPublished,
      guard.session.sbAccessToken
    );
    return NextResponse.json({ ok: true, lesson });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error ? err.message : "Không thể cập nhật bài học.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    await deleteCustomLessonRepo(id, guard.session.sbAccessToken);
    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Không thể xóa bài học.",
      },
      { status: 500 }
    );
  }
}
