import { NextResponse } from "next/server";
import {
  createSupabaseAnonClient,
  isSupabaseConfigured,
} from "@/lib/server/supabase";

export const runtime = "nodejs";

function resolveOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string };
    const email = (body.email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng nhập đúng địa chỉ Email phụ huynh." },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const anon = createSupabaseAnonClient();
      const redirectTo = `${resolveOrigin(request)}/auth/callback`;
      const { error } = await anon.auth.resetPasswordForEmail(email, {
        redirectTo,
      });
      if (error) {
        return NextResponse.json(
          {
            ok: false,
            error: error.message.toLowerCase().includes("rate limit")
              ? "Vui lòng đợi ít phút trước khi yêu cầu gửi lại email khôi phục."
              : error.message,
          },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      message:
        "Nếu email tồn tại trong hệ thống, đường link khôi phục tài khoản & đặt lại mật khẩu đã được gửi tới hộp thư của phụ huynh.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể gửi yêu cầu khôi phục lúc này." },
      { status: 500 }
    );
  }
}
