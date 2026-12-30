import { NextResponse } from "next/server";
import { getLeaderboardRepo } from "@/lib/server/learning-store";
import { getServerSessionContext } from "@/lib/server/require-admin";
import type { KidStage } from "@/types/kids";

export const runtime = "nodejs";

const VALID_STAGES = new Set<KidStage | "all">([
  "all",
  "preschool",
  "primary_1_2",
  "primary_3_5",
]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const stageRaw = (searchParams.get("stage") ?? "all") as KidStage | "all";
    const stage: KidStage | "all" = VALID_STAGES.has(stageRaw)
      ? stageRaw
      : "all";
    const limit = Number.parseInt(searchParams.get("limit") ?? "50", 10) || 50;

    const ctx = await getServerSessionContext();
    const data = await getLeaderboardRepo({
      stage,
      limit,
      currentUserId: ctx?.user.id ?? null,
    });

    return NextResponse.json(
      {
        ok: true,
        stage,
        ...data,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể tải bảng xếp hạng lúc này." },
      { status: 500 }
    );
  }
}
