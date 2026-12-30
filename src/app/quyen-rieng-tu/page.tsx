import Link from "next/link";
import {
  Activity,
  Bot,
  Database,
  Download,
  Lock,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";

export const metadata = {
  title: "Chính sách Quyền riêng tư cho Trẻ em — Tiếng anh cho bé",
  description:
    "Cam kết bảo vệ quyền riêng tư và an toàn trực tuyến dành riêng cho học sinh 3–10 tuổi: đồng thuận phụ huynh, tối thiểu hóa dữ liệu, mã PIN bảo vệ và kiểm duyệt AI.",
};

const SAFETY_PILLARS = [
  {
    num: "01",
    icon: Users,
    title: "Xác thực & Phân quyền rõ ràng (Phụ huynh • Trẻ em • Quản trị viên)",
    desc: "Tài khoản học viên gắn liền với email xác thực của phụ huynh. Giao diện học của bé, Cổng quản lý của Phụ huynh (có khóa PIN) và Trung tâm Quản trị hệ thống được tách biệt hoàn toàn về quyền hạn.",
  },
  {
    num: "02",
    icon: Lock,
    title: "Không cho trẻ tự thay đổi thông tin tài khoản quan trọng",
    desc: "Khi phụ huynh bật Mã PIN bảo vệ trong Cổng Phụ huynh, trẻ nhỏ không thể tự ý đổi tên, chuyển nhóm tuổi, đổi mật khẩu hay chỉnh giới hạn thời gian sử dụng.",
  },
  {
    num: "03",
    icon: Database,
    title: "Giới hạn tối đa dữ liệu cá nhân được thu thập",
    desc: "Hệ thống chỉ lưu các dữ liệu học tập tối thiểu cần thiết: tên gọi của bé (có thể dùng biệt danh), nhóm tuổi, linh vật, email phụ huynh và tiến độ học tập. Không thu thập vị trí GPS, không lưu bản ghi âm giọng nói trẻ em lên máy chủ, không chia sẻ dữ liệu cho mạng quảng cáo.",
  },
  {
    num: "04",
    icon: ShieldCheck,
    title: "Chính sách quyền riêng tư thiết kế riêng cho trẻ 3–10 tuổi",
    desc: "Không hiển thị quảng cáo bên thứ ba, không có liên kết mua hàng tự phát trong bài học, không mở phòng chat công khai ẩn danh giữa người lạ với trẻ em.",
  },
  {
    num: "05",
    icon: UserCheck,
    title: "Cơ chế đồng ý rõ ràng của Phụ huynh khi xử lý dữ liệu",
    desc: "Mọi đăng ký tài khoản đều yêu cầu phụ huynh/người giám hộ xác nhận đồng ý rõ ràng và kích hoạt qua đường link xác thực gửi về email phụ huynh.",
  },
  {
    num: "06",
    icon: Bot,
    title: "Giới hạn sử dụng AI & Kiểm soát nội dung AI tạo ra",
    desc: "Hệ thống lọc chặn nghiêm ngặt các chủ đề nhạy cảm, bạo lực hoặc chứa thông tin cá nhân (SĐT, email) trước khi gửi tới AI. Phụ huynh chủ động đặt giới hạn số bài AI tối đa mỗi ngày (1–5 bài/ngày).",
  },
  {
    num: "07",
    icon: Activity,
    title: "Nhật ký hoạt động & Cảnh báo đăng nhập bất thường",
    desc: "Mỗi lần đăng nhập và thay đổi cài đặt bảo mật đều được ghi vào Nhật ký hoạt động (kèm tên thiết bị, IP ẩn một phần) và tự động gắn cảnh báo khi phát hiện thiết bị mới lạ.",
  },
  {
    num: "08",
    icon: Download,
    title: "Sao lưu dữ liệu & Cơ chế phục hồi tài khoản",
    desc: "Phụ huynh có thể tải xuống bản sao lưu JSON toàn bộ tiến độ học tập bất kỳ lúc nào, khôi phục lại khi đổi thiết bị hoặc dùng tính năng Khôi phục mật khẩu qua email phụ huynh.",
  },
];

export default function ChildPrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-9 sm:py-12 space-y-8">
      <section className="rounded-[2rem] border-2 border-emerald-300 dark:border-emerald-900 bg-gradient-to-br from-emerald-50 via-white to-sky-50 dark:from-slate-900 dark:to-emerald-950/40 p-7 sm:p-10 space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950 px-3.5 py-1 text-xs font-black text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          Bảo vệ trẻ em 3 – 10 tuổi • Tiêu chuẩn an toàn trực tuyến
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white leading-tight">
          Chính sách Bảo mật &amp; Quyền riêng tư dành cho Trẻ em
        </h1>
        <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
          Chúng tôi đặt sự an toàn và quyền riêng tư của trẻ nhỏ lên hàng đầu.
          Dưới đây là <strong>8 lớp bảo vệ bắt buộc</strong> đang được áp dụng
          trực tiếp trên toàn bộ nền tảng <strong>Tiếng anh cho bé</strong>.
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SAFETY_PILLARS.map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.num}
              className="rounded-3xl border-2 border-amber-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2.5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-xs font-black text-slate-300 dark:text-slate-600">
                  CAM KẾT {item.num}
                </span>
              </div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {item.title}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.desc}
              </p>
            </article>
          );
        })}
      </div>

      <div className="rounded-3xl border-2 border-sky-200 dark:border-slate-800 bg-sky-50/70 dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            Quản lý cài đặt bảo mật, mã PIN &amp; sao lưu dữ liệu của bé
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
            Phụ huynh có thể xem nhật ký đăng nhập, đặt giới hạn thời gian/AI và
            tải bản sao lưu ngay trong Cổng Phụ huynh.
          </p>
        </div>
        <Link
          href="/phu-huynh"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-5 py-3 text-sm font-black text-white hover:bg-sky-600"
        >
          <Lock className="h-4 w-4" />
          Mở Cổng Phụ huynh
        </Link>
      </div>
    </div>
  );
}
