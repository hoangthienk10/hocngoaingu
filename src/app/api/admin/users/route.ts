import { NextResponse } from "next/server";
import { listAdminUsersRepo } from "@/lib/server/auth-repository";
import { requireAdmin } from "@/lib/server/require-admin";
import { getActiveDataBackend } from "@/lib/server/supabase";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim();
    const roleFilter = (searchParams.get("role") ?? "all").trim().toLowerCase();
    const planFilter = (searchParams.get("plan") ?? "all").trim().toLowerCase();
    const statusFilter = (searchParams.get("status") ?? "all")
      .trim()
      .toLowerCase();
    const levelFilter = (searchParams.get("level") ?? "all").trim();
    const page = Math.max(
      1,
      Number.parseInt(searchParams.get("page") ?? "1", 10) || 1
    );
    const pageSize = Math.min(
      50,
      Math.max(1, Number.parseInt(searchParams.get("pageSize") ?? "8", 10) || 8)
    );

    const payload = await listAdminUsersRepo(
      {
        q,
        roleFilter,
        planFilter,
        statusFilter,
        levelFilter,
        page,
        pageSize,
      },
      { sbAccessToken: auth.session.sbAccessToken }
    );

    return NextResponse.json({
      ...payload,
      backend: getActiveDataBackend(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể truy vấn danh sách người đăng ký." },
      { status: 500 }
    );
  }
}
