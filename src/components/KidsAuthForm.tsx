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
  Phone,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useKidsAuth } from "@/context/KidsAuthContext";
import {
  KID_STAGE_META,
  MASCOT_META,
  type ContactType,
  type KidStage,
  type MascotId,
} from "@/types/kids";

interface KidsAuthFormProps {
  mode: "login" | "register";
}

interface VerificationCapabilities {
  emailProvider: "resend" | "smtp" | "supabase" | null;
  smsProvider: "twilio" | "esms" | null;
  emailEnabled: boolean;
  smsEnabled: boolean;
}

const MASCOT_IDS: MascotId[] = ["bunny", "bear", "dino", "cat", "fox", "panda"];

const PROVIDER_BADGE: Record<string, string> = {
  supabase: "Supabase Email thật",
  resend: "Resend Email thật",
  smtp: "SMTP Email thật",
  twilio: "Twilio SMS thật",
  esms: "eSMS.vn thật",
};

export function KidsAuthForm({ mode }: KidsAuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const authErrorParam = searchParams.get("error");
  const {
    account,
    isAuthReady,
    registerVerified,
    loginWithContact,
    quickDemoLogin,
    logout,
    refreshSession,
  } = useKidsAuth();

  const [caps, setCaps] = useState<VerificationCapabilities | null>(null);

  // Registration state (default to Email since real Email verification works out of the box)
  const [contactType, setContactType] = useState<ContactType>("email");
  const [childName, setChildName] = useState("");
  const [contactInput, setContactInput] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [stage, setStage] = useState<KidStage>("primary_1_2");
  const [mascot, setMascot] = useState<MascotId>("bunny");

  // Real Verification Step 2 state
  const [otpStep, setOtpStep] = useState<1 | 2>(1);
  const [otpMode, setOtpMode] = useState<"custom_otp" | "supabase_email">(
    "supabase_email"
  );
  const [activeProvider, setActiveProvider] = useState<string>("");
  const [otpCode, setOtpCode] = useState("");
  const [maskedContact, setMaskedContact] = useState("");
  const [normalizedContact, setNormalizedContact] = useState("");
  const [step2Message, setStep2Message] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [error, setError] = useState<string | null>(
    authErrorParam === "email_verify_expired"
      ? "Đường dẫn xác thực email đã hết hạn hoặc đã được dùng. Phụ huynh hãy đăng nhập hoặc yêu cầu gửi lại."
      : authErrorParam === "email_verify_failed"
      ? "Không thể xác thực liên kết email. Vui lòng thử lại."
      : null
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (mode !== "register") return;
    fetch("/api/auth/verification-config", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: (VerificationCapabilities & { ok?: boolean }) | null) => {
        if (data?.ok) {
          setCaps({
            emailProvider: data.emailProvider,
            smsProvider: data.smsProvider,
            emailEnabled: data.emailEnabled,
            smsEnabled: data.smsEnabled,
          });
        }
      })
      .catch(() => {});
  }, [mode]);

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
              Đã xác thực {account.contactType === "phone" ? "SĐT" : "Email"}
            </span>
            <h1 className="text-2xl font-black text-slate-900">
              {account.childName}
            </h1>
            <p className="text-sm font-bold text-slate-500">
              {account.parentContact}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            {account.role === "admin" && (
              <Link
                href="/admin"
                className="flex-1 rounded-2xl bg-violet-600 border-b-4 border-violet-800 py-3 text-sm font-black text-white hover:bg-violet-700"
              >
                Vào trang Quản trị
              </Link>
            )}
            <Link
              href="/ho-so"
              className="flex-1 rounded-2xl bg-sky-500 border-b-4 border-sky-700 py-3 text-sm font-black text-white hover:bg-sky-600"
            >
              Vào Góc của bé
            </Link>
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

  const handleRequestOtp = async (e?: React.FormEvent, isResend = false) => {
    e?.preventDefault();
    setError(null);

    if (!isResend) {
      if (childName.trim().length < 2) {
        setError("Phụ huynh hãy nhập tên của bé (tối thiểu 2 ký tự).");
        return;
      }
      if (password.length < 6) {
        setError("Mật khẩu cần có ít nhất 6 ký tự.");
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact: isResend ? normalizedContact || contactInput : contactInput,
          contactType,
          resend: isResend,
          name: childName,
          password,
          stage,
          mascot,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        mode?: "custom_otp" | "supabase_email" | "instant_session";
        provider?: string;
        maskedContact?: string;
        normalizedContact?: string;
        message?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Không thể gửi xác thực lúc này.");
        return;
      }

      if (data.mode === "instant_session") {
        await refreshSession();
        router.push("/ho-so?verified=1");
        router.refresh();
        return;
      }

      setOtpMode(data.mode === "custom_otp" ? "custom_otp" : "supabase_email");
      setActiveProvider(data.provider ?? "");
      setMaskedContact(data.maskedContact ?? contactInput);
      setNormalizedContact(data.normalizedContact ?? contactInput);
      setStep2Message(data.message ?? null);
      setResendCooldown(20);
      setOtpStep(2);
    } catch {
      setError("Lỗi kết nối khi gửi yêu cầu xác thực.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const verifyRes = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact: normalizedContact,
          contactType,
          code: otpCode,
          mode: otpMode,
        }),
      });
      const verifyData = (await verifyRes.json()) as {
        ok: boolean;
        error?: string;
        verifiedAt?: string;
        sessionCreated?: boolean;
      };

      if (!verifyRes.ok || !verifyData.ok) {
        setError(verifyData.error ?? "Mã xác thực không đúng.");
        return;
      }

      // If Supabase Auth verifyOtp already confirmed account & created session
      if (verifyData.sessionCreated) {
        await refreshSession();
        router.push("/ho-so?verified=1");
        router.refresh();
        return;
      }

      // Otherwise complete registration using server-verified OTP proof cookie
      const regRes = await registerVerified({
        childName,
        parentContact: normalizedContact,
        contactType,
        verifiedAt: verifyData.verifiedAt ?? new Date().toISOString(),
        password,
        stage,
        mascot,
      });

      if (!regRes.ok) {
        setError(regRes.error ?? "Không thể hoàn tất đăng ký.");
        return;
      }

      router.push("/ho-so?verified=1");
      router.refresh();
    } catch {
      setError("Có lỗi xảy ra khi xác thực mã OTP.");
    } finally {
      setLoading(false);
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
              ? otpStep === 1
                ? "Đăng ký tài khoản Tiếng anh cho bé"
                : otpMode === "supabase_email"
                ? "Xác thực Email phụ huynh"
                : "Nhập mã xác thực OTP 6 số"
              : "Đăng nhập Tiếng anh cho bé"}
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-slate-500">
            {mode === "register"
              ? "Xác thực thật qua Email (Supabase / Resend / SMTP) hoặc SMS (Twilio / eSMS.vn)"
              : "Đăng nhập bằng Email, Tên đăng nhập (username) hoặc Số điện thoại"}
          </p>
        </div>

        {/* Mode Switch */}
        {otpStep === 1 && (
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

        {/* REGISTER STEP 1 */}
        {mode === "register" && otpStep === 1 && (
          <form onSubmit={(e) => handleRequestOtp(e, false)} className="space-y-4">
            {/* Email vs Phone Selector with Real Provider Status */}
            <div className="space-y-1.5">
              <span className="block text-xs font-extrabold text-slate-600">
                Chọn kênh xác thực thật
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setContactType("email");
                    setContactInput("");
                    setError(null);
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl border-2 py-2.5 px-2 transition-all cursor-pointer ${
                    contactType === "email"
                      ? "border-sky-500 bg-sky-50 text-sky-800"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold">
                    <Mail className="h-4 w-4" />
                    Email phụ huynh
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600">
                    {caps?.emailProvider
                      ? `✓ ${PROVIDER_BADGE[caps.emailProvider]}`
                      : "✓ Xác thực thật"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setContactType("phone");
                    setContactInput("");
                    setError(null);
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl border-2 py-2.5 px-2 transition-all cursor-pointer ${
                    contactType === "phone"
                      ? "border-sky-500 bg-sky-50 text-sky-800"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold">
                    <Phone className="h-4 w-4" />
                    Số điện thoại
                  </span>
                  <span
                    className={`text-[10px] font-bold ${
                      caps?.smsEnabled ? "text-emerald-600" : "text-amber-600"
                    }`}
                  >
                    {caps?.smsProvider
                      ? `✓ ${PROVIDER_BADGE[caps.smsProvider]}`
                      : "Chờ SMS API key"}
                  </span>
                </button>
              </div>
            </div>

            {contactType === "phone" && caps && !caps.smsEnabled && (
              <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-800">
                Cổng SMS thật (Twilio / eSMS.vn) chưa được gắn API key trên
                server. Phụ huynh có thể chuyển sang tab{" "}
                <button
                  type="button"
                  onClick={() => {
                    setContactType("email");
                    setContactInput("");
                    setError(null);
                  }}
                  className="underline font-black text-sky-700 cursor-pointer"
                >
                  Email phụ huynh
                </button>{" "}
                để nhận xác thực thật ngay lập tức.
              </div>
            )}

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
                htmlFor="kid-contact"
                className="block text-xs font-extrabold text-slate-700"
              >
                {contactType === "phone"
                  ? "Số điện thoại Việt Nam (nhận SMS OTP thật)"
                  : "Địa chỉ Email thật của phụ huynh"}
              </label>
              <input
                id="kid-contact"
                type={contactType === "email" ? "email" : "tel"}
                required
                value={contactInput}
                onChange={(e) => setContactInput(e.target.value)}
                placeholder={
                  contactType === "phone"
                    ? "0912345678 hoặc +84912345678"
                    : "phuhuynh@gmail.com"
                }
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

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3.5 text-base font-black text-white hover:bg-sky-600 disabled:opacity-60 active:translate-y-0.5 transition-all cursor-pointer"
            >
              <ShieldCheck className="h-5 w-5" />
              <span>
                {loading
                  ? "Đang gửi xác thực..."
                  : contactType === "phone"
                  ? "Gửi mã SMS OTP thật"
                  : "Gửi xác thực tới Email thật"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* REGISTER STEP 2: REAL EMAIL / SMS VERIFICATION */}
        {mode === "register" && otpStep === 2 && (
          <form onSubmit={handleVerifyAndRegister} className="space-y-5">
            <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4 text-center space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-0.5 text-[11px] font-black text-emerald-700 shadow-2xs">
                <MailCheck className="h-3.5 w-3.5" />
                <span>
                  {PROVIDER_BADGE[activeProvider] || "Xác thực thật"}
                </span>
              </div>
              <p className="text-xs font-bold text-emerald-900">
                {step2Message ??
                  `Đã gửi xác thực thật tới ${maskedContact}.`}
              </p>
              <p className="text-base font-black text-slate-900">
                {maskedContact}
              </p>
            </div>

            {otpMode === "supabase_email" && (
              <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-3.5 text-xs font-bold text-sky-900 space-y-1 leading-relaxed">
                <p>
                  <strong>Cách 1 (Nhanh nhất):</strong> Mở hộp thư{" "}
                  <span className="underline">{maskedContact}</span> (kiểm tra
                  cả mục Spam) và nhấn vào nút <strong>Confirm your mail</strong>{" "}
                  — trình duyệt sẽ tự động đăng nhập vào Góc của bé.
                </p>
                <p>
                  <strong>Cách 2:</strong> Nếu email có kèm mã OTP 6 chữ số,
                  nhập trực tiếp mã vào ô bên dưới:
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="otp-code"
                className="block text-xs font-extrabold text-slate-700 text-center"
              >
                Nhập 6 chữ số OTP nhận được từ{" "}
                {contactType === "phone" ? "tin nhắn SMS" : "Email"}
              </label>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="• • • • • •"
                className="w-full rounded-2xl border-2 border-sky-300 bg-white px-4 py-3.5 text-center font-mono text-2xl font-black tracking-[0.4em] text-slate-900 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || otpCode.length !== 6}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-5 py-3.5 text-base font-black text-white hover:bg-emerald-600 disabled:opacity-50 active:translate-y-0.5 transition-all cursor-pointer"
            >
              <KeyRound className="h-5 w-5" />
              <span>
                {loading
                  ? "Đang xác thực..."
                  : "Xác thực & Kích hoạt tài khoản"}
              </span>
            </button>

            <div className="flex items-center justify-between text-xs font-bold pt-1">
              <button
                type="button"
                onClick={() => {
                  setOtpStep(1);
                  setOtpCode("");
                  setError(null);
                }}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Đổi Email / SĐT
              </button>

              <button
                type="button"
                disabled={resendCooldown > 0 || loading}
                onClick={() => handleRequestOtp(undefined, true)}
                className="inline-flex items-center gap-1 text-sky-600 hover:text-sky-800 disabled:text-slate-400 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {resendCooldown > 0
                  ? `Gửi lại sau ${resendCooldown}s`
                  : "Gửi lại xác thực"}
              </button>
            </div>
          </form>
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
              <span>{loading ? "Đang đăng nhập..." : "Đăng nhập ngay 🚀"}</span>
            </button>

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
