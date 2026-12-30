import { NextResponse } from "next/server";
import { queryStageLessonSummaries } from "@/lib/kids-content";
import { listPublishedCustomLessonsRepo } from "@/lib/server/custom-lessons-store";
import {
  toKidLessonSummary,
  type KidDifficulty,
  type KidStage,
} from "@/types/kids";

export const runtime = "nodejs";

const VALID_STAGES = new Set<KidStage>([
  "preschool",
  "primary_1_2",
  "primary_3_5",
]);

const VALID_DIFFICULTIES = new Set<KidDifficulty | "ALL">([
  "ALL",
  "easy",
  "medium",
  "hard",
]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const stageRaw = (searchParams.get("stage") ?? "preschool") as KidStage;
    const stage: KidStage = VALID_STAGES.has(stageRaw) ? stageRaw : "preschool";

    const topic = searchParams.get("topic") ?? "ALL";
    const diffRaw = (searchParams.get("difficulty") ?? "ALL") as
      | KidDifficulty
      | "ALL";
    const difficulty = VALID_DIFFICULTIES.has(diffRaw) ? diffRaw : "ALL";
    const q = searchParams.get("q") ?? "";
    const page = Number.parseInt(searchParams.get("page") ?? "1", 10) || 1;
    const limit = Number.parseInt(searchParams.get("limit") ?? "12", 10) || 12;

    const cmsLessons = await listPublishedCustomLessonsRepo();
    const cmsSummaries = cmsLessons.map((l, idx) =>
      toKidLessonSummary(l, idx + 1)
    );

    const result = queryStageLessonSummaries({
      stage,
      extraTopSummaries: cmsSummaries,
      topic,
      difficulty,
      q,
      page,
      limit,
    });

    return NextResponse.json(
      {
        ok: true,
        ...result,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=30, s-maxage=60",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể tải danh sách bài học." },
      { status: 500 }
    );
  }
}
