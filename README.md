# LingoFlip — Website Học Từ Vựng Tiếng Anh (Next.js App Router + Tailwind CSS)

Website học từ vựng tiếng Anh hiện đại, hỗ trợ tối ưu trên cả điện thoại và máy tính với đầy đủ tính năng:

- **Trang chủ chủ đề từ vựng**: Giao tiếp hàng ngày, Tiếng Anh Công sở, Tiếng Anh Du lịch.
- **Flashcard 3D lật thẻ**:
  - Mặt trước: Từ vựng, loại từ, phiên âm IPA và nút phát âm chuẩn bằng **Web Speech API** (hỗ trợ tốc độ thường và tốc độ chậm 0.7x).
  - Mặt sau: Nghĩa tiếng Việt, câu ví dụ tiếng Anh (kèm nút nghe phát âm câu ví dụ) và bản dịch tiếng Việt.
  - Hỗ trợ lọc từ chưa thuộc, trộn thẻ, đánh dấu đã thuộc và phím tắt bàn phím (`Space`, `←`, `→`, `S`, `M`).
- **Mini Quiz trắc nghiệm 4 đáp án**: Kiểm tra trí nhớ cuối mỗi chủ đề (hỗ trợ cả chế độ Anh → Việt và Việt → Anh), phản hồi tức thì, tính điểm và tổng hợp từ cần ôn lại.
- **Lưu tiến độ vào LocalStorage**: Tự động lưu số từ đã thuộc và điểm Quiz cao nhất cho từng chủ đề.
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
