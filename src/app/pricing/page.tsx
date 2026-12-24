import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, ShieldCheck, Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "Bảng gói Freemium minh bạch — LingoFlip",
  description:
    "So sánh rõ ràng giữa gói Miễn phí (Guest & Học viên) và gói Pro chuyên sâu, không chi phí ẩn.",
};

const PLANS = [
  {
    name: "Miễn phí (Free / Guest)",
    price: "0đ",
    period: "mãi mãi",
    description:
      "Đủ để trải nghiệm phương pháp học ngữ cảnh, kiểm tra trình độ và ôn tập từ vựng hằng ngày.",
    highlighted: false,
    ctaLabel: "Bắt đầu học miễn phí",
    ctaHref: "/placement-test",
    features: [
      "Test chẩn đoán CEFR 3 phút (A1–C1) không cần đăng nhập",
      "Học thử các bài học mẫu theo ngữ cảnh (Nghe 0.8x/1.0x + Click tra từ)",
      "Bài tập Active Recall giải thích chi tiết ngay khi sai",
      "Sổ tay từ vựng & Flashcard SRS lưu cục bộ (LocalStorage)",
      "Dashboard theo dõi streak, phút luyện tuần & tỷ lệ đúng kỹ năng",
    ],
  },
  {
    name: "Pro Tự học chuyên sâu",
    price: "149.000đ",
    period: "/ tháng",
    description:
      "Dành cho người đi làm muốn mở toàn bộ kho bài công sở, âm thanh phòng thu bản xứ và đồng bộ đa thiết bị.",
    highlighted: true,
    ctaLabel: "Đăng ký tài khoản để dùng thử",
    ctaHref: "/auth/register",
    features: [
      "Mọi tính năng của gói Miễn phí",
      "Mở khóa 100% thư viện bài học B1–C1 & lộ trình công sở chuyên sâu",
      "Audio MP3 thu âm chuẩn bản xứ nhiều giọng (Anh-Mỹ, Anh-Anh)",
      "Đồng bộ sổ tay SRS & tiến độ qua đám mây giữa điện thoại và máy tính",
      "Báo cáo điểm yếu ngữ pháp & nhắc lịch ôn tập thông minh hàng ngày",
    ],
  },
  {
    name: "Nhóm & Doanh nghiệp",
    price: "Liên hệ",
    period: "từ 10 thành viên",
    description:
      "Tùy biến bộ bài học theo tình huống nội bộ (họp kỹ thuật, email khách hàng, thuyết trình).",
    highlighted: false,
    ctaLabel: "Xem phương pháp biên soạn",
    ctaHref: "/about",
    features: [
      "Toàn bộ quyền lợi gói Pro cho từng nhân sự",
      "Biên soạn riêng bài học gắn với quy trình công việc của nhóm",
      "Dashboard tổng hợp tiến độ & tỷ lệ hoàn thành theo phòng ban",
      "Xuất báo cáo định kỳ & hỗ trợ triển khai nội bộ",
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 px-3.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          Freemium minh bạch • Không ép nhập thẻ khi học thử
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Chọn gói phù hợp với nhịp tự học của bạn
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Bạn luôn có thể kiểm tra trình độ và học thử ở chế độ Guest trước khi
          quyết định nâng cấp.
        </p>
      </div>

      {/* Pricing Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`flex flex-col rounded-3xl border p-6 sm:p-8 shadow-sm ${
              plan.highlighted
                ? "border-indigo-500 bg-white dark:bg-slate-900 ring-2 ring-indigo-200 dark:ring-indigo-900"
                : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900"
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {plan.name}
                </h2>
                {plan.highlighted && (
                  <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    Phổ biến
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                  {plan.price}
                </span>
                <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
                  {plan.period}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {plan.description}
              </p>
            </div>

            <ul className="my-6 space-y-3 flex-1 border-t border-slate-100 dark:border-slate-800 pt-6">
              {plan.features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                >
                  <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <Link
              href={plan.ctaHref}
              className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold transition-colors ${
                plan.highlighted
                  ? "bg-indigo-600 text-white hover:bg-indigo-700"
                  : "border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
            >
              <span>{plan.ctaLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ))}
      </div>

      {/* Transparency Commitment */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col sm:flex-row items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            Cam kết minh bạch thanh toán &amp; nội dung
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Trong phiên bản MVP hiện tại, mọi tính năng học thử, test CEFR và
            SRS cục bộ đều mở hoàn toàn miễn phí để bạn đánh giá thực tế. Hủy
            gia hạn 1 chạm bất cứ lúc nào khi ra mắt gói Pro chính thức — không
            tự động thu phí ẩn.
          </p>
        </div>
      </section>
    </div>
  );
}
