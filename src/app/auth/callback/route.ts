import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { findUserByIdRepo } from "@/lib/server/auth-repository";
import { setSessionCookie } from "@/lib/server/auth-session";
import {
  createSupabaseAnonClient,
  isSupabaseConfigured,
} from "@/lib/server/supabase";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const code = url.searchParams.get("code");
  const nextPath = url.searchParams.get("next");
  const safeNext =
    nextPath && nextPath.startsWith("/") ? nextPath : "/ho-so?verified=1";

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/auth/login?error=no_supabase", url));
  }

  try {
    const anon = createSupabaseAnonClient();
    let userId: string | null = null;
    let accessToken: string | undefined;
    let refreshToken: string | undefined;

    if (tokenHash && type) {
      const { data, error } = await anon.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      if (!error && data.user && data.session) {
        userId = data.user.id;
        accessToken = data.session.access_token;
        refreshToken = data.session.refresh_token;
      }
    } else if (code) {
      const { data, error } = await anon.auth.exchangeCodeForSession(code);
      if (!error && data.user && data.session) {
        userId = data.user.id;
        accessToken = data.session.access_token;
        refreshToken = data.session.refresh_token;
      }
    }

    if (!userId || !accessToken) {
      return NextResponse.redirect(
        new URL("/auth/login?error=email_verify_expired", url)
      );
    }

    const profile = await findUserByIdRepo(userId, {
      sbAccessToken: accessToken,
    });
    await setSessionCookie(userId, profile?.role ?? "user", {
      provider: "supabase",
      sbAccessToken: accessToken,
      sbRefreshToken: refreshToken,
    });

    return NextResponse.redirect(new URL(safeNext, url));
  } catch {
    return NextResponse.redirect(
      new URL("/auth/login?error=email_verify_failed", url)
    );
  }
}
