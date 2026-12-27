import { NextResponse } from "next/server";
import {
  deleteAnnouncementAdminRepo,
  updateAnnouncementAdminRepo,
} from "@/lib/server/announcements-store";
import { requireAdmin } from "@/lib/server/require-admin";
import type {
  AnnouncementAudience,
  AnnouncementVariant,
} from "@/types/announcement";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      title?: string;
      message?: string;
      variant?: AnnouncementVariant;
      targetAudience?: AnnouncementAudience;
      ctaLabel?: string | null;
      ctaUrl?: string | null;
      isActive?: boolean;
    };

    const updated = await updateAnnouncementAdminRepo(id, body, {
      sbAccessToken: auth.session.sbAccessToken,
    });
    if (!updated) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy thông báo." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, announcement: updated });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Không thể cập nhật thông báo.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const deleted = await deleteAnnouncementAdminRepo(id, {
      sbAccessToken: auth.session.sbAccessToken,
    });
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy thông báo để xóa." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error ? err.message : "Không thể xóa thông báo.",
      },
      { status: 500 }
    );
  }
}
