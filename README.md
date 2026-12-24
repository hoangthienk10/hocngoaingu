# LingoFlip — Website Học Từ Vựng Tiếng Anh (Next.js App Router + Tailwind CSS)

Website học từ vựng tiếng Anh hiện đại, hỗ trợ tối ưu trên cả điện thoại và máy tính với đầy đủ tính năng:

- **Trang chủ chủ đề từ vựng**: Giao tiếp hàng ngày, Tiếng Anh Công sở, Tiếng Anh Du lịch.
- **Tài khoản học viên & Trang cá nhân riêng (`/auth`, `/profile`)**:
  - Đăng ký / đăng nhập tài khoản học viên (băm mật khẩu SHA-256 + salt bằng Web Crypto API).
  - Tách biệt hoàn toàn tiến độ học tập, chuỗi ngày học (streak), mục tiêu hàng ngày và lịch sử Quiz theo từng tài khoản.
  - Chỉnh sửa hồ sơ cá nhân (tên hiển thị, trình độ, mục tiêu từ/ngày, bio, màu đại diện).
- **Lộ trình học tập cá nhân (`/roadmap`)**:
  - Chọn mẫu gợi ý 1 chạm hoặc tự thiết kế lộ trình: đặt mục tiêu, thời lượng, sắp xếp thứ tự chủ đề ưu tiên, chọn ngưỡng điểm Quiz và thêm nhiệm vụ thực hành tự tạo.
  - Tự động đồng bộ tiến độ Flashcard và Mini Quiz vào từng chặng của lộ trình.
  - Hiển thị ngay lộ trình đang học và bước tiếp theo trên Trang chủ & Trang cá nhân.
- **Flashcard 3D lật thẻ**:
  - Mặt trước: Từ vựng, loại từ, phiên âm IPA và nút phát âm chuẩn bằng **Web Speech API** (tốc độ thường và tốc độ chậm `0.7x`).
  - Mặt sau: Nghĩa tiếng Việt, câu ví dụ tiếng Anh (kèm nút nghe phát âm) và bản dịch tiếng Việt.
- **Mini Quiz trắc nghiệm 4 đáp án**: Kiểm tra trí nhớ cuối mỗi bài học (Anh → Việt / Việt → Anh), phản hồi tức thì, tính điểm và lưu kỷ lục.
- **Dữ liệu JSON tách riêng**: Dễ dàng chỉnh sửa hoặc thêm chủ đề/từ mới tại `src/data/vocabulary.json`.

## Chạy ứng dụng trên máy

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

## Thêm hoặc sửa từ vựng

Mở file `src/data/vocabulary.json` và thêm từ mới vào mảng `words` của bất kỳ chủ đề nào, hoặc thêm một đối tượng chủ đề mới vào mảng `topics`:

```json
{
  "id": "gt-11",
  "word": "Eloquent",
  "phonetic": "/ˈel.ə.kwənt/",
  "partOfSpeech": "adjective",
  "meaning": "Lưu loát, có tài hùng biện",
  "exampleEn": "She gave an eloquent speech at the wedding.",
  "exampleVi": "Cô ấy đã có một bài phát biểu đầy cuốn hút tại đám cưới."
}
```

Màu chủ đề (`color`) hỗ trợ: `indigo`, `violet`, `emerald`, `amber`, `rose`, `sky`.
Icon chủ đề (`icon`) hỗ trợ: `message`, `briefcase`, `plane`, `book`, `globe`, `sparkles`.
