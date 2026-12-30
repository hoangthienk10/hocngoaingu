import Link from "next/link";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  GraduationCap,
  Headphones,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";

export const metadata = {
  title: "Phương pháp giáo dục — Tiếng anh cho bé",
  description:
    "Tìm hiểu chi tiết phương pháp dạy tiếng Anh chuẩn tâm lý lứa tuổi 3–10: Tập trung 1 hình – 1 từ, Lặp lại ngắt quãng SRS, Hồi tưởng chủ động và chuẩn Cambridge Young Learners.",
};

export default function PedagogyPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-9 sm:py-12 space-y-10">
      {/* Hero */}
      <section className="rounded-[2rem] border-2 border-sky-200 dark:border-slate-800 bg-gradient-to-br from-sky-50 via-white to-amber-50 dark:from-slate-900 dark:via-slate-900 dark:to-sky-950/50 p-7 sm:p-10 space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 dark:bg-sky-950 px-3.5 py-1 text-xs font-black text-sky-800 dark:text-sky-300">
          <GraduationCap className="h-4 w-4" />
          Phương pháp giáo dục chuẩn tâm lý trẻ nhỏ
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white leading-tight">
          Học tự nhiên như tiếng mẹ đẻ — Không áp lực, nhớ sâu lâu dài
        </h1>
        <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
          Chương trình <strong>Tiếng anh cho bé</strong> được thiết kế riêng cho
          trẻ em Việt Nam từ <strong>3 đến 10 tuổi</strong>, dựa trên 4 nguyên
          lý khoa học nhận thức: <em>Giảm tải thị giác (1 hình – 1 từ)</em>,{" "}
          <em>Nghe – Nhại chuẩn âm thanh 24 kHz</em>,{" "}
          <em>Hồi tưởng chủ động (Active Recall)</em> và{" "}
          <em>Lặp lại ngắt quãng thông minh (Spaced Repetition – SRS)</em>.
        </p>
      </section>

      {/* 4 Core Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[
          {
            icon: Target,
            color: "text-rose-600 bg-rose-100 dark:bg-rose-950",
            title: "1. Tập trung đơn điểm (1 hình độc bản — 1 từ vựng)",
            body: "Trẻ nhỏ rất dễ bị phân tâm khi màn hình có quá nhiều chữ hoặc hình giống nhau. Mỗi thẻ học chỉ hiển thị đúng 1 từ vựng đi kèm 1 hình minh họa độc bản (dải màu thuần khiết cho màu sắc, thẻ chấm đếm cho số đếm, tranh ngữ cảnh riêng cho từng khái niệm) giúp não bộ gắn trực tiếp âm thanh với nghĩa mà không cần dịch máy móc.",
          },
          {
            icon: Headphones,
            color: "text-sky-600 bg-sky-100 dark:bg-sky-950",
            title: "2. Chuẩn hóa âm thanh 24 kHz & Luyện nói AI",
            body: "Toàn bộ hệ thống sử dụng 2 nút phát âm riêng biệt Tiếng Anh (giọng Mỹ chuẩn) và Tiếng Việt (giọng phổ thông chuẩn) phản hồi tức thì, không nối giọng méo tiếng. Kết hợp tính năng đánh giá phát âm qua micro chấm điểm trực quan giúp bé mạnh dạn nói to mỗi ngày.",
          },
          {
            icon: Brain,
            color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-950",
            title: "3. Ôn tập thông minh SRS (Nhắc đúng từ bé hay quên)",
            body: "Hệ thống tự động ghi nhận những từ bé chọn sai hoặc đánh dấu chưa nhớ để đưa vào hàng đợi Ôn tập thông minh theo chu kỳ 1 ngày – 3 ngày – 7 ngày, giúp chuyển từ vựng từ trí nhớ ngắn hạn sang trí nhớ dài hạn.",
          },
          {
            icon: Clock,
            color: "text-amber-600 bg-amber-100 dark:bg-amber-950",
            title: "4. Vi bài học 4–8 phút & Kiểm soát thời gian màn hình",
            body: "Mỗi bài học được chia nhỏ đúng khả năng tập trung của trẻ (4 phút cho Mầm non, 6–8 phút cho Tiểu học). Phụ huynh chủ động đặt giới hạn thời gian sử dụng mỗi ngày (15–60 phút) trong Cổng Phụ huynh để bảo vệ thị lực của bé.",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.title}
              className="rounded-3xl border-2 border-amber-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3 shadow-xs"
            >
              <span
                className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${item.color}`}
              >
                <Icon className="h-6 w-6" />
              </span>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                {item.title}
              </h2>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.body}
              </p>
            </article>
          );
        })}
      </section>

      {/* Age Roadmap Table */}
      <section className="rounded-[2rem] border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="h-5 w-5 text-sky-600" />
            Lộ trình phân tầng 3.000 bài học theo đúng độ tuổi &amp; khung CEFR
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
            Mỗi độ tuổi gồm 1.000 bài học độc lập (20 chủ đề × 50 bài: 360 Dễ →
            340 Trung bình → 300 Nâng cao).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              stage: "🐣 Mầm non (3 – 5 tuổi)",
              cefr: "Tiền Pre-A1",
              focus: "Tắm ngôn ngữ qua hình lớn & âm thanh",
              items: [
                "Không đòi hỏi bé phải biết đọc chữ",
                "Trắc nghiệm 3 lựa chọn hình trực quan",
                "Mỗi bài 4 phút, giọng đọc ấm áp dễ hiểu",
              ],
            },
            {
              stage: "🎒 Tiểu học Lớp 1 – 2 (6 – 7 tuổi)",
              cefr: "Pre-A1 Starters",
              focus: "Từ vựng nền tảng, ghép chữ & câu đơn",
              items: [
                "Làm quen phiên âm IPA và mặt chữ tiếng Anh",
                "Bổ sung trò chơi ghép chữ cái & truyện kể",
                "Bám sát từ vựng chương trình Tiểu học & Starters",
              ],
            },
            {
              stage: "🚀 Tiểu học Lớp 3 – 5 (8 – 10 tuổi)",
              cefr: "A1 – A2 Movers",
              focus: "Giao tiếp ngữ cảnh, khoa học & văn hóa",
              items: [
                "Mẫu câu hoàn chỉnh, luyện nói AI đánh giá % chuẩn",
                "Mở rộng 20 chủ đề thực tế: Khoa học, Địa lý, Công nghệ",
                "Tích lũy XP, huy hiệu và thi đua trên Bảng xếp hạng",
              ],
            },
          ].map((col) => (
            <div
              key={col.stage}
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {col.stage}
                </h3>
                <span className="rounded-full bg-sky-100 dark:bg-sky-950 px-2.5 py-0.5 text-[11px] font-black text-sky-700 dark:text-sky-300">
                  {col.cefr}
                </span>
              </div>
              <p className="text-xs font-extrabold text-orange-600 dark:text-orange-400">
                {col.focus}
              </p>
              <ul className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {col.items.map((pt) => (
                  <li key={pt} className="flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/kiem-tra-dau-vao"
          className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-6 py-3.5 text-sm font-black text-white hover:bg-sky-600"
        >
          <Sparkles className="h-4 w-4" />
          Làm bài kiểm tra đầu vào cho bé
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/doi-ngu"
          className="inline-flex items-center gap-2 rounded-2xl border-2 border-amber-300 bg-white dark:bg-slate-900 px-5 py-3.5 text-sm font-black text-slate-700 dark:text-slate-200 hover:bg-amber-50"
        >
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Xem đội ngũ biên soạn &amp; nguồn nội dung
        </Link>
      </div>
    </div>
  );
}
