# LingoFlip — English Self-Study Web App (MVP)

Ứng dụng web tự học tiếng Anh theo ngữ cảnh thực tế, xây dựng bằng **Next.js (App Router)**, **TypeScript** và **Tailwind CSS v4** — tối ưu mobile-first, hỗ trợ **Dark Mode**, **Guest Mode** và tách biệt hoàn toàn lớp dữ liệu bài học để sẵn sàng kết nối CMS / SRS backend về sau.

## Sitemap & Tính năng chính

- `/` — Trang chủ (Hero 1 câu định vị + CTA "Làm test 3 phút" & "Học thử miễn phí", 3 bước Chẩn đoán → Luyện ngữ cảnh → Nhớ lâu, preview chủ đề + audio nghe thử, khối minh bạch tách biệt khu vực ưu đãi).
- `/placement-test` — Bài test 15 câu (Từ vựng, Ngữ pháp, Đọc, Nghe ngắn), ước lượng trình độ CEFR (A1–C1), điểm mạnh/yếu và CTA vào lộ trình gợi ý.
- `/roadmap` & `/roadmap/[track-slug]` — Lộ trình học theo mục tiêu (Giao tiếp công sở B1, Nền tảng giao tiếp A2) cùng chi tiết từng chặng và danh sách bài theo thứ tự.
- `/lessons` & `/lessons/[lesson-slug]` — Thư viện bài học lọc theo Level / Kỹ năng / Chủ đề; trang học gồm Audio player (0.8x/1.0x + Web Speech API fallback), transcript đồng bộ theo câu với Click-to-Lookup (IPA + nghĩa + lưu sổ tay), Từ vựng/Cấu trúc trọng tâm và Active Recall (Trắc nghiệm, Điền từ, Sắp xếp câu).
- `/review` — 2 tab **Flashcard** (Quên / Mơ hồ / Nhớ) và **Câu sai gần đây** (làm lại trực tiếp), có empty state dẫn về `/lessons`.
- `/dashboard` — Streak ngày học, biểu đồ số phút luyện 7 ngày, tỷ lệ đúng theo từng kỹ năng và card **"Đang học dở"** mở đúng bài.
- `/pricing` & `/about` — Bảng gói Freemium minh bạch và quy chuẩn phương pháp biên soạn / tách bạch đối tác.
- `/auth/login`, `/auth/register`, `/profile` — Khung xác thực tách riêng sẵn sàng kết nối Auth backend, hỗ trợ chuyển dữ liệu Guest Mode sang tài khoản mới.

## Cách thêm bài học mới vào lớp dữ liệu JSON

1. Mở `src/data/lessons.json` và thêm một đối tượng `Lesson` mới vào mảng `lessons` (gồm `slug`, `title`, `trackSlug`, `level`, `skills`, `transcript`, `glossary`, `keyItems`, `exercises`).
2. Nếu có file MP3 thu âm thật, đặt vào `public/audio/<slug>.mp3` và gán `"audio": { "src": "/audio/<slug>.mp3", ... }`. Nếu để `"src": null`, trình phát tự động dùng Web Speech API theo từng câu.
3. Gắn `slug` của bài mới vào mảng `lessonSlugs` của chặng tương ứng trong `src/data/tracks.json`.

## Chạy ứng dụng

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.
