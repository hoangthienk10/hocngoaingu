import { NextResponse } from "next/server";
import { getAiQuotaStatus } from "@/lib/server/ai-safety";
import { getServerSessionContext } from "@/lib/server/require-admin";
import {
  getParentControlsRepo,
  listSecurityLogsRepo,
  recordSecurityEventRepo,
  updateParentControlsRepo,
  verifyParentPinRepo,
} from "@/lib/server/security-store";

export const runtime = "nodejs";

export async function GET() {
  const ctx = await getServerSessionContext();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, error: "Vui lòng đăng nhập để truy cập Cổng Phụ huynh." },
      { status: 401 }
    );
  }

  try {
    const [{ controls }, logs] = await Promise.all([
      getParentControlsRepo(ctx.user.id, {
        sbAccessToken: ctx.session.sbAccessToken,
      }),
      listSecurityLogsRepo(ctx.user.id, {
        sbAccessToken: ctx.session.sbAccessToken,
        limit: 20,
      }),
    ]);

    const aiQuota = getAiQuotaStatus(ctx.user.id, controls.aiDailyLimit);

    return NextResponse.json({
      ok: true,
      controls,
      aiQuota,
      logs,
      unusualAlertCount: logs.filter((l) => l.isUnusual).length,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể tải cài đặt phụ huynh." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const ctx = await getServerSessionContext();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, error: "Vui lòng đăng nhập." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      action?: "verify_pin" | "update_controls";
      pin?: string;
      currentPin?: string;
      newPin?: string | null;
      dailyLimitMinutes?: number;
      aiDailyLimit?: number;
      lockChildProfileEdits?: boolean;
    };

    if (body.action === "verify_pin") {
      const valid = await verifyParentPinRepo(ctx.user.id, body.pin ?? "", {
        sbAccessToken: ctx.session.sbAccessToken,
      });
      if (!valid) {
        await recordSecurityEventRepo(
          ctx.user.id,
          {
            eventType: "parent_pin_failed",
            request,
            details: "Nhập sai mã PIN Phụ huynh",
          },
          { sbAccessToken: ctx.session.sbAccessToken }
        );
        return NextResponse.json(
          { ok: false, error: "Mã PIN Phụ huynh chưa chính xác." },
          { status: 403 }
        );
      }
      return NextResponse.json({ ok: true, verified: true });
    }

    // Require verifying existing PIN before changing security settings if PIN is already set
    const { controls: existing } = await getParentControlsRepo(ctx.user.id, {
      sbAccessToken: ctx.session.sbAccessToken,
    });
    if (existing.hasParentPin) {
      const valid = await verifyParentPinRepo(
        ctx.user.id,
        body.currentPin ?? body.pin ?? "",
        { sbAccessToken: ctx.session.sbAccessToken }
      );
      if (!valid) {
        return NextResponse.json(
          {
            ok: false,
            error: "Cần nhập đúng mã PIN Phụ huynh hiện tại để lưu thay đổi.",
          },
          { status: 403 }
        );
      }
    }

    if (
      typeof body.newPin === "string" &&
      body.newPin.length > 0 &&
      !/^\d{4,6}$/.test(body.newPin.trim())
    ) {
      return NextResponse.json(
        { ok: false, error: "Mã PIN Phụ huynh phải gồm từ 4 đến 6 chữ số." },
        { status: 400 }
      );
    }

    const updated = await updateParentControlsRepo(
      ctx.user.id,
      {
        newPin: body.newPin,
        dailyLimitMinutes: body.dailyLimitMinutes,
        aiDailyLimit: body.aiDailyLimit,
        lockChildProfileEdits: body.lockChildProfileEdits,
      },
      { sbAccessToken: ctx.session.sbAccessToken }
    );

    await recordSecurityEventRepo(
      ctx.user.id,
      {
        eventType: "parent_controls_updated",
        request,
        details: `Giới hạn ${updated.dailyLimitMinutes} phút/ngày • AI ${updated.aiDailyLimit} bài/ngày`,
      },
      { sbAccessToken: ctx.session.sbAccessToken }
    );

    return NextResponse.json({ ok: true, controls: updated });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Không thể cập nhật cài đặt phụ huynh." },
      { status: 500 }
    );
  }
}
