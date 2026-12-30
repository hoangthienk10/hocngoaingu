import type { Metadata } from "next";
import Link from "next/link";
import { Nunito } from "next/font/google";
import {
  FACEBOOK_COMMUNITY_URL,
  FacebookIcon,
} from "@/components/FacebookCommunityButton";
import { FloatingAnnouncementBanner } from "@/components/FloatingAnnouncementBanner";
import { KidsHeader } from "@/components/KidsHeader";
import { KidsAuthProvider } from "@/context/KidsAuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title:
    "Tiếng anh cho bé — Học Tiếng Anh Vui Nhộn Cùng AI Cho Mầm Non & Tiểu Học",
  description:
    "Website học tiếng Anh thân thiện cho học sinh mầm non và tiểu học Việt Nam: bài học sinh động bằng AI, phát âm chuẩn chậm rõ, trò chơi săn sao vàng và xác thực tài khoản Email/Số điện thoại.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={nunito.variable} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-[#fffbf2] dark:bg-slate-950 text-slate-800 dark:text-slate-100 selection:bg-amber-200 dark:selection:bg-sky-900 selection:text-slate-900 dark:selection:text-white transition-colors">
        <ThemeProvider>
          <KidsAuthProvider>
            <div className="sticky top-0 z-40">
              <FloatingAnnouncementBanner />
              <KidsHeader />
            </div>
            <main className="flex-1">{children}</main>
            <footer className="border-t-2 border-amber-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 py-10 mt-14">
              <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs sm:text-sm">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white text-base">
                      <span className="text-xl">🐣</span>
                      <span>Tiếng anh cho bé</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 leading-relaxed">
                      Chương trình học Tiếng Anh chuẩn tâm lý trẻ em Việt Nam
                      (3–10 tuổi): 3.000 bài học độc bản, giọng đọc chuẩn 24 kHz,
                      ôn tập thông minh SRS và báo cáo tuần cho phụ huynh.
                    </p>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 text-[11px] font-black text-emerald-800 dark:text-emerald-300">
                      📱 Phiên bản tối ưu Điện thoại &amp; Học ngoại tuyến
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <p className="font-black text-slate-900 dark:text-white">
                      Học tập thông minh
                    </p>
                    <ul className="space-y-1.5 font-bold text-slate-600 dark:text-slate-400">
                      <li>
                        <Link href="/kiem-tra-dau-vao" className="hover:text-sky-600">
                          🎯 Kiểm tra đầu vào (CEFR)
                        </Link>
                      </li>
                      <li>
                        <Link href="/on-tap" className="hover:text-sky-600">
                          🧠 Ôn tập thông minh SRS
                        </Link>
                      </li>
                      <li>
                        <Link href="/bang-xep-hang" className="hover:text-sky-600">
                          🏆 Bảng xếp hạng XP
                        </Link>
                      </li>
                      <li>
                        <Link href="/ai-studio" className="hover:text-sky-600">
                          ✨ Xưởng bài học AI an toàn
                        </Link>
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-2.5">
                    <p className="font-black text-slate-900 dark:text-white">
                      Minh bạch &amp; Tin cậy
                    </p>
                    <ul className="space-y-1.5 font-bold text-slate-600 dark:text-slate-400">
                      <li>
                        <Link href="/phuong-phap" className="hover:text-sky-600">
                          🎓 Phương pháp giáo dục
                        </Link>
                      </li>
                      <li>
                        <Link href="/doi-ngu" className="hover:text-sky-600">
                          👩‍🏫 Đội ngũ biên soạn &amp; Nguồn nội dung
                        </Link>
                      </li>
                      <li>
                        <Link href="/hoi-dap" className="hover:text-sky-600">
                          ❓ Câu hỏi thường gặp (FAQ)
                        </Link>
                      </li>
                      <li>
                        <Link href="/quyen-rieng-tu" className="hover:text-sky-600">
                          🛡️ Chính sách quyền riêng tư trẻ em
                        </Link>
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-3">
                    <p className="font-black text-slate-900 dark:text-white">
                      Dành cho Phụ huynh
                    </p>
                    <div className="flex flex-col gap-2">
                      <Link
                        href="/phu-huynh"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2 text-xs font-black text-amber-900 dark:text-amber-200 hover:bg-amber-100 transition-colors"
                      >
                        👨‍👩‍👧 Cổng Phụ huynh &amp; Báo cáo tuần
                      </Link>
                      <a
                        href={FACEBOOK_COMMUNITY_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] px-3.5 py-2 text-xs font-black text-white shadow-xs hover:bg-[#1464cf] transition-colors"
                      >
                        <FacebookIcon className="h-3.5 w-3.5" />
                        <span>Liên hệ Hỗ trợ Phụ huynh (Facebook)</span>
                      </a>
                      <a
                        href="mailto:hotro@storemall.top?subject=Ho%20tro%20Phu%20huynh%20-%20Tieng%20anh%20cho%20be"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                      >
                        ✉️ Email: hotro@storemall.top
                      </a>
                    </div>
                  </div>
                </div>

                <div className="border-t border-amber-100 dark:border-slate-800 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] sm:text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span>
                    © {new Date().getFullYear()} Tiếng anh cho bé • An toàn tuyệt
                    đối cho trẻ 3–10 tuổi • Không quảng cáo
                  </span>
                  <Link
                    href="/auth/login?next=/phu-huynh"
                    className="text-sky-700 dark:text-sky-400 hover:underline font-extrabold"
                  >
                    Đăng nhập Phụ huynh →
                  </Link>
                </div>
              </div>
            </footer>
          </KidsAuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
