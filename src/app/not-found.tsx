import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-5">
      <div className="text-6xl">🐣</div>
      <h1 className="text-2xl font-black text-slate-900">
        Ôi! Không tìm thấy trang này rồi
      </h1>
      <p className="text-sm font-semibold text-slate-600">
        Bé hãy quay về trang chủ Tiếng anh cho bé để chọn bài học thật vui nhé!
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 border-b-4 border-sky-700 px-6 py-3 text-sm font-black text-white hover:bg-sky-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Về trang chủ
      </Link>
    </div>
  );
}
