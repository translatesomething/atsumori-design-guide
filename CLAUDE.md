# Dự án: Tô theo ô — bản vẽ My Design cho Animal Crossing: New Horizons

## Mục tiêu
Web app: người dùng upload một ảnh bất kỳ, app tạo bản vẽ 32×32 với tối đa 15 màu
mà game thật sự chỉnh được, để người dùng **nhìn và tô tay lại trong game** (chế độ "follow along").
KHÔNG xuất QR code — đây là điểm khác biệt so với các tool có sẵn (acpatterns.com, GameWith QR maker...),
vì các tool đó đòi NSO/NookLink hoặc Switch đã hack.

## Hiện trạng
Prototype một file: `acnh-to-theo-o.html` (HTML + CSS + JS thuần, không build step).
Giao diện tiếng Việt. Font: Baloo 2 (tiêu đề), Be Vietnam Pro (nội dung). Có light/dark mode.

### Pipeline xử lý ảnh
1. Thu ảnh về 32×32: crop "cover" hoặc "contain", hạ dần 512 → 256 → ... → 32 với smoothing high.
2. Pixel có alpha < 0.5 → trong suốt (tùy chọn). Còn lại composite lên nền trắng.
3. K-means (k-means++ với seed cố định) trong không gian màu Lab, k = 2..15.
4. "Snap" mỗi centroid về màu ACNH gần nhất, lặp tinh chỉnh 3 vòng, loại màu trùng.
5. Gán lại pixel, tùy chọn dithering Floyd–Steinberg (cường độ 0.75).
6. Bỏ màu không dùng, sắp xếp theo số ô giảm dần → màu số 1 là màu nền nên đổ trước.

### Mô hình màu ACNH (QUAN TRỌNG)
- Hue: 30 nấc, Vividness: 15 nấc, Brightness: 15 nấc. UI hiển thị 1-based, đếm từ trái thanh trượt.
- Đổi sang RGB hiện là **ước lượng tuyến tính**: `hsv(h*12°, v/14, b/14)`.
- Chưa kiểm chứng với game. Việc cần làm: chụp màn hình các màu mẫu trong game,
  dựng bảng tra (lookup table) thay cho công thức này. Độ chính xác chọn màu phụ thuộc vào bước này.
- Giả định: thanh Hue bắt đầu từ màu đỏ — cũng cần kiểm chứng.

### Tính năng UI
- Lưới canvas có tọa độ hàng/cột, số màu trong ô, vạch đậm mỗi 4 ô, vạch giữa mỗi 16 ô.
- Chế độ: Xem / Đánh dấu đã tô (kéo để đánh dấu nhiều ô) / Sửa ô (tô lại bằng màu đã chọn, kể cả trong suốt).
- Bấm một màu → chỉ hiện ô của màu đó; khi đang lọc màu, đánh dấu chỉ áp dụng cho màu đó.
- Bảng màu: số nấc Hue/Vividness/Brightness, số ô, tiến độ; chỉnh màu tay; "Xong cả màu".
- Preview ảnh gốc 32×32 và kết quả.
- Lưu trạng thái trong localStorage (key `acnh-to-theo-o-v1`). Đổi tùy chọn khi đã có tiến độ → hiện nút xác nhận thay vì tạo lại ngay.

## Việc tiếp theo (theo thứ tự ưu tiên đề xuất)
1. Dựng bảng tra màu thật từ ảnh chụp game, thay hàm `acnhRGB`.
2. Design nhiều ô ghép (2×2, 3×3...) cho tranh lớn.
3. Mẫu Pro Design cho quần áo (nhiều ô: trước, sau, tay trái, tay phải...). Cần xác định chính xác vùng của từng ô.
4. Chế độ hướng dẫn từng bước ("đang tô màu 3, còn 42 ô").
5. Preview 3D bằng three.js:
   - Bắt đầu với gối (dễ nhất), sau đó thảm, cờ, ô...
   - Áo: cân nhắc preview 2D flat lay (trước/sau) trước, 3D sau.
   - Mũ: khó nhất, để cuối.
   - Mô hình phải tự dựng, mô phỏng gần đúng. KHÔNG dùng hay trích xuất model gốc của Nintendo.
   - Có thể thêm bộ lọc làm mượt để mô phỏng cách game làm nhòe pixel.
