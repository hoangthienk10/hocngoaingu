import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { findUserByIdRepo } from "@/lib/server/auth-repository";
import { setSessionCookie } from "@/lib/server/auth-session";
import {
  createSupabaseAnonClient,
  createSupabaseUserClient,
  isSupabaseConfigured,
} from "@/lib/server/supabase";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Hệ thống chưa cấu hình Supabase." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      tokenHash?: string;
      type?: EmailOtpType;
      code?: string;
      accessToken?: string;
      refreshToken?: string;
    };

    const anon = createSupabaseAnonClient();
    let userId: string | null = null;
    let userEmail = "";
    let userMetaName = "";
    let accessToken: string | undefined;
    let refreshToken: string | undefined;

    if (body.tokenHash && body.type) {
      const { data, error } = await anon.auth.verifyOtp({
        token_hash: body.tokenHash,
        type: body.type,
      });
      if (error || !data.user || !data.session) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Đường link xác nhận đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập hoặc yêu cầu gửi lại.",
          },
          { status: 400 }
        );
      }
      userId = data.user.id;
      userEmail = data.user.email ?? "";
      userMetaName = (data.user.user_metadata?.name as string | undefined) ?? "";
      accessToken = data.session.access_token;
      refreshToken = data.session.refresh_token;
    } else if (body.code) {
      const { data, error } = await anon.auth.exchangeCodeForSession(body.code);
      if (error || !data.user || !data.session) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Mã xác nhận trong liên kết đã hết hạn hoặc đã được sử dụng.",
          },
          { status: 400 }
        );
      }
      userId = data.user.id;
      userEmail = data.user.email ?? "";
      userMetaName = (data.user.user_metadata?.name as string | undefined) ?? "";
      accessToken = data.session.access_token;
      refreshToken = data.session.refresh_token;
    } else if (body.accessToken) {
      // Implicit hash fragment redirect (#access_token=...&refresh_token=...)
      // Verify the JWT directly with Supabase Auth before trusting it
      const { data, error } = await anon.auth.getUser(body.accessToken);
      if (error || !data.user) {
        return NextResponse.json(
          {
            ok: false,
            error: "Phiên xác nhận email không hợp lệ hoặc đã hết hạn.",
          },
          { status: 401 }
        );
      }
      userId = data.user.id;
      userEmail = data.user.email ?? "";
      userMetaName = (data.user.user_metadata?.name as string | undefined) ?? "";
      accessToken = body.accessToken;
      refreshToken = body.refreshToken;
    } else {
      return NextResponse.json(
        {
          ok: false,
          error: "Thiếu thông tin xác nhận trong đường dẫn email.",
        },
        { status: 400 }
      );
    }

    if (!userId || !accessToken) {
      return NextResponse.json(
        { ok: false, error: "Không thể xác nhận tài khoản." },
        { status: 400 }
      );
    }

    // Ensure profile exists & update verified/last_active_at under User JWT (RLS)
    const userClient = createSupabaseUserClient(accessToken);
    const nowIso = new Date().toISOString();
    await userClient
      .from("profiles")
      .update({
        verified: true,
        verified_at: nowIso,
        last_active_at: nowIso,
      })
      .eq("id", userId);

    let profile = await findUserByIdRepo(userId, { sbAccessToken: accessToken });

    if (!profile && userEmail) {
      await userClient.from("profiles").insert({
        id: userId,
        email: userEmail,
        name: userMetaName || userEmail.split("@")[0],
        role: "user",
        verified: true,
        verified_at: nowIso,
        last_active_at: nowIso,
      });
      profile = await findUserByIdRepo(userId, { sbAccessToken: accessToken });
    }

    await setSessionCookie(userId, profile?.role ?? "user", {
      provider: "supabase",
      sbAccessToken: accessToken,
      sbRefreshToken: refreshToken,
    });

    return NextResponse.json({
      ok: true,
      user: profile,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Có lỗi xảy ra khi xác nhận email." },
      { status: 500 }
    );
  }
}
