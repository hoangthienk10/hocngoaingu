import { ArrowUpRight, Users } from "lucide-react";

export const FACEBOOK_COMMUNITY_URL =
  "https://www.facebook.com/share/g/1HSD5A2SRP/";

export function FacebookIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.84c0-2.52 1.5-3.91 3.79-3.91 1.1 0 2.25.2 2.25.2v2.48h-1.27c-1.25 0-1.64.78-1.64 1.58v1.87h2.79l-.45 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94z" />
    </svg>
  );
}

export function FacebookCommunitySection() {
  return (
    <section
      aria-label="Cộng đồng Facebook Tiếng anh cho bé"
      className="relative overflow-hidden rounded-[2rem] border-2 border-[#1877F2]/30 dark:border-blue-800/70 bg-gradient-to-br from-[#eef5ff] via-white to-sky-50 dark:from-blue-950/50 dark:via-slate-900 dark:to-slate-900 p-6 sm:p-8 shadow-xs"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl bg-[#1877F2] text-white shadow-md border-b-4 border-[#0e57ba]">
            <FacebookIcon className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1877F2]/10 dark:bg-blue-900/50 border border-[#1877F2]/25 px-3 py-0.5 text-xs font-black text-[#1877F2] dark:text-blue-300">
              <Users className="h-3.5 w-3.5" />
              Cộng đồng Phụ huynh &amp; Bé học Tiếng Anh
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-snug">
              Tham gia nhóm Facebook Tiếng anh cho bé!
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Cùng hàng ngàn phụ huynh chia sẻ kinh nghiệm đồng hành với bé mỗi
              ngày, nhận bài học &amp; tài liệu miễn phí, khoe thành tích sao
              vàng của con và được hỗ trợ trực tiếp từ đội ngũ biên soạn.
            </p>
          </div>
        </div>

        <a
          href={FACEBOOK_COMMUNITY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#1877F2] border-b-4 border-[#0e57ba] px-6 py-3.5 text-sm sm:text-base font-black text-white shadow-sm hover:bg-[#1464cf] active:translate-y-0.5 transition-all"
        >
          <FacebookIcon className="h-5 w-5" />
          <span>Tham gia Cộng đồng ngay</span>
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>
    </section>
  );
}
