import { NextResponse } from "next/server";
import { normalizeContact, otpStore } from "@/lib/otp-store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      contact?: string;
      contactType?: "email" | "phone";
      code?: string;
    };

    const contactType = body.contactType === "phone" ? "phone" : "email";
    const normalized = normalizeContact(body.contact ?? "", contactType);
    const code = (body.code ?? "").trim();

    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { ok: false, error: "Mã OTP gồm đúng 6 chữ số." },
        { status: 400 }
      );
    }

    const storeKey = `${contactType}:${normalized}`;
    const entry = otpStore.get(storeKey);

    if (!entry) {
      return NextResponse.json(
        {
          ok: false,
          error: "Mã OTP không tồn tại hoặc đã được sử dụng. Hãy gửi mã mới.",
        },
        { status: 400 }
      );
    }

    if (Date.now() > entry.expiresAt) {
      otpStore.delete(storeKey);
      return NextResponse.json(
        { ok: false, error: "Mã OTP đã hết hạn. Vui lòng bấm gửi lại mã." },
        { status: 400 }
      );
    }

    if (entry.attempts >= 5) {
      otpStore.delete(storeKey);
      return NextResponse.json(
        {
          ok: false,
          error: "Bạn nhập sai quá 5 lần. Vui lòng yêu cầu mã OTP mới.",
        },
        { status: 429 }
      );
    }

    if (entry.code !== code) {
      entry.attempts += 1;
      return NextResponse.json(
        {
          ok: false,
          error: "Mã xác thực chưa đúng. Vui lòng kiểm tra lại 6 chữ số.",
        },
        { status: 400 }
      );
    }

    otpStore.delete(storeKey);
    return NextResponse.json({
      ok: true,
      verified: true,
      normalizedContact: normalized,
      verifiedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể xác thực mã OTP lúc này." },
      { status: 500 }
    );
  }
}
