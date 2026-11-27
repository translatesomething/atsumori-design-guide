# Dự án: Tô theo ô — bản vẽ My Design cho Animal Crossing: New Horizons

## Mục tiêu
Web app: người dùng upload một ảnh bất kỳ, app tạo bản vẽ 32×32 với tối đa 15 màu
mà game thật sự chỉnh được, để người dùng **nhìn và tô tay lại trong game** (chế độ "follow along").
Người dùng nhìn số trên từng ô của trang rồi chọn đúng ô màu mang số đó trong game.
KHÔNG xuất QR code — đây là điểm khác biệt so với các tool có sẵn (acpatterns.com, GameWith QR maker...),
vì các tool đó đòi NSO/NookLink hoặc Switch đã hack.
Người dùng trước mắt: chủ dự án và người quen; sau đó đưa cho nhiều người thử. Sẽ đưa lên GitHub Pages.

Thiết kế hiện tại: `docs/superpowers/specs/2026-11-28-man-hinh-to-giong-game-design.md`.

## Hiện trạng
HTML + CSS + JS thuần, **không build step, không npm**. Mở `index.html` bằng cách bấm đúp (`file://`) là chạy.
Chỉ dùng `<script src>` thường (không `type="module"`, không `fetch`, vì cả hai bị chặn ở `file://`).
Giao diện tiếng Việt. Font: Baloo 2 (tiêu đề, số), Be Vietnam Pro (nội dung). Chỉ chế độ sáng: nền kem, khay/panel hồng, khung vẽ nâu, nút teal/nâu (cảm giác giống acpatterns.com, nhưng không dùng hình vẽ của game).
Bố cục màn hình tô giống game (hàng ô màu trên lưới, thanh trượt chia nấc) nhưng **không** dùng hình ảnh/icon/kiểu dáng của Nintendo.

### Cấu trúc file
| File | Việc |
|---|---|
| `index.html`, `style.css` | trang |
| `app.js` | giao diện, trạng thái, vẽ lưới |
| `mau.js` (`Mau`) | bảng màu thật, Lab, chọn màu (`chonMau`), xếp màu vào 15 ô (`xepO`) |
| `xu-ly-anh.js` (`XuLyAnh`) | lấy mẫu ảnh, k-means, dithering, `taoBanVe` |
| `luu-tru.js` (`LuuTru`) | đọc/ghi localStorage, chuyển dữ liệu từ v1 |
| `bang-mau.js` | **sinh tự động** từ `data/acnh-mau-thanh-truot.csv`, đừng sửa tay |
| `tools/tao-bang-mau.js` | sinh lại `bang-mau.js` và tự kiểm tra |
| `tools/kiem-tra-trang.js` | mở `index.html?demo` bằng Chrome headless, kiểm tra lỗi console, 16 ô màu, 60 nấc, không cuộn ngang |
| `acnh-to-theo-o.html` | chỉ còn chuyển hướng sang `index.html` |

Các file logic dùng được cả trên trình duyệt (biến toàn cục) và Node (`module.exports`).

### Lệnh
- `node --test tests/`: test logic
- `node tools/kiem-tra-trang.js` và `node tools/kiem-tra-trang.js --rong 360`: kiểm tra trang
- `node tools/kiem-tra-trang.js --tuong-tac`: chạy các kịch bản bấm thử (định nghĩa trong `tools/khung-kiem-tra.html`)
- `node tools/tao-bang-mau.js`: sinh lại bảng màu

### Pipeline xử lý ảnh
1. Thu ảnh về 32×32: crop "cover" hoặc "contain", hạ dần 512 → 256 → ... → 32 với smoothing high.
2. Pixel có alpha < 0.5 → trong suốt (tùy chọn). Còn lại composite lên nền trắng.
3. K-means (k-means++ với seed cố định) trong không gian màu Lab, k = 2..15.
4. Chọn màu ACNH cho mỗi centroid (`Mau.chonMau`), lặp tinh chỉnh 3 vòng, loại màu trùng.
   Nếu bật "Ưu tiên màu mặc định": centroid cách màu mặc định ≤ 8 (khoảng cách Lab) thì dùng luôn màu mặc định đó (mỗi màu mặc định tối đa một lần).
5. Gán lại pixel, tùy chọn dithering Floyd–Steinberg (cường độ 0.75).
6. Bỏ màu không dùng, xếp vào 15 ô (`Mau.xepO`). Số trên lưới = số ô.

### Mô hình màu ACNH (QUAN TRỌNG)
- Hue: 30 nấc, Vividness: 15 nấc, Brightness: 15 nấc. Code đánh số từ 0; UI hiển thị từ 1, đếm từ trái thanh trượt.
- Màu lấy từ **bảng đo thật** 6.750 vị trí, nguồn u/LukasIpsum (Reddit), xem `data/README.md`.
  Đã đối chiếu 30 màu với ảnh chụp game: khớp ±2.
- Hue 1 là đỏ. Kênh màu tối đa 230 (không có trắng `#FFFFFF`; xám sáng nhất `#E6E6E6`).
  Nhiều vị trí trùng màu (5.837 màu khác nhau); khi hiện, chọn vị trí gần vị trí mặc định của ô nhất.
- **14 bộ màu có sẵn** (`data/bo-mau-co-san.json` → `ACNH_BO_MAU`, `Mau.BO_MAU`), đo từ ảnh chụp game. Bộ 1 = hàng ngay dưới bảng màu đang dùng
  = bảng màu mặc định khi mở design trống mới (`ACNH_MAC_DINH`). Chọn một hàng trong game thì thay cả 15 ô.
  Design trống mới được phủ sẵn bằng màu ô 13.
  Ô 15 là đen tuyệt đối `#000000`, **không có trên thanh trượt**: chỉ dùng được khi để nguyên ô đó.
  Vị trí thanh trượt của ô 1–7, 11, 12 lấy từ ảnh chụp, cần chủ dự án xác nhận trong game.

### Xếp ô
- Màu mặc định (hoặc trùng màu mặc định) → đúng ô của nó, không cần chỉnh.
- Màu còn lại → ô trống sao cho tổng số nấc phải kéo nhỏ nhất (Hungarian); ô 15 chỉ dùng khi hết ô khác.
- Mỗi ô: `{chinh, pos}`. Trạng thái: "Cần chỉnh" / "Dùng ngay" / "Không dùng, để nguyên".
- "Bộ màu xuất phát" (`xuatPhat`): `XuLyAnh.chonBo` thử cả 14 bộ, chọn bộ ít ô cần chỉnh nhất (rồi ít nấc nhất, rồi số bộ nhỏ).
  Tùy chọn `settings.bo` = `'auto'` hoặc 0..13; bộ đã dùng lưu ở `boDung` (dữ liệu cũ = 0). `app.js` dùng `XP()` cho mọi chỗ cần bộ xuất phát.

### Tính năng UI
- Hàng 15 ô màu + ô trong suốt ở trên lưới, hiện **màu ô đang có trong game** (`Mau.mauHienThiO`):
  ô cần chỉnh mà chưa chỉnh trong game hiện màu mặc định + chấm màu đích; bấm "Đã chỉnh trong game" trong ngăn thì hiện màu đích (✓).
  Cờ `daChinhGame` trên ô (chỉ lưu khi true; đổi nấc/về mặc định thì mất). Lưới và ảnh "Kết quả" luôn là màu bản vẽ.
- Dòng tóm tắt: "Còn x/n ô cần chỉnh trong game" / "Đã chỉnh đủ màu" / "Không cần chỉnh màu nào" · "Màu nhiều ô nhất: số s".
- Bấm ô màu → lọc lưới theo ô đó, mở ngăn thanh trượt (3 thanh chia nấc, kim chỉ, số). Bấm một nấc để tự chỉnh màu.
- Lưới canvas có tọa độ hàng/cột, số ô màu trong ô, vạch đậm mỗi 4 ô, vạch giữa mỗi 16 ô.
- Chế độ: Xem / Đánh dấu đã tô (kéo để đánh dấu nhiều ô) / Sửa ô (tô lại bằng ô màu đã chọn, kể cả trong suốt).
- Preview ảnh gốc 32×32 và kết quả. Dòng ghi nguồn bảng màu ở cuối trang.
- localStorage key `acnh-to-theo-o-v2`; tự chuyển từ `acnh-to-theo-o-v1` (giữ thứ tự màu cũ: màu i ở ô i), không xóa key v1.
  Đổi tùy chọn khi đã có tiến độ → hiện nút xác nhận thay vì tạo lại ngay.
- `index.html?demo`: chạy ảnh mẫu, không đụng localStorage (dùng cho kiểm tra headless).

## Việc tiếp theo (theo thứ tự ưu tiên đề xuất)
1. Mẹo nền: design trống mới phủ sẵn màu ô 13 → nếu đặt màu nền của ảnh vào ô 13 thì khỏi phải đổ nền.
2. Design nhiều ô ghép (2×2, 3×3...) cho tranh lớn.
3. Mẫu Pro Design cho quần áo (nhiều ô: trước, sau, tay trái, tay phải...). Cần xác định chính xác vùng của từng ô.
4. Chế độ hướng dẫn từng bước ("đang tô màu 3, còn 42 ô"); gợi ý "bấm ← 2 nấc" từ vị trí mặc định.
5. Preview 3D bằng three.js:
   - Bắt đầu với gối (dễ nhất), sau đó thảm, cờ, ô...
   - Áo: cân nhắc preview 2D flat lay (trước/sau) trước, 3D sau.
   - Mũ: khó nhất, để cuối.
   - Mô hình phải tự dựng, mô phỏng gần đúng. KHÔNG dùng hay trích xuất model gốc của Nintendo.
   - Có thể thêm bộ lọc làm mượt để mô phỏng cách game làm nhòe pixel.
