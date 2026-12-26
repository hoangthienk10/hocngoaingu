import { NextResponse } from "next/server";
import { updateUserProfileRepo } from "@/lib/server/auth-repository";
import { getServerSessionUser } from "@/lib/server/require-admin";
import { getActiveDataBackend } from "@/lib/server/supabase";
import type { EstimatedCefrLevel } from "@/types/admin";
import type { KidStage, MascotId } from "@/types/kids";

export const runtime = "nodejs";

export async function GET() {
  const user = await getServerSessionUser();
  return NextResponse.json({
    ok: true,
    backend: getActiveDataBackend(),
    user,
  });
}

export async function PATCH(request: Request) {
  const current = await getServerSessionUser();
  if (!current) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      stage?: KidStage;
      mascot?: MascotId;
      estimatedLevel?: EstimatedCefrLevel;
      completedLessonsCount?: number;
    };

    const updated = await updateUserProfileRepo(current.id, {
      name: body.name,
      stage: body.stage,
      mascot: body.mascot,
      estimatedLevel: body.estimatedLevel,
      completedLessonsCount: body.completedLessonsCount,
      touchActive: true,
    });

    if (!updated) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy người dùng." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      backend: getActiveDataBackend(),
      user: updated,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể cập nhật hồ sơ." },
      { status: 500 }
    );
  }
}
