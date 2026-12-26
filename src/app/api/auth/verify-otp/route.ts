import { NextResponse } from "next/server";
import { normalizeContact } from "@/lib/otp-store";
import { findUserByIdRepo } from "@/lib/server/auth-repository";
import { setSessionCookie } from "@/lib/server/auth-session";
import {
  clearOtpChallengeCookie,
  getOtpChallengeCookie,
  setOtpChallengeCookie,
  setOtpVerifiedProofCookie,
  verifyOtpHash,
} from "@/lib/server/otp-token";
import { createSupabaseAnonClient } from "@/lib/server/supabase";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      contact?: string;
      contactType?: "email" | "phone";
      code?: string;
      mode?: "custom_otp" | "supabase_email";
    };

    const contactType = body.contactType === "phone" ? "phone" : "email";
    const normalized = normalizeContact(body.contact ?? "", contactType);
    const code = (body.code ?? "").trim();

    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { ok: false, error: "Mã xác thực OTP gồm đúng 6 chữ số." },
        { status: 400 }
      );
    }

    // Mode 1: Native Supabase Auth Email OTP verification
    if (body.mode === "supabase_email" && contactType === "email") {
      const anon = createSupabaseAnonClient();
      const { data, error } = await anon.auth.verifyOtp({
        email: normalized,
        token: code,
        type: "signup",
      });

      if (error || !data.user || !data.session) {
        return NextResponse.json(
          {
            ok: false,
            error:
              error?.message ||
              "Mã xác thực không đúng hoặc đã hết hạn. Phụ huynh cũng có thể nhấn trực tiếp vào nút xác nhận trong Email.",
          },
          { status: 400 }
        );
      }

      const profile = await findUserByIdRepo(data.user.id, {
        sbAccessToken: data.session.access_token,
      });

      await setSessionCookie(data.user.id, profile?.role ?? "user", {
        provider: "supabase",
        sbAccessToken: data.session.access_token,
        sbRefreshToken: data.session.refresh_token,
      });

      return NextResponse.json({
        ok: true,
        verified: true,
        sessionCreated: true,
        normalizedContact: normalized,
        verifiedAt: new Date().toISOString(),
        user: profile,
      });
    }

    // Mode 2: Serverless HMAC-signed OTP challenge (Resend / SMTP / Twilio / eSMS)
    const entry = await getOtpChallengeCookie();
    if (
      !entry ||
      entry.contactType !== contactType ||
      entry.contact !== normalized
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: "Mã OTP không tồn tại hoặc đã hết hạn. Hãy gửi mã mới.",
        },
        { status: 400 }
      );
    }

    if (Date.now() > entry.expiresAt) {
      await clearOtpChallengeCookie();
      return NextResponse.json(
        { ok: false, error: "Mã OTP đã hết hạn. Vui lòng bấm gửi lại mã." },
        { status: 400 }
      );
    }

    if (entry.attempts >= 5) {
      await clearOtpChallengeCookie();
      return NextResponse.json(
        {
          ok: false,
          error: "Bạn nhập sai quá 5 lần. Vui lòng yêu cầu mã OTP mới.",
        },
        { status: 429 }
      );
    }

    if (!verifyOtpHash(contactType, normalized, code, entry.codeHash)) {
      await setOtpChallengeCookie({
        ...entry,
        attempts: entry.attempts + 1,
      });
      return NextResponse.json(
        {
          ok: false,
          error: "Mã xác thực chưa đúng. Vui lòng kiểm tra lại 6 chữ số.",
        },
        { status: 400 }
      );
    }

    await clearOtpChallengeCookie();
    const verifiedAt = await setOtpVerifiedProofCookie(normalized, contactType);

    return NextResponse.json({
      ok: true,
      verified: true,
      sessionCreated: false,
      normalizedContact: normalized,
      verifiedAt,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể xác thực mã OTP lúc này." },
      { status: 500 }
    );
  }
}
