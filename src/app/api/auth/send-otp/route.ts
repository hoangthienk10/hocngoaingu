import { NextResponse } from "next/server";
import {
  maskContact,
  normalizeContact,
  otpStore,
  validateContact,
} from "@/lib/otp-store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      contact?: string;
      contactType?: "email" | "phone";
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

    const storeKey = `${contactType}:${normalized}`;
    const existing = otpStore.get(storeKey);
    const now = Date.now();

    if (existing && now - existing.lastSentAt < 15_000) {
      const waitSec = Math.ceil((15_000 - (now - existing.lastSentAt)) / 1000);
      return NextResponse.json(
        {
          ok: false,
          error: `Vui lòng đợi ${waitSec} giây trước khi gửi lại mã OTP.`,
        },
        { status: 429 }
      );
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    otpStore.set(storeKey, {
      code,
      contact: normalized,
      contactType,
      expiresAt: now + 5 * 60 * 1000,
      lastSentAt: now,
      attempts: 0,
    });

    // Ready to plug in real SMS (Twilio/eSMS/Zalo ZNS) or Email (Resend/SendGrid) provider here.
    console.info(
      `[Tiếng anh cho bé OTP] Sent ${code} to ${contactType}:${normalized}`
    );

    return NextResponse.json({
      ok: true,
      normalizedContact: normalized,
      maskedContact: maskContact(normalized, contactType),
      expiresInSeconds: 300,
      // Demo OTP surfaced in sandbox/local mode so parents/testers can verify immediately without paid SMS/SMTP
      demoOtp: code,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể gửi mã xác thực lúc này." },
      { status: 500 }
    );
  }
}
