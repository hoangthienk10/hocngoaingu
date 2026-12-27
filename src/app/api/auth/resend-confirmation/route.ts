import { NextResponse } from "next/server";
import {
  createSupabaseAnonClient,
  isSupabaseConfigured,
} from "@/lib/server/supabase";

export const runtime = "nodejs";

function resolveAppOrigin(request: Request): string {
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
        { ok: false, error: "Địa chỉ email không hợp lệ." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          error: "Hệ thống gửi lại email xác nhận đang tạm bảo trì. Vui lòng thử lại sau.",
        },
        { status: 503 }
      );
    }

    const anon = createSupabaseAnonClient();
    const emailRedirectTo = `${resolveAppOrigin(request)}/auth/callback`;

    const { error } = await anon.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo },
    });

    if (error) {
      const lower = error.message.toLowerCase();
      return NextResponse.json(
        {
          ok: false,
          error: lower.includes("rate limit")
            ? "Bạn vừa yêu cầu gửi lại email gần đây. Vui lòng đợi ít phút trước khi thử lại."
            : error.message,
        },
        { status: error.status === 429 ? 429 : 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Đã gửi lại đường link xác nhận vào hộp thư của bạn!",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể gửi lại đường link xác nhận lúc này." },
      { status: 500 }
    );
  }
}
