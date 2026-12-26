import { NextResponse } from "next/server";
import { changePasswordRepo } from "@/lib/server/auth-repository";
import { getServerSessionContext } from "@/lib/server/require-admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const ctx = await getServerSessionContext();
    if (!ctx) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized: Vui lòng đăng nhập." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };

    const currentPassword = String(body.currentPassword ?? "");
    const newPassword = String(body.newPassword ?? "");

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        {
          ok: false,
          error: "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.",
        },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        {
          ok: false,
          error: "Mật khẩu mới không được trùng với mật khẩu hiện tại.",
        },
        { status: 400 }
      );
    }

    const result = await changePasswordRepo(
      ctx.user.id,
      currentPassword,
      newPassword,
      { sbAccessToken: ctx.session.sbAccessToken }
    );
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Đổi mật khẩu thành công.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể xử lý yêu cầu đổi mật khẩu." },
      { status: 500 }
    );
  }
}
