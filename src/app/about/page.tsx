import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Repeat,
  Scale,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Phương pháp biên soạn & Minh bạch — LingoFlip",
  description:
    "Tìm hiểu phương pháp tự học tiếng Anh dựa trên CEFR, Active Recall, SRS và nguyên tắc tách bạch nội dung học thuật với đối tác.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      <header className="space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 px-3.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Minh bạch học thuật &amp; Phương pháp luận
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Cách LingoFlip biên soạn bài học và bảo vệ trải nghiệm tự học
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Chúng tôi tin rằng người tự học xứng đáng có một nền tảng gọn nhẹ,
          trung thực về lộ trình tiến bộ và tách biệt rõ ràng giữa kiến thức học
          thuật với thông tin thương mại.
        </p>
      </header>

      {/* 3 Pedagogical Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            1. Ngữ cảnh trước, quy tắc sau
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Mọi từ vựng và cấu trúc đều đi ra từ hội thoại hoặc email có thật
            theo khung CEFR (A1–C1), giúp bạn hiểu sắc thái sử dụng thay vì học
            từ rời rạc.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400">
            <Brain className="h-5 w-5" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            2. Gợi nhớ chủ động (Active Recall)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Ngay sau phần nghe-đọc là các bài tập trắc nghiệm ngữ cảnh, điền từ
            và sắp xếp câu kèm giải thích tức thì khi sai.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
            <Repeat className="h-5 w-5" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            3. Lặp lại ngắt quãng (SRS)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Các từ bạn tự lưu và các câu từng làm sai được tự động gom về mục Ôn
            tập với 3 mức tự chấm (Quên / Mơ hồ / Nhớ) để tối ưu lịch ôn.
          </p>
        </div>
      </section>

      {/* Editorial Independence & Partner Separation Policy */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
            <Scale className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Quy tắc tách bạch nội dung học thuật &amp; liên kết đối tác
          </h2>
        </div>

        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-1" />
            <p>
              <strong>Độc lập kết quả chẩn đoán:</strong> Điểm ước lượng CEFR
              và lộ trình gợi ý hoàn toàn dựa trên thuật toán đánh giá câu trả
              lời của học viên, không chèn ưu đãi mua hàng vào giữa kết quả học
              thuật.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-1" />
            <p>
              <strong>Gắn nhãn rõ ràng khu vực thương mại:</strong> Mọi khu vực
              giới thiệu gói nâng cấp, tài liệu liên kết (affiliate) hoặc ưu đãi
              đối tác đều được đặt trong khung tách biệt và ghi nhãn minh bạch.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-1" />
            <p>
              <strong>Kiến trúc dữ liệu mở rộng:</strong> Nội dung bài học được
              tách hoàn toàn khỏi giao diện (JSON/TypeScript modules) giúp đội
              ngũ chuyên môn dễ dàng rà soát, cập nhật phiên bản và kết nối
              CMS/SRS về sau.
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/placement-test"
          className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 transition-colors"
        >
          Làm test trình độ 3 phút
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/lessons"
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          Xem thư viện bài học
        </Link>
      </div>
    </div>
  );
}
