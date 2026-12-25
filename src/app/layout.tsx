import type { Metadata } from "next";
import Link from "next/link";
import { Be_Vietnam_Pro } from "next/font/google";
import { Header } from "@/components/Header";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LingoFlip — Tự Học Tiếng Anh Theo Ngữ Cảnh & Lặp Lại Ngắt Quãng",
  description:
    "Nền tảng tự học tiếng Anh theo ngữ cảnh thực tế: Chẩn đoán CEFR 3 phút, luyện nghe-đọc đồng bộ với Click-to-Lookup, Active Recall và ôn tập SRS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 selection:bg-indigo-100 dark:selection:bg-indigo-900 selection:text-indigo-900 dark:selection:text-indigo-100 transition-colors">
        <ThemeProvider>
          <AuthProvider>
            <Header />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80 py-8 mt-14">
              <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <div className="space-y-1 text-center sm:text-left">
                  <p className="font-bold text-slate-700 dark:text-slate-200">
                    LingoFlip — English Self-Study MVP
                  </p>
                  <p className="text-xs">
                    Hỗ trợ Guest Mode • Đồng bộ LocalStorage • Sẵn sàng mở rộng CMS/SRS
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-medium">
                  <Link
                    href="/placement-test"
                    className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    Test 3 phút
                  </Link>
                  <Link
                    href="/roadmap"
                    className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    Lộ trình
                  </Link>
                  <Link
                    href="/lessons"
                    className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    Thư viện bài học
                  </Link>
                  <Link
                    href="/community"
                    className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    Cộng đồng
                  </Link>
                  <Link
                    href="/leaderboard"
                    className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    Bảng xếp hạng
                  </Link>
                  <Link
                    href="/admin"
                    className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    Quản trị
                  </Link>
                  <Link
                    href="/pricing"
                    className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    Gói học
                  </Link>
                  <Link
                    href="/about"
                    className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    Phương pháp &amp; Minh bạch
                  </Link>
                </div>
              </div>
            </footer>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
