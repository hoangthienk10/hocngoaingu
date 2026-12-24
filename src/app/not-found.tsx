import Link from "next/link";
import { ArrowLeft, BookX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-5">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <BookX className="h-8 w-8" />
      </div>
      <h1 className="text-2xl font-extrabold text-slate-900">
        Không tìm thấy chủ đề này
      </h1>
      <p className="text-sm text-slate-600">
        Chủ đề bạn đang tìm kiếm không tồn tại hoặc đã được thay đổi trong file
        dữ liệu từ vựng.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay về trang chủ
      </Link>
    </div>
  );
}
