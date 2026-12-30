import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  ShieldCheck,
  Users,
} from "lucide-react";

export const metadata = {
  title: "Đội ngũ biên soạn & Nguồn nội dung — Tiếng anh cho bé",
  description:
    "Minh bạch quy trình biên soạn học liệu, nguồn chuẩn chương trình Cambridge Young Learners, Bộ GD&ĐT và tiêu chuẩn kiểm duyệt an toàn nội dung cho trẻ 3–10 tuổi.",
};

export default function EditorialTeamPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-9 sm:py-12 space-y-10">
      <section className="rounded-[2rem] border-2 border-emerald-200 dark:border-slate-800 bg-gradient-to-br from-emerald-50 via-white to-sky-50 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40 p-7 sm:p-10 space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950 px-3.5 py-1 text-xs font-black text-emerald-800 dark:text-emerald-300">
          <Users className="h-4 w-4" />
          Minh bạch học thuật &amp; Chất lượng nội dung
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white leading-tight">
          Đội ngũ biên soạn &amp; Tiêu chuẩn nguồn học liệu
        </h1>
        <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
          Mỗi bài học trên <strong>Tiếng anh cho bé</strong> đều tuân thủ quy
          trình biên soạn chuẩn sư phạm cho trẻ em Việt Nam: chính xác về phát
          âm, trong sáng về ngôn ngữ, phù hợp tâm lý từng nhóm tuổi và tách bạch
          hoàn toàn nội dung giáo dục khỏi quảng cáo.
        </p>
      </section>

      {/* Editorial Roles */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            emoji: "👩‍🏫",
            role: "Nhóm Chuyên môn Sư phạm Mầm non & Tiểu học",
            desc: "Phân loại từ vựng theo 3 khung tuổi (3–5, 6–7, 8–10), thiết kế câu ví dụ ngắn gọn, gần gũi văn hóa gia đình và nhà trường Việt Nam.",
          },
          {
            emoji: "🎙️",
            role: "Nhóm Kiểm định Âm thanh & Hình ảnh",
            desc: "Kiểm duyệt chuẩn phiên âm IPA Anh – Mỹ, tách bạch 100% lời thoại tiếng Việt phổ thông thuần (không lẫn từ ngoại ngữ) và đảm bảo mỗi thẻ 1 hình minh họa riêng biệt.",
          },
          {
            emoji: "🛡️",
            role: "Nhóm Kỹ thuật AI & An toàn Trẻ em",
            desc: "Xây dựng bộ lọc an toàn chủ đề AI, mã PIN phụ huynh, giới hạn thời lượng học và lưu trữ dữ liệu tối thiểu bảo vệ quyền riêng tư của trẻ nhỏ.",
          },
        ].map((item) => (
          <div
            key={item.role}
            className="rounded-3xl border-2 border-amber-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3 shadow-xs"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 dark:bg-slate-800 text-3xl">
              {item.emoji}
            </div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {item.role}
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
              {item.desc}
            </p>
          </div>
        ))}
      </section>

      {/* Curriculum Sources */}
      <section className="rounded-[2rem] border-2 border-amber-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <BookOpenCheck className="h-5 w-5 text-emerald-600" />
          Nguồn tham chiếu học thuật &amp; Quy chuẩn biên soạn
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              title: "Khung năng lực Cambridge Young Learners (Pre-A1 Starters → A1 Movers)",
              desc: "Hệ thống 20 nhóm chủ đề/độ tuổi bám sát danh mục từ vựng cốt lõi và cấu trúc giao tiếp chuẩn quốc tế cho trẻ tiểu học.",
            },
            {
              title: "Chương trình Giáo dục Phổ thông môn Tiếng Anh (Bộ GD&ĐT)",
              desc: "Đồng bộ các chủ điểm quen thuộc với học sinh Việt Nam: Gia đình, Trường học, Ngày Tết, Văn hóa và Thói quen tốt.",
            },
            {
              title: "Chuẩn phát âm IPA (Từ điển Oxford / Cambridge)",
              desc: "Mọi từ vựng đều đi kèm ký hiệu IPA chuẩn và giọng đọc 24 kHz 64 kbps phát nguyên bản 1.0x để trẻ nghe chuẩn âm ngay từ đầu.",
            },
            {
              title: "Cam kết minh bạch — 0 quảng cáo, kiểm duyệt AI chặt chẽ",
              desc: "Nội dung học thuật độc lập 100%, không chèn quảng cáo gây xao nhãng trẻ nhỏ; mọi chủ đề do AI tạo đều qua lớp lọc từ khóa an toàn và giới hạn lượt dùng theo cài đặt phụ huynh.",
            },
          ].map((src) => (
            <div
              key={src.title}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-1.5"
            >
              <p className="text-sm font-black text-slate-900 dark:text-white flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{src.title}</span>
              </p>
              <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 pl-6">
                {src.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/quyen-rieng-tu"
          className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 px-6 py-3 text-sm font-black text-white hover:bg-emerald-600"
        >
          <ShieldCheck className="h-4 w-4" />
          Đọc Chính sách Quyền riêng tư Trẻ em
        </Link>
        <Link
          href="/hoi-dap"
          className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-black text-slate-700 dark:text-slate-200"
        >
          <Award className="h-4 w-4 text-amber-500" />
          Câu hỏi thường gặp (FAQ)
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
