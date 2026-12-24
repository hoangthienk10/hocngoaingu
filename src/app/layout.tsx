import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { Header } from "@/components/Header";
import { AuthProvider } from "@/context/AuthContext";
import { getAllTopics } from "@/lib/vocabulary";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LingoFlip — Học Từ Vựng Tiếng Anh Với Flashcard & Mini Quiz",
  description:
    "Website học từ vựng tiếng Anh hiện đại với thẻ lật Flashcard, phát âm chuẩn Web Speech API, Mini Quiz kiểm tra trí nhớ, trang cá nhân học viên và lộ trình học tập riêng.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const topics = getAllTopics();

  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
        <AuthProvider>
          <Header topics={topics} />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-slate-200/80 bg-white/80 py-6 mt-12">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-slate-500">
              <p className="font-medium text-slate-600">
                LingoFlip — Học tiếng Anh mỗi ngày với Flashcard, Mini Quiz &amp; Lộ trình cá nhân
              </p>
              <p>
                Tài khoản, lộ trình &amp; tiến độ được lưu riêng biệt trên trình duyệt (LocalStorage)
              </p>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
