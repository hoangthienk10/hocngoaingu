import { NextResponse } from "next/server";
import {
  createAnnouncementAdminRepo,
  listAllAnnouncementsAdminRepo,
} from "@/lib/server/announcements-store";
import { requireAdmin } from "@/lib/server/require-admin";
import type {
  AnnouncementAudience,
  AnnouncementVariant,
} from "@/types/announcement";

export const runtime = "nodejs";

const VALID_VARIANTS = new Set<AnnouncementVariant>([
  "info",
  "promo",
  "warning",
  "celebration",
]);
const VALID_AUDIENCES = new Set<AnnouncementAudience>([
  "all",
  "logged_in",
  "free",
  "pro",
  "vip",
]);

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const announcements = await listAllAnnouncementsAdminRepo({
      sbAccessToken: auth.session.sbAccessToken,
    });
    return NextResponse.json({ ok: true, announcements });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách thông báo.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      title?: string;
      message?: string;
      variant?: string;
      targetAudience?: string;
      ctaLabel?: string | null;
      ctaUrl?: string | null;
      isActive?: boolean;
      expiresInHours?: number | null;
    };

    const title = (body.title ?? "").trim();
    const message = (body.message ?? "").trim();
    if (title.length < 2 || message.length < 4) {
      return NextResponse.json(
        {
          ok: false,
          error: "Vui lòng nhập đầy đủ tiêu đề (≥ 2 ký tự) và nội dung (≥ 4 ký tự).",
        },
        { status: 400 }
      );
    }

    const variant: AnnouncementVariant = VALID_VARIANTS.has(
      body.variant as AnnouncementVariant
    )
      ? (body.variant as AnnouncementVariant)
      : "info";

    const targetAudience: AnnouncementAudience = VALID_AUDIENCES.has(
      body.targetAudience as AnnouncementAudience
    )
      ? (body.targetAudience as AnnouncementAudience)
      : "all";

    const created = await createAnnouncementAdminRepo(
      auth.user.id,
      {
        title,
        message,
        variant,
        targetAudience,
        ctaLabel: body.ctaLabel ?? null,
        ctaUrl: body.ctaUrl ?? null,
        isActive: body.isActive !== false,
        expiresInHours:
          typeof body.expiresInHours === "number" ? body.expiresInHours : null,
      },
      { sbAccessToken: auth.session.sbAccessToken }
    );

    return NextResponse.json(
      { ok: true, announcement: created },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Không thể phát thông báo nổi lúc này.",
      },
      { status: 500 }
    );
  }
}
