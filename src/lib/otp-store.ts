export interface OtpEntry {
  code: string;
  contact: string;
  contactType: "email" | "phone";
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
}

// Persisted across HMR in dev via globalThis
const globalForOtp = globalThis as unknown as {
  __kidsOtpStore?: Map<string, OtpEntry>;
};

export const otpStore =
  globalForOtp.__kidsOtpStore ?? new Map<string, OtpEntry>();

if (!globalForOtp.__kidsOtpStore) {
  globalForOtp.__kidsOtpStore = otpStore;
}

export function normalizeContact(
  raw: string,
  type: "email" | "phone"
): string {
  const trimmed = raw.trim();
  if (type === "email") {
    return trimmed.toLowerCase();
  }
  const digits = trimmed.replace(/[\s.-]/g, "");
  if (digits.startsWith("+84")) {
    return "0" + digits.slice(3);
  }
  if (digits.startsWith("84") && digits.length >= 11) {
    return "0" + digits.slice(2);
  }
  return digits;
}

export function validateContact(
  normalized: string,
  type: "email" | "phone"
): { valid: boolean; error?: string } {
  if (type === "email") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return {
        valid: false,
        error: "Email chưa đúng định dạng (ví dụ: phuhuynh@gmail.com).",
      };
    }
    return { valid: true };
  }

  if (!/^0(3|5|7|8|9)\d{8}$/.test(normalized)) {
    return {
      valid: false,
      error:
        "Số điện thoại Việt Nam cần gồm 10 chữ số (ví dụ: 0912345678 hoặc +84912345678).",
    };
  }
  return { valid: true };
}

export function maskContact(normalized: string, type: "email" | "phone"): string {
  if (type === "phone") {
    return `${normalized.slice(0, 3)}****${normalized.slice(-3)}`;
  }
  const [userPart, domain] = normalized.split("@");
  if (!domain) return normalized;
  const visible = userPart.slice(0, Math.min(2, userPart.length));
  return `${visible}***@${domain}`;
}
