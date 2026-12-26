import { NextResponse } from "next/server";
import { getVerificationCapabilities } from "@/lib/server/otp-delivery";

export const runtime = "nodejs";

export async function GET() {
  const caps = getVerificationCapabilities();
  return NextResponse.json({
    ok: true,
    ...caps,
  });
}
