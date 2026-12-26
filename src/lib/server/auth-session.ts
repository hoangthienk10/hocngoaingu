import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "tacb_session_v1";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  return (
    process.env.AUTH_SESSION_SECRET ||
    "tienganhchobe-dev-session-secret-change-in-production"
  );
}

export interface SessionPayload {
  userId: string;
  role: "user" | "admin";
  provider?: "supabase" | "local";
  sbAccessToken?: string;
  sbRefreshToken?: string;
  iat: number;
  exp: number;
}

function signData(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createSessionToken(
  userId: string,
  role: "user" | "admin",
  options?: {
    provider?: "supabase" | "local";
    sbAccessToken?: string;
    sbRefreshToken?: string;
  }
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    userId,
    role,
    provider: options?.provider ?? "local",
    ...(options?.sbAccessToken ? { sbAccessToken: options.sbAccessToken } : {}),
    ...(options?.sbRefreshToken
      ? { sbRefreshToken: options.sbRefreshToken }
      : {}),
    iat: now,
    exp: now + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = signData(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expected = signData(encoded);

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.userId || !parsed.exp) return null;
    if (Math.floor(Date.now() / 1000) > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function setSessionCookie(
  userId: string,
  role: "user" | "admin",
  options?: {
    provider?: "supabase" | "local";
    sbAccessToken?: string;
    sbRefreshToken?: string;
  }
): Promise<void> {
  const token = createSessionToken(userId, role, options);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionPayload(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
