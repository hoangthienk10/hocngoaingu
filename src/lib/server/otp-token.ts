import crypto from "node:crypto";
import { cookies } from "next/headers";

export const OTP_CHALLENGE_COOKIE = "tacb_otp_challenge_v1";
export const OTP_VERIFIED_COOKIE = "tacb_otp_verified_v1";

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const VERIFIED_PROOF_TTL_MS = 15 * 60 * 1000; // 15 minutes

function getOtpSecret(): string {
  return (
    process.env.AUTH_SESSION_SECRET ||
    "tienganhchobe-dev-session-secret-change-in-production"
  );
}

function signPayload(encoded: string): string {
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(`otp:${encoded}`)
    .digest("base64url");
}

function encodeSigned<T extends object>(payload: T): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  return `${encoded}.${signPayload(encoded)}`;
}

function decodeSigned<T>(token: string | undefined): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = signPayload(encoded);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function hashOtpCode(
  contactType: "email" | "phone",
  normalizedContact: string,
  code: string
): string {
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(`code:${contactType}:${normalizedContact}:${code}`)
    .digest("hex");
}

export function verifyOtpHash(
  contactType: "email" | "phone",
  normalizedContact: string,
  code: string,
  expectedHash: string
): boolean {
  const actual = hashOtpCode(contactType, normalizedContact, code);
  const aBuf = Buffer.from(actual);
  const bBuf = Buffer.from(expectedHash);
  return aBuf.length === bBuf.length && crypto.timingSafeEqual(aBuf, bBuf);
}

export interface OtpChallengePayload {
  contact: string;
  contactType: "email" | "phone";
  codeHash: string;
  provider: "resend" | "smtp" | "twilio" | "esms";
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
}

export interface OtpVerifiedProof {
  contact: string;
  contactType: "email" | "phone";
  verifiedAt: string;
  exp: number;
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export async function getOtpChallengeCookie(): Promise<OtpChallengePayload | null> {
  const store = await cookies();
  return decodeSigned<OtpChallengePayload>(
    store.get(OTP_CHALLENGE_COOKIE)?.value
  );
}

export async function setOtpChallengeCookie(
  payload: Omit<OtpChallengePayload, "expiresAt"> & { expiresAt?: number }
): Promise<void> {
  const full: OtpChallengePayload = {
    ...payload,
    expiresAt: payload.expiresAt ?? Date.now() + OTP_TTL_MS,
  };
  const store = await cookies();
  store.set(OTP_CHALLENGE_COOKIE, encodeSigned(full), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.ceil(OTP_TTL_MS / 1000),
  });
}

export async function clearOtpChallengeCookie(): Promise<void> {
  const store = await cookies();
  store.set(OTP_CHALLENGE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function setOtpVerifiedProofCookie(
  contact: string,
  contactType: "email" | "phone"
): Promise<string> {
  const verifiedAt = new Date().toISOString();
  const proof: OtpVerifiedProof = {
    contact,
    contactType,
    verifiedAt,
    exp: Date.now() + VERIFIED_PROOF_TTL_MS,
  };
  const store = await cookies();
  store.set(OTP_VERIFIED_COOKIE, encodeSigned(proof), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.ceil(VERIFIED_PROOF_TTL_MS / 1000),
  });
  return verifiedAt;
}

export async function getOtpVerifiedProofCookie(): Promise<OtpVerifiedProof | null> {
  const store = await cookies();
  const parsed = decodeSigned<OtpVerifiedProof>(
    store.get(OTP_VERIFIED_COOKIE)?.value
  );
  if (!parsed || Date.now() > parsed.exp) return null;
  return parsed;
}

export async function clearOtpVerifiedProofCookie(): Promise<void> {
  const store = await cookies();
  store.set(OTP_VERIFIED_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
