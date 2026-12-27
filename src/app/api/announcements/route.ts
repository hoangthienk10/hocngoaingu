import { NextResponse } from "next/server";
import { listActiveAnnouncementsRepo } from "@/lib/server/announcements-store";
import { getServerSessionUser } from "@/lib/server/require-admin";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getServerSessionUser();
    const announcements = await listActiveAnnouncementsRepo({
      loggedIn: Boolean(user),
      plan: user?.plan ?? "free",
    });

    return NextResponse.json({
      ok: true,
      announcements,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      announcements: [],
    });
  }
}
