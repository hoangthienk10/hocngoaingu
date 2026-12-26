import nodemailer from "nodemailer";
import { isSupabaseConfigured } from "@/lib/server/supabase";

export type EmailProviderKind = "resend" | "smtp" | "supabase" | null;
export type SmsProviderKind = "twilio" | "esms" | null;

function cleanEnv(val: string | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower.includes("your-") ||
    lower.includes("replace-with") ||
    lower === "example"
  ) {
    return null;
  }
  return trimmed;
}

export function getVerificationCapabilities(): {
  emailProvider: EmailProviderKind;
  smsProvider: SmsProviderKind;
  emailEnabled: boolean;
  smsEnabled: boolean;
} {
  let emailProvider: EmailProviderKind = null;
  if (cleanEnv(process.env.RESEND_API_KEY)) {
    emailProvider = "resend";
  } else if (
    cleanEnv(process.env.SMTP_HOST) &&
    cleanEnv(process.env.SMTP_USER) &&
    cleanEnv(process.env.SMTP_PASS)
  ) {
    emailProvider = "smtp";
  } else if (isSupabaseConfigured()) {
    emailProvider = "supabase";
  }

  let smsProvider: SmsProviderKind = null;
  if (
    cleanEnv(process.env.TWILIO_ACCOUNT_SID) &&
    cleanEnv(process.env.TWILIO_AUTH_TOKEN) &&
    (cleanEnv(process.env.TWILIO_FROM_NUMBER) ||
      cleanEnv(process.env.TWILIO_MESSAGING_SERVICE_SID))
  ) {
    smsProvider = "twilio";
  } else if (
    cleanEnv(process.env.ESMS_API_KEY) &&
    cleanEnv(process.env.ESMS_SECRET_KEY)
  ) {
    smsProvider = "esms";
  }

  return {
    emailProvider,
    smsProvider,
    emailEnabled: emailProvider !== null,
    smsEnabled: smsProvider !== null,
  };
}

function buildOtpEmailHtml(code: string): string {
  return `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #fffbeb; border-radius: 20px; border: 2px solid #fde68a;">
      <div style="text-align: center; margin-bottom: 16px;">
        <span style="font-size: 40px;">🐣</span>
        <h1 style="margin: 8px 0 4px; color: #0f172a; font-size: 22px;">Tiếng anh cho bé</h1>
        <p style="margin: 0; color: #475569; font-size: 14px;">Mã xác thực đăng ký tài khoản phụ huynh</p>
      </div>
      <div style="background: #ffffff; border-radius: 16px; padding: 20px; text-align: center; border: 1px solid #fcd34d;">
        <p style="margin: 0 0 8px; color: #334155; font-size: 14px;">Mã OTP 6 chữ số của bạn là:</p>
        <div style="font-family: monospace; font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #0284c7; padding: 8px 0;">
          ${code}
        </div>
        <p style="margin: 8px 0 0; color: #64748b; font-size: 12px;">Mã có hiệu lực trong 5 phút. Không chia sẻ mã này cho người khác.</p>
      </div>
      <p style="margin: 16px 0 0; text-align: center; color: #94a3b8; font-size: 11px;">
        Nếu bạn không yêu cầu đăng ký tại Tiếng anh cho bé, hãy bỏ qua email này.
      </p>
    </div>
  `.trim();
}

export async function sendRealEmailOtp(
  toEmail: string,
  code: string
): Promise<
  | { ok: true; provider: "resend" | "smtp" }
  | { ok: false; error: string }
> {
  const resendKey = cleanEnv(process.env.RESEND_API_KEY);
  const fromAddress =
    cleanEnv(process.env.EMAIL_FROM) ||
    cleanEnv(process.env.SMTP_USER) ||
    "Tiếng anh cho bé <onboarding@resend.dev>";

  // 1. Resend API
  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [toEmail],
        subject: `[Tiếng anh cho bé] Mã xác thực OTP: ${code}`,
        html: buildOtpEmailHtml(code),
        text: `Mã xác thực OTP đăng ký tài khoản Tiếng anh cho bé của bạn là: ${code} (có hiệu lực trong 5 phút).`,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      return {
        ok: false,
        error: `Resend gửi email thất bại (${res.status}): ${errBody.slice(0, 180)}`,
      };
    }

    return { ok: true, provider: "resend" };
  }

  // 2. Custom / Gmail SMTP via nodemailer
  const smtpHost = cleanEnv(process.env.SMTP_HOST);
  const smtpUser = cleanEnv(process.env.SMTP_USER);
  const smtpPass = cleanEnv(process.env.SMTP_PASS);
  const smtpPort = Number.parseInt(process.env.SMTP_PORT || "587", 10) || 587;

  if (smtpHost && smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: fromAddress,
      to: toEmail,
      subject: `[Tiếng anh cho bé] Mã xác thực OTP: ${code}`,
      text: `Mã xác thực OTP đăng ký tài khoản Tiếng anh cho bé của bạn là: ${code} (có hiệu lực trong 5 phút).`,
      html: buildOtpEmailHtml(code),
    });

    return { ok: true, provider: "smtp" };
  }

  return {
    ok: false,
    error: "Chưa cấu hình Resend API hoặc SMTP server.",
  };
}

function toVietnamE164(normalizedVnPhone: string): string {
  const digits = normalizedVnPhone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `+84${digits.slice(1)}`;
  }
  if (digits.startsWith("84")) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

export async function sendRealSmsOtp(
  normalizedVnPhone: string,
  code: string
): Promise<
  | { ok: true; provider: "twilio" | "esms" }
  | { ok: false; status: number; error: string }
> {
  const messageText = `Ma xac thuc Tieng anh cho be cua ban la ${code}. Co hieu luc trong 5 phut.`;

  // 1. Twilio SMS
  const twilioSid = cleanEnv(process.env.TWILIO_ACCOUNT_SID);
  const twilioToken = cleanEnv(process.env.TWILIO_AUTH_TOKEN);
  const twilioFrom = cleanEnv(process.env.TWILIO_FROM_NUMBER);
  const twilioMsgSvc = cleanEnv(process.env.TWILIO_MESSAGING_SERVICE_SID);

  if (twilioSid && twilioToken && (twilioFrom || twilioMsgSvc)) {
    const form = new URLSearchParams();
    form.set("To", toVietnamE164(normalizedVnPhone));
    form.set("Body", messageText);
    if (twilioMsgSvc) {
      form.set("MessagingServiceSid", twilioMsgSvc);
    } else if (twilioFrom) {
      form.set("From", twilioFrom);
    }

    const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString(
      "base64"
    );
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
        twilioSid
      )}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      return {
        ok: false,
        status: 502,
        error: `Twilio gửi SMS thất bại (${res.status}): ${errText.slice(0, 180)}`,
      };
    }

    return { ok: true, provider: "twilio" };
  }

  // 2. eSMS.vn (Vietnam SMS provider)
  const esmsApiKey = cleanEnv(process.env.ESMS_API_KEY);
  const esmsSecret = cleanEnv(process.env.ESMS_SECRET_KEY);
  const esmsBrandname = cleanEnv(process.env.ESMS_BRANDNAME);
  const esmsSmsType = cleanEnv(process.env.ESMS_SMS_TYPE) || (esmsBrandname ? "2" : "8");

  if (esmsApiKey && esmsSecret) {
    const payload: Record<string, string> = {
      ApiKey: esmsApiKey,
      SecretKey: esmsSecret,
      Phone: normalizedVnPhone,
      Content: messageText,
      SmsType: esmsSmsType,
    };
    if (esmsBrandname) {
      payload.Brandname = esmsBrandname;
    }

    const res = await fetch(
      "https://rest.esms.vn/MainService.svc/json/SendMultipleMessage_V4_post_json/",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );

    const data = (await res.json().catch(() => null)) as {
      CodeResult?: string;
      ErrorMessage?: string;
    } | null;

    if (!res.ok || data?.CodeResult !== "100") {
      return {
        ok: false,
        status: 502,
        error: `eSMS.vn gửi SMS thất bại (${data?.CodeResult ?? res.status}): ${
          data?.ErrorMessage ?? "Lỗi nhà cung cấp SMS"
        }`,
      };
    }

    return { ok: true, provider: "esms" };
  }

  return {
    ok: false,
    status: 503,
    error:
      "Cổng SMS thật (Twilio hoặc eSMS.vn) chưa được cấu hình API key. Phụ huynh vui lòng chọn xác thực bằng Email thật, hoặc quản trị viên bổ sung TWILIO_* / ESMS_* trong biến môi trường.",
  };
}
