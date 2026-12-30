import { NextResponse } from "next/server";
import {
  findUserByIdRepo,
  registerUserRepo,
} from "@/lib/server/auth-repository";
import { setSessionCookie } from "@/lib/server/auth-session";
import {
  createSupabaseAnonClient,
  isSupabaseConfigured,
} from "@/lib/server/supabase";
import type { KidStage, MascotId } from "@/types/kids";

export const runtime = "nodejs";

function resolveAppOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

function maskEmail(email: string): string {
  const [userPart, domain] = email.split("@");
  if (!domain) return email;
  const visible = userPart.slice(0, Math.min(2, userPart.length));
  return `${visible}***@${domain}`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      childName?: string;
      email?: string;
      contact?: string;
      password?: string;
      stage?: KidStage;
      mascot?: MascotId;
      role?: string;
      parentalConsent?: boolean;
    };

    if (body.parentalConsent === false) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Phụ huynh cần xác nhận đồng ý với Chính sách quyền riêng tư cho trẻ em trước khi tạo tài khoản.",
        },
        { status: 400 }
      );
    }

    // Security guard: disallow self-assigning admin role during registration
    if (body.role && body.role !== "user") {
      return NextResponse.json(
        {
          ok: false,
          error: "Không được phép tự chọn quyền quản trị khi đăng ký tài khoản.",
        },
        { status: 403 }
      );
    }

    const name = (body.name ?? body.childName ?? "").trim();
    const email = (body.email ?? body.contact ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (name.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Tên hiển thị cần có tối thiểu 2 ký tự." },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        {
          ok: false,
          error: "Email chưa đúng định dạng (ví dụ: phuhuynh@gmail.com).",
        },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { ok: false, error: "Mật khẩu cần có ít nhất 6 ký tự." },
        { status: 400 }
      );
    }

    const stage: KidStage =
      body.stage === "preschool" ||
      body.stage === "primary_1_2" ||
      body.stage === "primary_3_5"
        ? body.stage
        : "primary_1_2";
    const mascot: MascotId = body.mascot ?? "bunny";

    // Real Supabase Auth Email Confirmation Link flow
    if (isSupabaseConfigured()) {
      const anon = createSupabaseAnonClient();
      const emailRedirectTo = `${resolveAppOrigin(request)}/auth/callback`;

      const { data, error } = await anon.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo,
          data: {
            name,
            stage,
            mascot,
            contact_type: "email",
            parental_consent_accepted: true,
            parental_consent_at: new Date().toISOString(),
          },
        },
      });

      if (error) {
        const lower = error.message.toLowerCase();
        const friendly = lower.includes("rate limit")
          ? "Hệ thống gửi email đang tạm bận. Phụ huynh vui lòng thử lại sau ít phút nhé!"
          : lower.includes("already registered")
          ? "Email này đã được đăng ký. Phụ huynh hãy chuyển sang Đăng nhập!"
          : error.message;
        return NextResponse.json(
          { ok: false, error: friendly },
          { status: error.status === 429 ? 429 : 400 }
        );
      }

      // Supabase returns empty identities array for already-registered emails when confirm email is enabled
      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        return NextResponse.json(
          {
            ok: false,
            error: "Email này đã được đăng ký. Phụ huynh hãy chuyển sang Đăng nhập!",
          },
          { status: 409 }
        );
      }

      // If Confirm Email is disabled in Supabase Auth, session is returned immediately
      if (data.session && data.user) {
        const profile = await findUserByIdRepo(data.user.id, {
          sbAccessToken: data.session.access_token,
        });
        await setSessionCookie(data.user.id, profile?.role ?? "user", {
          provider: "supabase",
          sbAccessToken: data.session.access_token,
          sbRefreshToken: data.session.refresh_token,
        });
        return NextResponse.json(
          {
            ok: true,
            requiresEmailConfirmation: false,
            backend: "supabase",
            user: profile,
          },
          { status: 201 }
        );
      }

      return NextResponse.json(
        {
          ok: true,
          requiresEmailConfirmation: true,
          backend: "supabase",
          email,
          maskedEmail: maskEmail(email),
          message: `Đường link xác nhận đăng ký đã được gửi tới ${maskEmail(
            email
          )}. Phụ huynh hãy mở hộp thư (kể cả mục Spam) và nhấn vào link xác nhận để kích hoạt tài khoản!`,
        },
        { status: 201 }
      );
    }

    // Local fallback when Supabase env vars are not set
    const created = await registerUserRepo({
      name,
      contact: email,
      contactType: "email",
      password,
      stage,
      mascot,
      verifiedAt: new Date().toISOString(),
    });

    if (!created.ok) {
      return NextResponse.json(
        { ok: false, error: created.error },
        { status: created.status }
      );
    }

    await setSessionCookie(created.user.id, created.user.role, {
      provider: created.provider,
      sbAccessToken: created.sbAccessToken,
      sbRefreshToken: created.sbRefreshToken,
    });

    return NextResponse.json(
      {
        ok: true,
        requiresEmailConfirmation: false,
        backend: "local-db",
        user: created.user,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể đăng ký tài khoản lúc này." },
      { status: 500 }
    );
  }
}
