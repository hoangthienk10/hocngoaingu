import { NextResponse } from "next/server";
import { registerUserRepo } from "@/lib/server/auth-repository";
import { setSessionCookie } from "@/lib/server/auth-session";
import type { ContactType, KidStage, MascotId } from "@/types/kids";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      childName?: string;
      contact?: string;
      email?: string;
      contactType?: ContactType;
      password?: string;
      stage?: KidStage;
      mascot?: MascotId;
      verifiedAt?: string | null;
      role?: string;
    };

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
    const contact = (body.contact ?? body.email ?? "").trim();
    const contactType: ContactType =
      body.contactType === "phone" ? "phone" : "email";
    const password = body.password ?? "";

    if (name.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Tên hiển thị cần có tối thiểu 2 ký tự." },
        { status: 400 }
      );
    }
    if (!contact) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng nhập Email hoặc Số điện thoại." },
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

    const created = await registerUserRepo({
      name,
      contact,
      contactType,
      password,
      stage,
      mascot,
      verifiedAt: body.verifiedAt ?? new Date().toISOString(),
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
        backend: created.provider === "supabase" ? "supabase" : "local-db",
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
