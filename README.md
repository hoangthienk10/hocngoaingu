# Tiếng anh cho bé — Website Học Tiếng Anh Cùng AI Cho Mầm Non & Tiểu Học

Website học tiếng Anh vui nhộn, thân thiện và an toàn cho học sinh **Mầm non (3–5 tuổi)** và **Tiểu học (Lớp 1–5)** tại Việt Nam, xây dựng bằng **Next.js (App Router)**, **TypeScript** và **Tailwind CSS v4**.

## Tính năng nổi bật

- **Giao diện thân thiện trẻ nhỏ**: Font chữ tròn **Nunito**, màu sắc tươi sáng, nút bấm nổi 3D to rõ, chạm hình nghe giọng đọc chậm (`🐢 0.74x`) hoặc đọc thường (`🐇 0.95x`).
- **Tạo tài khoản & Xác thực OTP bằng Email hoặc Số điện thoại (`/auth/register`, `/auth/login`)**:
  - Hỗ trợ nhập Email hoặc Số điện thoại Việt Nam (`03/05/07/08/09...` hoặc `+84...`).
  - API `/api/auth/send-otp` và `/api/auth/verify-otp` sinh và kiểm tra mã OTP 6 chữ số có thời hạn 5 phút (sẵn sàng gắn nhà cung cấp SMS/Email thực tế như eSMS, Zalo ZNS, Twilio, Resend).
- **Hệ thống bài học bằng AI (`/ai-studio`, `/api/ai/generate-lesson`)**:
  - Bé hoặc phụ huynh nhập bất kỳ chủ đề nào bé yêu thích (*Khủng long, Vũ trụ, Xe cộ, Đại dương, Ngày Tết...*) và chọn độ tuổi (**Mầm non / Lớp 1–2 / Lớp 3–5**).
  - Tự động gọi **Google Gemini (`gemini-helium` qua `@google/genai`)** nếu cấu hình `GEMINI_API_KEY` trong `.env.local`, và tự động dùng bộ sinh bài học AI cục bộ thông minh khi chưa cài API key.
  - Mỗi bài học gồm 3 chặng: **Thẻ hình phát âm → Truyện kể song ngữ → Trò chơi săn Sao vàng ⭐**.
- **Góc của bé (`/ho-so`)**: Theo dõi tổng Sao vàng ⭐, chuỗi ngày chăm chỉ 🔥, đổi bạn thú bông đồng hành và quản lý bài học AI đã tạo.

## Chạy ứng dụng

```bash
npm install
npm run dev
```

*(Tùy chọn: tạo file `.env.local` với `GEMINI_API_KEY=...` để bật sinh bài học trực tiếp bằng mô hình `gemini-helium` của Google.)*
