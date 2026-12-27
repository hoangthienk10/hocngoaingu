import { NextResponse } from "next/server";
import { findUserByIdRepo } from "@/lib/server/auth-repository";
import {
  getSessionPayload,
  type SessionPayload,
} from "@/lib/server/auth-session";
import type { PublicUserProfile } from "@/types/admin";

export type RequireAdminResult =
  | { ok: true; user: PublicUserProfile; session: SessionPayload }
  | { ok: false; status: 401 | 403; response: NextResponse };

export async function getServerSessionContext(): Promise<{
  user: PublicUserProfile;
  session: SessionPayload;
} | null> {
  const session = await getSessionPayload();
  if (!session) return null;
  const user = await findUserByIdRepo(session.userId, {
    sbAccessToken: session.sbAccessToken,
  });
  if (!user || user.status === "suspended") return null;
  return { user, session };
}

export async function getServerSessionUser(): Promise<PublicUserProfile | null> {
  const ctx = await getServerSessionContext();
  return ctx ? ctx.user : null;
}

/**
 * Server-side authorization guard for Admin API routes.
 * Always verifies live role from DB (Supabase profiles or local DB).
 * - Returns 401 if unauthenticated
 * - Returns 403 if authenticated but role !== "admin"
 */
export async function requireAdmin(): Promise<RequireAdminResult> {
  const ctx = await getServerSessionContext();

  if (!ctx) {
    return {
      ok: false,
      status: 401,
      response: NextResponse.json(
        { ok: false, error: "Unauthorized: Vui lòng đăng nhập." },
        { status: 401 }
      ),
    };
  }

  if (ctx.user.role !== "admin") {
    return {
      ok: false,
      status: 403,
      response: NextResponse.json(
        { ok: false, error: "Forbidden: Bạn không có quyền Quản trị viên." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user: ctx.user, session: ctx.session };
}
