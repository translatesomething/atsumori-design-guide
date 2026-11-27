# Giao diện sáng sủa, dễ thương theo kiểu acpatterns

Quy mô: thay đổi giao diện (CSS + sắp xếp HTML), không đổi logic.

## Vì sao
Chủ dự án thích cảm giác sáng sủa, dễ thương và tông màu của https://acpatterns.com/editor.
Họ muốn trang trông như vậy thay vì nền tối như hiện tại.

## Giữ / đổi
- **Tông màu:**
  - nền kem;
  - khay và panel màu hồng phấn;
  - khung vẽ màu nâu ấm;
  - nút chính teal, nút phụ nâu, dạng viên thuốc (pill);
  - chữ nâu đậm.
- **Chế độ:** luôn dùng chế độ sáng, bỏ tự chuyển sang tối theo hệ thống.
- **Bố cục máy tính** (giống acpatterns):
  ```
  [logo hồng]   [khay hồng: 15 ô màu + ô trong suốt]
  [ngăn thanh trượt mở ra ngay dưới khay khi chọn ô]
  ┌ cột trái ─────┐ ┌ khung nâu bo góc ──┐ ┌ panel hồng bên phải ───┐
  │ ảnh gốc       │ │                    │ │ Xem / Đánh dấu / Sửa ô │
  │ kết quả       │ │   lưới 32×32       │ │ hiện số, vạch 4 ô      │
  │ tùy chọn      │ │                    │ │ tiến độ, xóa tiến độ   │
  └───────────────┘ └────────────────────┘ │ cách tô trong game     │
                                           └────────────────────────┘
                     [Tải ảnh lên (nâu)] [Thử ảnh mẫu (teal)]  ← góc dưới phải
  ```
- **Màn hình hẹp:** khay màu → ngăn thanh trượt → khung vẽ → panel phải → cột trái. Không cuộn ngang.
- **Ô màu:** hình tròn có điểm bóng nhỏ; ô đang chọn nổi lên và có gạch chân teal.
- **Font:** giữ Baloo 2 (tròn, dễ thương) cho tiêu đề và số, Be Vietnam Pro cho nội dung.
- **Giữ nguyên:**
  - mọi `id` trong HTML (các script kiểm tra dựa vào đó);
  - mọi chức năng;
  - chữ tiếng Việt;
  - dòng tóm tắt;
  - dòng ghi nguồn.

## Không dùng (lấy thẳng từ hình vẽ của game)
- Ô màu hình giọt sơn.
- Khung chấm bi.
- Hình giá vẽ.
- Nền sọc hồng.
- Icon công cụ của game.

## Kiểm tra
- `node --test tests/` và `node tools/kiem-tra-trang.js --tuong-tac`, cùng `--rong 360`: tất cả OK.
- Chụp màn hình ở 1440 px và 400 px, gửi chủ dự án xem trước khi push.
