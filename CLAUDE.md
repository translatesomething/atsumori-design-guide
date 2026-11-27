# Dự án: Atsumori Design Guide — bản vẽ My Design cho Animal Crossing: New Horizons

Tên cũ: "Tô theo ô".

## Mục tiêu
Web app: người dùng upload một ảnh bất kỳ, app tạo bản vẽ 32×32 với tối đa 15 màu
mà game thật sự chỉnh được, để người dùng **nhìn và tô tay lại trong game** (chế độ "follow along").
Người dùng nhìn số trên từng ô của trang rồi chọn đúng ô màu mang số đó trong game.
KHÔNG xuất QR code — đây là điểm khác biệt so với các tool có sẵn (acpatterns.com, GameWith QR maker...),
vì các tool đó đòi NSO/NookLink hoặc Switch đã hack.
Người dùng trước mắt: chủ dự án và người quen; sau đó đưa cho nhiều người thử. Sẽ đưa lên GitHub Pages.

Thiết kế: các file trong `docs/superpowers/specs/` (bắt đầu từ `2026-11-28-man-hinh-to-giong-game-design.md`).
Tài liệu cũ dùng tên tiếng Việt cũ của code; bảng đổi tên ở `2026-11-28-ten-tieng-anh-design.md`.

**Quy ước đặt tên:** tên file, hàm, biến, class CSS, chú thích code, tên test và README bằng **tiếng Anh**. Giấy phép: MIT (`LICENSE`).
Chữ trên giao diện, CLAUDE.md và tài liệu bằng tiếng Việt.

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
| `color.js` (`Color`) | bảng màu thật, Lab, chọn màu (`pickColors`), xếp màu vào 15 ô (`assignSlots`) |
| `converter.js` (`Converter`) | lấy mẫu ảnh, k-means, dithering, `makePattern`, thử 14 bộ (`pickPreset`, dùng chung phần k-means không phụ thuộc bộ qua `prepare`; ~40 ms) |
| `store.js` (`Store`) | đọc/ghi localStorage (JSON lưu = trạng thái trong bộ nhớ) |
| `palette-data.js` | **sinh tự động** từ `data/acnh-slider-colors.csv` và `data/presets.json`, đừng sửa tay |
| `tools/build-palette.js` | sinh lại `palette-data.js` và tự kiểm tra |
| `tools/check-page.js` | mở `index.html?demo` bằng Chrome headless (qua `tools/test-frame.html`), kiểm tra lỗi console, 16 ô màu, 60 nấc, nền sáng, không cuộn ngang |

Các file logic dùng được cả trên trình duyệt (biến toàn cục) và Node (`module.exports`).

### Lệnh
- `node --test tests/`: test logic
- `node tools/check-page.js` và `node tools/check-page.js --width 360`: kiểm tra trang (kể cả độ tương phản chữ ≥ 4.5:1, đoạn giới thiệu, hàng ô màu một dòng khi rộng ≥ 900 px)
- `node tools/check-page.js --interact`: chạy các kịch bản bấm thử (định nghĩa trong `tools/test-frame.html`)
- `node tools/check-page.js --reload`: lưu bản vẽ mẫu, tải lại trang, kiểm tra trang khôi phục đúng (số ô cần chỉnh của từng bộ, bộ màu đang dùng)
- `node tools/build-palette.js`: sinh lại bảng màu

### Pipeline xử lý ảnh
1. Thu ảnh về 32×32: crop "cover" hoặc "contain", hạ dần 512 → 256 → ... → 32 với smoothing high.
2. Pixel có alpha < 0.5 → trong suốt (tùy chọn). Còn lại composite lên nền trắng.
3. K-means (k-means++ với seed cố định) trong không gian màu Lab, k = 2..15.
4. Chọn màu ACNH cho mỗi centroid (`Color.pickColors`), lặp tinh chỉnh 3 vòng, loại màu trùng.
   Nếu bật "Ưu tiên màu có sẵn của bộ" (`preferPreset`): centroid cách màu của bộ ≤ 8 (khoảng cách Lab, `SNAP_THRESHOLD`) thì dùng luôn màu đó (mỗi màu tối đa một lần).
5. Gán lại pixel, tùy chọn dithering Floyd–Steinberg (cường độ 0.75).
6. Bỏ màu không dùng, xếp vào 15 ô (`Color.assignSlots`). Số trên lưới = số ô.

### Mô hình màu ACNH (QUAN TRỌNG)
- Hue: 30 nấc, Vividness: 15 nấc, Brightness: 15 nấc. Code đánh số từ 0; UI hiển thị từ 1, đếm từ trái thanh trượt.
- Màu lấy từ **bảng đo thật** 6.750 vị trí, nguồn u/LukasIpsum (Reddit), xem `data/README.md`.
  Đã đối chiếu 30 màu với ảnh chụp game: khớp ±2.
- Hue 1 là đỏ. Kênh màu tối đa 230 (không có trắng `#FFFFFF`; xám sáng nhất `#E6E6E6`).
  Nhiều vị trí trùng màu (5.837 màu khác nhau); khi hiện, chọn vị trí gần vị trí mặc định của ô nhất.
- **14 bộ màu có sẵn** (`data/presets.json` → `ACNH_PRESETS`, `Color.PRESETS`), đo từ ảnh chụp game. Bộ 1 = hàng ngay dưới bảng màu đang dùng
  = bảng màu mặc định khi mở design trống mới (`ACNH_DEFAULT_PALETTE`, `Color.DEFAULT`). Chọn một hàng trong game thì thay cả 15 ô.
  Design trống mới được phủ sẵn bằng màu ô 13.
  Ô 15 là đen tuyệt đối `#000000`, **không có trên thanh trượt**: chỉ dùng được khi để nguyên ô đó.
  Vị trí thanh trượt của ô 1–7, 11, 12 lấy từ ảnh chụp, cần chủ dự án xác nhận trong game.

### Xếp ô
- Màu mặc định (hoặc trùng màu mặc định) → đúng ô của nó, không cần chỉnh.
- Màu còn lại → ô trống sao cho tổng số nấc phải kéo nhỏ nhất (Hungarian); ô 15 chỉ dùng khi hết ô khác.
- Mỗi ô: `{custom, pos, doneInGame?}`. Trạng thái (`Color.slotStatus`): `needs-edit` "Cần chỉnh" / `ready` "Dùng ngay" / `unused` "Không dùng, để nguyên".
- "Bộ màu xuất phát" (tham số `base`): `Converter.pickPreset` thử cả 14 bộ, chọn bộ ít ô cần chỉnh nhất, rồi màu giống ảnh nhất (`error`), rồi ít nấc nhất, rồi số bộ nhỏ.
  Tùy chọn `settings.preset` = `'auto'` hoặc 0..13; bộ đã dùng là `presetUsed` (dữ liệu cũ = 0). `app.js` dùng `base()` cho mọi chỗ cần bộ xuất phát.

### Tính năng UI
- Hàng 15 ô màu + ô trong suốt ở trên lưới, hiện **màu ô đang có trong game** (`Color.displayColor`):
  ô cần chỉnh mà chưa chỉnh trong game hiện màu mặc định + chấm màu đích; bấm "Đã chỉnh trong game" trong ngăn thì hiện màu đích (✓).
  Cờ `doneInGame` trên ô (chỉ lưu khi true; đổi nấc/về màu ban đầu thì mất). Lưới và ảnh "Kết quả" luôn là màu bản vẽ.
- Dòng tóm tắt: "Còn x/n ô cần chỉnh trong game" / "Đã chỉnh đủ màu" / "Không cần chỉnh màu nào" · "Màu nhiều ô nhất: số s".
- Bấm ô màu → lọc lưới theo ô đó, mở ngăn thanh trượt (3 thanh chia nấc, kim chỉ, số). Bấm một nấc để tự chỉnh màu.
- Lưới canvas có tọa độ hàng/cột, số ô màu trong ô, vạch đậm mỗi 4 ô, vạch giữa mỗi 16 ô.
- Chế độ: Xem / Đánh dấu đã tô (kéo để đánh dấu nhiều ô) / Sửa ô (tô lại bằng ô màu đã chọn, kể cả trong suốt).
- Preview ảnh gốc 32×32 và kết quả. Dòng ghi nguồn bảng màu ở cuối trang.
- localStorage key `atsumori-design-guide-v1` (chưa có người dùng thật nên đã bỏ phần tương thích với các key/định dạng cũ).
  Đổi tùy chọn khi đã có tiến độ → hiện nút xác nhận thay vì tạo lại ngay.
  Thay đổi chưa bấm "Áp dụng" không được lưu (lưu `S.applied`). Sau khi tải lại: ngăn mở ở ô nhiều ô nhất, "Khung ảnh" bị khóa (chỉ còn ảnh 32×32).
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
