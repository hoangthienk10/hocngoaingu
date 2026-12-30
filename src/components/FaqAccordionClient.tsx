"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, HelpCircle, Mail, ShieldCheck } from "lucide-react";
import {
  FACEBOOK_COMMUNITY_URL,
  FacebookIcon,
} from "@/components/FacebookCommunityButton";

const FAQ_GROUPS = [
  {
    category: "📚 Chương trình học & Độ tuổi",
    items: [
      {
        q: "Bé 3 – 5 tuổi chưa biết đọc chữ có tự học được không?",
        a: "Hoàn toàn được! Chương trình Mầm non tập trung đúng 1 hình minh họa lớn cho 1 từ vựng, giọng nữ phổ thông hướng dẫn và chỉ có 2 nút lớn Tiếng Anh / Tiếng Việt để bé chạm nghe ngay mà không cần đọc chữ.",
      },
      {
        q: "Vì sao bé chỉ thấy bài học đúng độ tuổi của mình?",
        a: "Hệ thống cá thể hóa nghiêm ngặt 1.000 bài riêng biệt cho từng nhóm tuổi (3–5, 6–7, 8–10) và sắp xếp từ Dễ → Trung bình → Nâng cao giúp bé không bị choáng ngợp bởi bài quá khó hoặc học lệch tuổi.",
      },
      {
        q: "Kiểm tra đầu vào và Ôn tập thông minh SRS hoạt động thế nào?",
        a: "Bài Kiểm tra đầu vào gồm 10 câu nghe – nhìn giúp ước lượng khung năng lực (Pre-A1, A1, A2) và gợi ý điểm bắt đầu. Trong quá trình học, hệ thống Ôn tập thông minh tự ghi lại những từ bé chọn sai hoặc chưa nhớ để nhắc ôn lại đúng thời điểm.",
      },
    ],
  },
  {
    category: "👨‍👩‍👧 Dành cho Phụ huynh & Học ngoại tuyến",
    items: [
      {
        q: "Phụ huynh theo dõi tiến độ học hàng tuần của bé ở đâu?",
        a: "Phụ huynh truy cập mục Cổng Phụ huynh (/phu-huynh) để xem Báo cáo tuần chi tiết: biểu đồ số phút học 7 ngày, số bài hoàn thành, điểm XP, từ bé hay quên, điểm phát âm AI và xuất báo cáo in/lưu trữ.",
      },
      {
        q: "Có thể giới hạn thời gian bé dùng điện thoại/máy tính không?",
        a: "Có! Trong Cổng Phụ huynh, ba mẹ có thể đặt giới hạn 15, 20, 30, 45 hoặc 60 phút mỗi ngày. Khi hết thời lượng, màn hình sẽ hiển thị lời nhắc nghỉ ngơi bảo vệ mắt cho bé.",
      },
      {
        q: "Làm sao cho bé học khi đi du lịch hoặc không có Internet?",
        a: "Ở mỗi bài học đều có nút 'Lưu học ngoại tuyến'. Khi bấm lưu, toàn bộ nội dung bài và file âm thanh MP3 chuẩn sẽ được lưu sẵn vào bộ nhớ trình duyệt trên điện thoại/máy tính để bé mở học ngay cả khi tắt mạng.",
      },
    ],
  },
  {
    category: "🔒 Bảo mật, Quyền riêng tư & Khôi phục tài khoản",
    items: [
      {
        q: "Làm sao ngăn trẻ tự ý sửa tên, đổi độ tuổi hay xóa tiến độ?",
        a: "Phụ huynh hãy bật Mã PIN Phụ huynh (4–6 chữ số) trong Cổng Phụ huynh. Khi bật khóa, mọi thao tác chỉnh sửa hồ sơ quan trọng, đổi mật khẩu hoặc đổi giới hạn học đều yêu cầu xác thực Mã PIN.",
      },
      {
        q: "Nội dung bài học tạo bằng AI có an toàn cho trẻ 3–10 tuổi không?",
        a: "Có. Mọi yêu cầu tạo bài AI đều đi qua bộ lọc chặn chủ đề không phù hợp (bạo lực, 18+, thông tin cá nhân...) và bị giới hạn số lượt tạo mỗi ngày do chính phụ huynh cài đặt.",
      },
      {
        q: "Nếu quên mật khẩu hoặc muốn sao lưu dữ liệu học của bé thì làm thế nào?",
        a: "Phụ huynh có thể dùng tính năng 'Khôi phục tài khoản' trên trang Đăng nhập để nhận email đặt lại mật khẩu, hoặc vào Cổng Phụ huynh → Bảo mật & Sao lưu để tải file sao lưu JSON toàn bộ tiến độ của bé bất cứ lúc nào.",
      },
    ],
  },
];

export function FaqAccordionClient() {
  const [openKey, setOpenKey] = useState<string>("0-0");

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-9 sm:py-12 space-y-8">
      <section className="rounded-[2rem] border-2 border-amber-200 dark:border-slate-800 bg-gradient-to-br from-amber-50 via-white to-sky-50 dark:from-slate-900 dark:to-slate-900 p-7 sm:p-10 space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-950 px-3.5 py-1 text-xs font-black text-amber-800 dark:text-amber-300">
          <HelpCircle className="h-4 w-4" />
          Giải đáp cho Phụ huynh
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
          Câu hỏi thường gặp (FAQ)
        </h1>
        <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300">
          Mọi thông tin về lộ trình 3.000 bài học, báo cáo phụ huynh, học ngoại
          tuyến và an toàn quyền riêng tư cho trẻ em 3–10 tuổi.
        </p>
      </section>

      <div className="space-y-6">
        {FAQ_GROUPS.map((group, gIdx) => (
          <section key={group.category} className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 dark:text-white px-1">
              {group.category}
            </h2>
            <div className="space-y-2.5">
              {group.items.map((item, iIdx) => {
                const key = `${gIdx}-${iIdx}`;
                const isOpen = openKey === key;
                return (
                  <div
                    key={item.q}
                    className="rounded-3xl border-2 border-amber-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenKey(isOpen ? "" : key)}
                      className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left cursor-pointer"
                    >
                      <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                          isOpen ? "rotate-180 text-sky-600" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed border-t border-amber-100 dark:border-slate-800 pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Parent Support Card */}
      <section className="rounded-[2rem] border-2 border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/30 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            Phụ huynh cần hỗ trợ trực tiếp?
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
            Nhắn ngay trong Cộng đồng Phụ huynh Facebook hoặc gửi email cho đội
            ngũ hỗ trợ kỹ thuật &amp; học thuật.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <a
            href={FACEBOOK_COMMUNITY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#1877F2] border-b-4 border-[#0e56b5] px-5 py-3 text-xs sm:text-sm font-black text-white hover:bg-[#1464cf]"
          >
            <FacebookIcon className="h-4 w-4" />
            Hỗ trợ qua Facebook
          </a>
          <a
            href="mailto:hotro@storemall.top?subject=Ho%20tro%20phu%20huynh%20-%20Tieng%20anh%20cho%20be"
            className="inline-flex items-center gap-2 rounded-2xl border-2 border-sky-300 bg-white dark:bg-slate-900 px-5 py-3 text-xs sm:text-sm font-black text-sky-800 dark:text-sky-300"
          >
            <Mail className="h-4 w-4" />
            Email hỗ trợ
          </a>
        </div>
      </section>

      <div className="text-center">
        <Link
          href="/quyen-rieng-tu"
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          <ShieldCheck className="h-4 w-4" />
          Xem đầy đủ Chính sách quyền riêng tư &amp; Bảo vệ trẻ em →
        </Link>
      </div>
    </div>
  );
}
