import { NextResponse } from "next/server";
import { updateUserRoleRepo } from "@/lib/server/auth-repository";
import { setSessionCookie } from "@/lib/server/auth-session";
import { requireAdmin } from "@/lib/server/require-admin";
import type { UserRole } from "@/types/admin";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as { role?: string };

    if (body.role !== "user" && body.role !== "admin") {
      return NextResponse.json(
        {
          ok: false,
          error: "Giá trị role không hợp lệ (chỉ chấp nhận 'user' hoặc 'admin').",
        },
        { status: 400 }
      );
    }

    const nextRole: UserRole = body.role;
    const result = await updateUserRoleRepo(id, nextRole, auth.user.id, {
      sbAccessToken: auth.session.sbAccessToken,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.status }
      );
    }

    // Refresh acting user's cookie if they demoted themselves (when another admin exists)
    if (result.user.id === auth.user.id) {
      await setSessionCookie(result.user.id, result.user.role, {
        provider: auth.session.provider,
        sbAccessToken: auth.session.sbAccessToken,
      });
    }

    return NextResponse.json({
      ok: true,
      user: result.user,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể cập nhật quyền người dùng." },
      { status: 500 }
    );
  }
}
