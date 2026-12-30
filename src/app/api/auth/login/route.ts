import { NextResponse } from "next/server";
import { authenticateUserRepo } from "@/lib/server/auth-repository";
import { setSessionCookie } from "@/lib/server/auth-session";
import { recordSecurityEventRepo } from "@/lib/server/security-store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      identifier?: string;
      contact?: string;
      email?: string;
      password?: string;
    };

    const identifier = (
      body.identifier ??
      body.contact ??
      body.email ??
      ""
    ).trim();
    const password = body.password ?? "";

    if (!identifier || !password) {
      return NextResponse.json(
        {
          ok: false,
          error: "Vui lòng nhập đầy đủ Email/Username/Số điện thoại và mật khẩu.",
        },
        { status: 400 }
      );
    }

    const authResult = await authenticateUserRepo(identifier, password);
    if (!authResult.ok) {
      return NextResponse.json(
        { ok: false, error: authResult.error },
        { status: authResult.status }
      );
    }

    await setSessionCookie(authResult.user.id, authResult.user.role, {
      provider: authResult.provider,
      sbAccessToken: authResult.sbAccessToken,
      sbRefreshToken: authResult.sbRefreshToken,
    });

    // Record login activity & detect unusual new device (non-blocking)
    void recordSecurityEventRepo(
      authResult.user.id,
      {
        eventType: "login",
        request,
        details: "Đăng nhập thành công vào tài khoản",
      },
      { sbAccessToken: authResult.sbAccessToken }
    ).catch(() => {});

    return NextResponse.json({
      ok: true,
      backend: authResult.provider === "supabase" ? "supabase" : "local-db",
      user: authResult.user,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể đăng nhập lúc này." },
      { status: 500 }
    );
  }
}
