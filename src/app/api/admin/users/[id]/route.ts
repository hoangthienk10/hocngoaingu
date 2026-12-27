import { NextResponse } from "next/server";
import {
  adminDeleteUserRepo,
  adminUpdateUserRepo,
} from "@/lib/server/auth-repository";
import { setSessionCookie } from "@/lib/server/auth-session";
import { requireAdmin } from "@/lib/server/require-admin";
import type {
  EstimatedCefrLevel,
  UserPlan,
  UserRole,
  UserStatus,
} from "@/types/admin";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const VALID_PLANS = new Set<UserPlan>(["free", "pro", "vip"]);
const VALID_STATUSES = new Set<UserStatus>(["active", "suspended"]);
const VALID_ROLES = new Set<UserRole>(["user", "admin"]);
const VALID_LEVELS = new Set(["Pre-A1", "A1", "A2", "B1", "B2", "C1"]);

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      role?: string;
      plan?: string;
      status?: string;
      name?: string;
      estimatedLevel?: string | null;
    };

    const patch: {
      role?: UserRole;
      plan?: UserPlan;
      status?: UserStatus;
      name?: string;
      estimatedLevel?: EstimatedCefrLevel;
    } = {};

    if (body.role !== undefined) {
      if (!VALID_ROLES.has(body.role as UserRole)) {
        return NextResponse.json(
          { ok: false, error: "Giá trị role không hợp lệ." },
          { status: 400 }
        );
      }
      patch.role = body.role as UserRole;
    }

    if (body.plan !== undefined) {
      if (!VALID_PLANS.has(body.plan as UserPlan)) {
        return NextResponse.json(
          {
            ok: false,
            error: "Gói tài khoản chỉ chấp nhận: free, pro hoặc vip.",
          },
          { status: 400 }
        );
      }
      patch.plan = body.plan as UserPlan;
    }

    if (body.status !== undefined) {
      if (!VALID_STATUSES.has(body.status as UserStatus)) {
        return NextResponse.json(
          {
            ok: false,
            error: "Trạng thái tài khoản chỉ chấp nhận: active hoặc suspended.",
          },
          { status: 400 }
        );
      }
      patch.status = body.status as UserStatus;
    }

    if (body.name !== undefined && body.name.trim().length >= 2) {
      patch.name = body.name.trim();
    }

    if (body.estimatedLevel !== undefined) {
      if (body.estimatedLevel === null || body.estimatedLevel === "") {
        patch.estimatedLevel = null;
      } else if (VALID_LEVELS.has(body.estimatedLevel)) {
        patch.estimatedLevel = body.estimatedLevel as EstimatedCefrLevel;
      }
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { ok: false, error: "Không có trường dữ liệu hợp lệ cần cập nhật." },
        { status: 400 }
      );
    }

    const result = await adminUpdateUserRepo(id, patch, auth.user.id, {
      sbAccessToken: auth.session.sbAccessToken,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.status }
      );
    }

    if (result.user.id === auth.user.id && patch.role) {
      await setSessionCookie(result.user.id, result.user.role, {
        provider: auth.session.provider,
        sbAccessToken: auth.session.sbAccessToken,
        sbRefreshToken: auth.session.sbRefreshToken,
      });
    }

    return NextResponse.json({ ok: true, user: result.user });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể cập nhật tài khoản người dùng." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const result = await adminDeleteUserRepo(id, auth.user.id, {
      sbAccessToken: auth.session.sbAccessToken,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Đã xóa tài khoản người dùng thành công.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể xóa tài khoản lúc này." },
      { status: 500 }
    );
  }
}
