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
            <footer className="border-t-2 border-amber-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 py-7 mt-14">
              <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2 font-extrabold text-slate-700 dark:text-slate-200">
                  <span className="text-lg">🐣</span>
                  <span>Tiếng anh cho bé — Học vui mỗi ngày cùng AI</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-4 font-bold">
                  <Link
                    href="/"
                    className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                  >
                    Kho bài học
                  </Link>
                  <Link
                    href="/ai-studio"
                    className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                  >
                    Tạo bài học bằng AI
                  </Link>
                  <Link
                    href="/dashboard"
                    className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                  >
                    Bảng tiến độ
                  </Link>
                  <Link
                    href="/auth/register"
                    className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                  >
                    Đăng ký tài khoản
                  </Link>
                  <a
                    href={FACEBOOK_COMMUNITY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1877F2] px-3.5 py-1.5 text-xs font-black text-white shadow-xs hover:bg-[#1464cf] transition-colors"
                  >
                    <FacebookIcon className="h-3.5 w-3.5" />
                    <span>Cộng đồng Facebook</span>
                  </a>
                </div>
              </div>
            </footer>
          </KidsAuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
