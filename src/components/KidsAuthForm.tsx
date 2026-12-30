"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useKidsAuth } from "@/context/KidsAuthContext";
import {
  KID_STAGE_META,
  MASCOT_META,
  type KidStage,
  type MascotId,
} from "@/types/kids";

interface KidsAuthFormProps {
  mode: "login" | "register";
}

const MASCOT_IDS: MascotId[] = ["bunny", "bear", "dino", "cat", "fox", "panda"];

export function KidsAuthForm({ mode }: KidsAuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const authErrorParam = searchParams.get("error");
  const {
    account,
    isAuthReady,
    loginWithContact,
    quickDemoLogin,
    logout,
    refreshSession,
  } = useKidsAuth();

  // Registration state (Email Confirmation Link flow)
  const [childName, setChildName] = useState("");
  const [contactInput, setContactInput] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [stage, setStage] = useState<KidStage>("primary_1_2");
  const [mascot, setMascot] = useState<MascotId>("bunny");
  const [parentalConsent, setParentalConsent] = useState(false);

  // Account recovery state (Login mode)
  const [showRecover, setShowRecover] = useState(false);
  const [recoverEmail, setRecoverEmail] = useState("");
  const [recoverLoading, setRecoverLoading] = useState(false);
  const [recoverNotice, setRecoverNotice] = useState<string | null>(null);
  const isParentLoginFlow = nextPath === "/phu-huynh";

  // Confirmation link sent state
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [error, setError] = useState<string | null>(
    authErrorParam === "email_verify_expired"
      ? "Đường link xác nhận email đã hết hạn hoặc đã được sử dụng. Phụ huynh hãy thử đăng nhập hoặc đăng ký lại."
      : authErrorParam === "email_verify_failed"
      ? "Không thể xác nhận liên kết email. Vui lòng thử lại."
      : null
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  if (isAuthReady && account) {
    const m = MASCOT_META[account.mascot];
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-[2rem] border-2 border-amber-200 bg-white p-8 text-center shadow-sm space-y-5">
          <div
            className={`mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br text-4xl shadow-sm ${m.bg}`}
          >
            {m.emoji}
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-extrabold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Tài khoản đã xác nhận
            </span>
            <h1 className="text-2xl font-black text-slate-900">
              {account.childName}
            </h1>
            <p className="text-sm font-bold text-slate-500">
              {account.parentContact}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            {account.role === "admin" ? (
              <Link
                href="/admin"
                className="flex-1 rounded-2xl bg-violet-600 border-b-4 border-violet-800 py-3 text-sm font-black text-white hover:bg-violet-700"
              >
                Vào Trung tâm Quản trị
              </Link>
            ) : (
              <Link
                href="/ho-so"
                className="flex-1 rounded-2xl bg-sky-500 border-b-4 border-sky-700 py-3 text-sm font-black text-white hover:bg-sky-600"
              >
                Vào Góc của bé
              </Link>
            )}
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-slate-200 px-4 py-3 text-sm font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoNotice(null);

    if (childName.trim().length < 2) {
      setError("Phụ huynh hãy nhập tên của bé (tối thiểu 2 ký tự).");
      return;
    }
    if (password.length < 6) {
      setError("Mật khẩu cần có ít nhất 6 ký tự.");
      return;
    }
    if (!parentalConsent) {
      setError(
        "Cần có sự đồng ý của phụ huynh / người giám hộ hợp pháp trước khi tạo tài khoản cho bé dưới 16 tuổi."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: childName.trim(),
          email: contactInput.trim(),
          password,
          stage,
          mascot,
          parentalConsent: true,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        requiresEmailConfirmation?: boolean;
        email?: string;
        maskedEmail?: string;
        message?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Không thể đăng ký tài khoản lúc này.");
        return;
      }

      if (!data.requiresEmailConfirmation) {
        await refreshSession();
        router.push("/auth/welcome");
        router.refresh();
        return;
      }

      setSentEmail(data.email ?? contactInput.trim().toLowerCase());
      setMaskedEmail(data.maskedEmail ?? contactInput.trim());
      setInfoNotice(
        data.message ??
          "Đường link xác nhận đăng ký đã được gửi vào email của bạn!"
      );
      setResendCooldown(30);
      setConfirmationSent(true);
    } catch {
      setError("Lỗi kết nối khi đăng ký tài khoản.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendConfirmationLink = async () => {
    setError(null);
    setInfoNotice(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/resend-confirmation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: sentEmail }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        message?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Không thể gửi lại đường link xác nhận.");
        return;
      }
      setInfoNotice(
        data.message ??
          `Đã gửi lại đường link xác nhận vào hộp thư ${maskedEmail}!`
      );
      setResendCooldown(30);
    } catch {
      setError("Lỗi kết nối khi gửi lại email xác nhận.");
    } finally {
      setLoading(false);
    }
  };

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRecoverNotice(null);
    setRecoverLoading(true);
    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: recoverEmail.trim() }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Không thể gửi email khôi phục lúc này.");
        return;
      }
      setRecoverNotice(
        data.message ??
          "Đã gửi liên kết đặt lại mật khẩu vào hộp thư phụ huynh!"
      );
    } catch {
      setError("Lỗi kết nối khi yêu cầu khôi phục tài khoản.");
    } finally {
      setRecoverLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await loginWithContact(contactInput, password);
      if (!res.ok) {
        setError(res.error ?? "Đăng nhập chưa thành công.");
        return;
      }
      const safeNext = nextPath && nextPath.startsWith("/") ? nextPath : null;
      if (safeNext) {
        router.push(safeNext);
      } else if (res.account?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/");
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 sm:px-6 py-8 sm:py-12">
      <div className="rounded-[2rem] border-2 border-amber-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-400 text-3xl border-b-4 border-orange-500">
            🐣
          </div>
          <h1 className="text-2xl font-black text-slate-900">
            {mode === "register"
              ? confirmationSent
                ? "Kiểm tra hộp thư Email của bạn"
                : "Đăng ký tài khoản Tiếng anh cho bé"
              : isParentLoginFlow
              ? "Đăng nhập dành cho Phụ huynh"
              : "Đăng nhập Tiếng anh cho bé"}
          </h1>
          {isParentLoginFlow && mode === "login" && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-black text-sky-800">
              <Users className="h-3.5 w-3.5" />
              <span>Xem Báo cáo tuần, Giới hạn thời gian &amp; Khóa PIN bảo vệ bé</span>
            </div>
          )}
          <p className="text-xs sm:text-sm font-semibold text-slate-500">
            {mode === "register"
              ? confirmationSent
                ? "Nhấn vào đường link xác nhận trong Email để kích hoạt tài khoản ngay"
                : "Hệ thống sẽ gửi đường link xác nhận đăng ký trực tiếp tới Email phụ huynh"
              : "Đăng nhập bằng Email phụ huynh, Tên đăng nhập hoặc Số điện thoại"}
          </p>
        </div>

        {/* Mode Switch */}
        {!confirmationSent && (
          <div className="grid grid-cols-2 rounded-2xl border-2 border-amber-100 bg-amber-50/70 p-1 gap-1 text-center text-sm font-extrabold">
            <Link
              href="/auth/register"
              className={`rounded-xl py-2 transition-colors ${
                mode === "register"
                  ? "bg-white text-sky-700 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Đăng ký mới
            </Link>
            <Link
              href="/auth/login"
              className={`rounded-xl py-2 transition-colors ${
                mode === "login"
                  ? "bg-white text-sky-700 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Đăng nhập
            </Link>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-2xl border-2 border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-bold text-rose-700"
          >
            {error}
          </div>
        )}

        {/* REGISTER STEP 1: FORM */}
        {mode === "register" && !confirmationSent && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="rounded-2xl border-2 border-sky-100 bg-sky-50/70 px-4 py-2.5 flex items-center gap-2.5 text-xs font-bold text-sky-900">
              <Mail className="h-4 w-4 text-sky-600 shrink-0" />
              <span>
                Sau khi nhấn Đăng ký, bạn chỉ cần mở Email và bấm vào đường link
                xác nhận — không cần nhập mã OTP.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="kid-name"
                  className="block text-xs font-extrabold text-slate-700"
                >
                  Tên gọi của bé
                </label>
                <input
                  id="kid-name"
                  type="text"
                  required
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="Ví dụ: Bé Bông, Minh Khôi"
                  className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="kid-stage"
                  className="block text-xs font-extrabold text-slate-700"
                >
                  Độ tuổi / Cấp học
                </label>
                <select
                  id="kid-stage"
                  value={stage}
                  onChange={(e) => setStage(e.target.value as KidStage)}
                  className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-bold text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
                >
                  {(
                    ["preschool", "primary_1_2", "primary_3_5"] as KidStage[]
                  ).map((k) => (
                    <option key={k} value={k}>
                      {KID_STAGE_META[k].emoji} {KID_STAGE_META[k].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="kid-email"
                className="block text-xs font-extrabold text-slate-700"
              >
                Địa chỉ Email nhận đường link xác nhận
              </label>
              <input
                id="kid-email"
                type="email"
                required
                value={contactInput}
                onChange={(e) => setContactInput(e.target.value)}
                placeholder="phuhuynh@gmail.com"
                className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm font-bold text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="kid-password"
                className="block text-xs font-extrabold text-slate-700"
              >
                Mật khẩu (tối thiểu 6 ký tự)
              </label>
              <div className="relative">
                <input
                  id="kid-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu bảo vệ tài khoản"
                  className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50/70 pl-4 pr-11 py-2.5 text-sm font-bold text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Mascot Selector */}
            <div className="space-y-1.5">
              <span className="block text-xs font-extrabold text-slate-700">
                Chọn bạn thú bông đồng hành cùng bé:
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {MASCOT_IDS.map((id) => {
                  const m = MASCOT_META[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMascot(id)}
                      className={`flex flex-col items-center rounded-2xl border-2 p-2 transition-all cursor-pointer ${
                        mascot === id
                          ? "border-orange-500 bg-amber-50 scale-105"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <span className="text-2xl">{m.emoji}</span>
                      <span className="text-[10px] font-extrabold text-slate-700 truncate max-w-full">
                        {m.name.split(" ")[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Parental Consent & Data Minimization (Child Privacy 3-10 years old) */}
            <label className="flex items-start gap-2.5 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 p-3.5 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={parentalConsent}
                onChange={(e) => setParentalConsent(e.target.checked)}
                required
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span className="leading-relaxed">
                Tôi là <strong>phụ huynh / người giám hộ hợp pháp</strong> và
                đồng ý tạo tài khoản học tập cho bé theo{" "}
                <Link
                  href="/quyen-rieng-tu"
                  target="_blank"
                  className="font-black text-emerald-700 underline hover:text-emerald-900"
                >
                  Chính sách Quyền riêng tư Trẻ em (3–10 tuổi)
                </Link>
                . Nền tảng chỉ lưu tên gọi/biệt danh của bé và email phụ huynh
                (không thu thập ảnh chân dung hay vị trí).
              </span>
            </label>

            <button
              type="submit"
              disabled={loading || !parentalConsent}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3.5 text-base font-black text-white hover:bg-sky-600 disabled:opacity-60 active:translate-y-0.5 transition-all cursor-pointer"
            >
              <ShieldCheck className="h-5 w-5" />
              <span>
                {loading
                  ? "Đang gửi link xác nhận..."
                  : "Đăng ký & Gửi link xác nhận qua Email"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* REGISTER STEP 2: CHECK INBOX FOR CONFIRMATION LINK */}
        {mode === "register" && confirmationSent && (
          <div className="space-y-5">
            <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-5 text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-xs">
                <MailCheck className="h-6 w-6" />
              </div>
              <p className="text-sm font-black text-emerald-900">
                Đã gửi link xác nhận tới:
              </p>
              <p className="text-base font-black text-slate-900">
                {maskedEmail}
              </p>
              {infoNotice && (
                <p className="text-xs font-bold text-emerald-800 leading-relaxed">
                  {infoNotice}
                </p>
              )}
            </div>

            <ol className="rounded-2xl border-2 border-sky-100 bg-sky-50/70 p-4 text-xs sm:text-sm font-bold text-sky-950 space-y-2 list-decimal list-inside">
              <li>Mở ứng dụng Email (Gmail / Outlook / iCloud) của bạn.</li>
              <li>
                Tìm email từ <strong>Tiếng anh cho bé</strong>{" "}
                *(kiểm tra thêm mục Spam / Quảng cáo nếu chưa thấy)*.
              </li>
              <li>
                Nhấn vào nút màu xanh <strong>Xác nhận đăng ký tài khoản</strong>{" "}
                trong email — bạn sẽ được chuyển tới trang chúc mừng và tự động
                vào Trang chủ ngay!
              </li>
            </ol>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={resendCooldown > 0 || loading}
                onClick={handleResendConfirmationLink}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-4 py-3 text-sm font-black text-white hover:bg-sky-600 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                />
                {resendCooldown > 0
                  ? `Gửi lại link sau ${resendCooldown}s`
                  : "Gửi lại link xác nhận"}
              </button>
              <Link
                href="/auth/login"
                className="flex-1 inline-flex items-center justify-center rounded-2xl border-2 border-slate-200 px-4 py-3 text-sm font-extrabold text-slate-700 hover:bg-slate-50"
              >
                Đến trang Đăng nhập
              </Link>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setConfirmationSent(false);
                  setError(null);
                  setInfoNotice(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Dùng địa chỉ Email khác
              </button>
            </div>
          </div>
        )}

        {/* LOGIN FORM */}
        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1">
              <label
                htmlFor="login-contact"
                className="block text-xs font-extrabold text-slate-700"
              >
                Email, Tên đăng nhập (username) hoặc Số điện thoại
              </label>
              <input
                id="login-contact"
                type="text"
                required
                value={contactInput}
                onChange={(e) => setContactInput(e.target.value)}
                placeholder="admin, 0912345678 hoặc phuhuynh@gmail.com"
                className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm font-bold text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="login-password"
                className="block text-xs font-extrabold text-slate-700"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50/70 pl-4 pr-11 py-2.5 text-sm font-bold text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3.5 text-base font-black text-white hover:bg-sky-600 disabled:opacity-60 active:translate-y-0.5 transition-all cursor-pointer"
            >
              <span>
                {loading
                  ? "Đang đăng nhập..."
                  : isParentLoginFlow
                  ? "Đăng nhập vào Cổng Phụ huynh 🛡️"
                  : "Đăng nhập ngay 🚀"}
              </span>
            </button>

            <div className="flex items-center justify-between text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setShowRecover((prev) => !prev);
                  setRecoverNotice(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1 text-sky-700 hover:underline cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Quên mật khẩu / Khôi phục tài khoản?
              </button>
              <Link
                href="/quyen-rieng-tu"
                className="text-slate-500 hover:text-slate-800 hover:underline"
              >
                An toàn trẻ em
              </Link>
            </div>

            {showRecover && (
              <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/70 p-4 space-y-3">
                <p className="text-xs font-black text-sky-900">
                  Khôi phục mật khẩu qua Email phụ huynh
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={recoverEmail}
                    onChange={(e) => setRecoverEmail(e.target.value)}
                    placeholder="Nhập email phụ huynh đã đăng ký"
                    className="flex-1 rounded-xl border-2 border-white bg-white px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={recoverLoading || !recoverEmail.includes("@")}
                    onClick={handleRecoverSubmit}
                    className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-black text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
                  >
                    {recoverLoading ? "Đang gửi..." : "Gửi link khôi phục"}
                  </button>
                </div>
                {recoverNotice && (
                  <p className="text-xs font-bold text-emerald-700">
                    ✅ {recoverNotice}
                  </p>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-amber-100 text-center space-y-2">
              <p className="text-[11px] font-extrabold text-slate-400 uppercase">
                Hoặc dùng thử nhanh
              </p>
              <button
                type="button"
                onClick={async () => {
                  const res = await quickDemoLogin();
                  if (res.ok) router.push("/");
                }}
                className="w-full rounded-2xl border-2 border-amber-200 bg-amber-50 py-2.5 text-xs sm:text-sm font-extrabold text-amber-800 hover:bg-amber-100 cursor-pointer"
              >
                🐰 Vào thử tài khoản mẫu: Bé Bông (0912345678)
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
