import { NextResponse } from "next/server";
import { maskContact, normalizeContact, validateContact } from "@/lib/otp-store";
import { findUserByIdRepo } from "@/lib/server/auth-repository";
import { setSessionCookie } from "@/lib/server/auth-session";
import {
  getVerificationCapabilities,
  sendRealEmailOtp,
  sendRealSmsOtp,
} from "@/lib/server/otp-delivery";
import {
  generateSixDigitOtp,
  getOtpChallengeCookie,
  hashOtpCode,
  setOtpChallengeCookie,
} from "@/lib/server/otp-token";
import { createSupabaseAnonClient } from "@/lib/server/supabase";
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

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      contact?: string;
      contactType?: "email" | "phone";
      resend?: boolean;
      name?: string;
      password?: string;
      stage?: KidStage;
      mascot?: MascotId;
    };

    const contactType = body.contactType === "phone" ? "phone" : "email";
    const normalized = normalizeContact(body.contact ?? "", contactType);
    const check = validateContact(normalized, contactType);

    if (!check.valid) {
      return NextResponse.json(
        { ok: false, error: check.error },
        { status: 400 }
      );
    }

    const now = Date.now();
    const existingChallenge = await getOtpChallengeCookie();
    if (
      existingChallenge &&
      existingChallenge.contactType === contactType &&
      existingChallenge.contact === normalized &&
      now - existingChallenge.lastSentAt < 15_000
    ) {
      const waitSec = Math.ceil(
        (15_000 - (now - existingChallenge.lastSentAt)) / 1000
      );
      return NextResponse.json(
        {
          ok: false,
          error: `Vui lòng đợi ${waitSec} giây trước khi gửi lại mã xác thực.`,
        },
        { status: 429 }
      );
    }

    const caps = getVerificationCapabilities();
    const maskedContact = maskContact(normalized, contactType);

    // =========================================================================
    // CHANNEL 1: EMAIL VERIFICATION (Resend -> SMTP -> Supabase Auth Native)
    // =========================================================================
    if (contactType === "email") {
      if (caps.emailProvider === "resend" || caps.emailProvider === "smtp") {
        const code = generateSixDigitOtp();
        const sent = await sendRealEmailOtp(normalized, code);
        if (!sent.ok) {
          return NextResponse.json(
            { ok: false, error: sent.error },
            { status: 502 }
          );
        }

        await setOtpChallengeCookie({
          contact: normalized,
          contactType: "email",
          codeHash: hashOtpCode("email", normalized, code),
          provider: sent.provider,
          lastSentAt: now,
          attempts: 0,
        });

        return NextResponse.json({
          ok: true,
          mode: "custom_otp",
          provider: sent.provider,
          normalizedContact: normalized,
          maskedContact,
          expiresInSeconds: 300,
          message: `Đã gửi mã xác thực 6 chữ số thật tới ${maskedContact}. Phụ huynh hãy kiểm tra hộp thư (kể cả mục Spam/Quảng cáo).`,
        });
      }

      if (caps.emailProvider === "supabase") {
        const anon = createSupabaseAnonClient();
        const emailRedirectTo = `${resolveAppOrigin(request)}/auth/callback`;

        if (body.resend) {
          const { error: resendErr } = await anon.auth.resend({
            type: "signup",
            email: normalized,
            options: { emailRedirectTo },
          });
          if (resendErr) {
            return NextResponse.json(
              {
                ok: false,
                error:
                  resendErr.message.includes("rate limit")
                    ? "Bạn đã gửi email quá nhiều lần trong 1 giờ (giới hạn SMTP miễn phí của Supabase). Vui lòng đợi ít phút hoặc cấu hình Resend/Gmail SMTP."
                    : resendErr.message,
              },
              { status: 429 }
            );
          }

          return NextResponse.json({
            ok: true,
            mode: "supabase_email",
            provider: "supabase",
            normalizedContact: normalized,
            maskedContact,
            expiresInSeconds: 3600,
            message: `Đã gửi lại email xác thực tới ${maskedContact}.`,
          });
        }

        const name = (body.name ?? "").trim();
        const password = body.password ?? "";
        if (name.length < 2) {
          return NextResponse.json(
            { ok: false, error: "Phụ huynh hãy nhập tên bé (tối thiểu 2 ký tự)." },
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

        const { data, error } = await anon.auth.signUp({
          email: normalized,
          password,
          options: {
            emailRedirectTo,
            data: {
              name,
              stage,
              mascot,
              contact_type: "email",
            },
          },
        });

        if (error) {
          const friendly = error.message.toLowerCase().includes("rate limit")
            ? "Đã chạm giới hạn gửi email mặc định của Supabase (2 email/giờ). Hãy cấu hình RESEND_API_KEY hoặc Gmail SMTP để gửi không giới hạn."
            : error.message.toLowerCase().includes("already registered")
            ? "Email này đã được đăng ký. Phụ huynh hãy chuyển sang Đăng nhập."
            : error.message;
          return NextResponse.json(
            { ok: false, error: friendly },
            { status: error.status === 429 ? 429 : 400 }
          );
        }

        // If Confirm Email is disabled on Supabase, signUp returns an active session immediately
        if (data.session && data.user) {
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
            mode: "instant_session",
            provider: "supabase",
            normalizedContact: normalized,
            maskedContact,
            user: profile,
            message: "Đăng ký tài khoản thành công!",
          });
        }

        return NextResponse.json({
          ok: true,
          mode: "supabase_email",
          provider: "supabase",
          normalizedContact: normalized,
          maskedContact,
          expiresInSeconds: 3600,
          message: `Đã gửi email xác thực thật tới ${maskedContact}. Phụ huynh hãy mở hộp thư để nhấn đường dẫn xác nhận (hoặc nhập mã 6 số nếu có trong email).`,
        });
      }

      return NextResponse.json(
        {
          ok: false,
          error:
            "Hệ thống chưa cấu hình dịch vụ gửi Email xác thực thật (Supabase / Resend / SMTP).",
        },
        { status: 503 }
      );
    }

    // =========================================================================
    // CHANNEL 2: REAL SMS VERIFICATION (Twilio or eSMS.vn Vietnam)
    // =========================================================================
    const code = generateSixDigitOtp();
    const smsResult = await sendRealSmsOtp(normalized, code);
    if (!smsResult.ok) {
      return NextResponse.json(
        { ok: false, error: smsResult.error },
        { status: smsResult.status }
      );
    }

    await setOtpChallengeCookie({
      contact: normalized,
      contactType: "phone",
      codeHash: hashOtpCode("phone", normalized, code),
      provider: smsResult.provider,
      lastSentAt: now,
      attempts: 0,
    });

    return NextResponse.json({
      ok: true,
      mode: "custom_otp",
      provider: smsResult.provider,
      normalizedContact: normalized,
      maskedContact,
      expiresInSeconds: 300,
      message: `Đã gửi tin nhắn SMS chứa mã OTP 6 số thật tới ${maskedContact}.`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Không thể gửi mã xác thực lúc này.",
      },
      { status: 500 }
    );
  }
}
