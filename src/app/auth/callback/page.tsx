"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { useKidsAuth } from "@/context/KidsAuthContext";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { refreshSession } = useKidsAuth();
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );
  const [message, setMessage] = useState(
    "Đang xác nhận đường link kích hoạt tài khoản..."
  );

  useEffect(() => {
    let cancelled = false;

    async function runConfirm() {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const hashRaw = window.location.hash.startsWith("#")
          ? window.location.hash.slice(1)
          : window.location.hash;
        const hashParams = new URLSearchParams(hashRaw);

        const errDesc =
          searchParams.get("error_description") ||
          hashParams.get("error_description") ||
          searchParams.get("error") ||
          hashParams.get("error");

        if (errDesc) {
          if (!cancelled) {
            setStatus("error");
            setMessage(
              "Đường link xác nhận đã hết hạn hoặc không hợp lệ. Phụ huynh hãy đăng nhập thử hoặc đăng ký lại."
            );
          }
          return;
        }

        const tokenHash = searchParams.get("token_hash") || undefined;
        const type =
          searchParams.get("type") || hashParams.get("type") || undefined;
        const code = searchParams.get("code") || undefined;
        const accessToken = hashParams.get("access_token") || undefined;
        const refreshToken = hashParams.get("refresh_token") || undefined;

        if (!tokenHash && !code && !accessToken) {
          if (!cancelled) {
            setStatus("error");
            setMessage(
              "Liên kết xác nhận không chứa mã kích hoạt hợp lệ. Vui lòng mở đúng đường link trong email của bạn."
            );
          }
          return;
        }

        const res = await fetch("/api/auth/confirm-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tokenHash,
            type,
            code,
            accessToken,
            refreshToken,
          }),
        });
        const data = (await res.json()) as { ok: boolean; error?: string };

        if (!res.ok || !data.ok) {
          if (!cancelled) {
            setStatus("error");
            setMessage(
              data.error ||
                "Không thể xác nhận tài khoản từ đường link này. Vui lòng thử đăng nhập."
            );
          }
          return;
        }

        await refreshSession();
        if (!cancelled) {
          setStatus("success");
          setMessage(
            "Xác nhận Email thành công! Đang chuyển tới trang chúc mừng..."
          );
          setTimeout(() => {
            router.replace("/auth/welcome");
            router.refresh();
          }, 500);
        }
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Lỗi kết nối khi xác nhận đường link email.");
        }
      }
    }

    void runConfirm();
    return () => {
      cancelled = true;
    };
  }, [refreshSession, router]);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-[2rem] border-2 border-amber-200 bg-white p-8 text-center shadow-sm space-y-5">
        {status === "loading" && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
            <h1 className="text-xl font-black text-slate-900">
              Đang xác nhận Email...
            </h1>
            <p className="text-sm font-semibold text-slate-600">{message}</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="text-xl font-black text-emerald-700">
              Kích hoạt tài khoản thành công! 🎉
            </h1>
            <p className="text-sm font-semibold text-slate-600">{message}</p>
          </>
        )}

        {status === "error" && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <h1 className="text-xl font-black text-slate-900">
              Không thể xác nhận liên kết
            </h1>
            <p className="text-sm font-semibold text-slate-600">{message}</p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <Link
                href="/auth/login"
                className="rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-2.5 text-sm font-black text-white hover:bg-sky-600"
              >
                Đến trang Đăng nhập
              </Link>
              <Link
                href="/auth/register"
                className="rounded-2xl border-2 border-slate-200 px-5 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-50"
              >
                Đăng ký lại
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
