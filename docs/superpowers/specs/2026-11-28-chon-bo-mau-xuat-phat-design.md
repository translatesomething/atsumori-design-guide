# Chọn bộ màu xuất phát trong 14 bộ có sẵn

Quy mô: thay đổi nhỏ · Dựa trên: `2026-11-28-man-hinh-to-giong-game-design.md`, `2026-11-28-hang-mau-theo-tien-trinh-design.md`

## Vì sao
Hiện nay trang luôn coi bảng màu mặc định là điểm xuất phát. Trong game, người chơi có thể chọn một trong 14 bộ màu có sẵn: chọn một hàng thì cả 15 ô được thay bằng bộ đó.
Nếu có một bộ gần với màu của ảnh hơn, người chơi chọn bộ đó rồi chỉnh ít ô hơn. Đây là việc ưu tiên số 1 trong CLAUDE.md.

## Dữ kiện (từ ảnh chụp game của chủ dự án)
- Danh sách bộ màu: hàng trên cùng có hình khác là **bảng màu đang dùng**, không tính.
  **Bộ 1** là hàng ngay dưới, trùng với bảng màu mặc định. Đếm xuống tới **bộ 14** là hàng các màu xám.
- Chọn một hàng thì cả khung vẽ đổi màu theo hàng đó, xác nhận rằng cả 15 ô được thay cùng lúc.
- Màu từng ô được lấy từ ảnh (JPEG 1456×819) rồi khớp vào vị trí thanh trượt gần nhất. Hầu hết lệch dưới 7 đơn vị RGB.
  - Ô đen cuối hàng của bộ 1, 2, 12 và 14 là đen tuyệt đối `#000000`, không có trên thanh trượt (`pos: null`), giống ô 15 mặc định.
  - Vài màu vàng/cam rất đậm (bộ 8, 9, 10, 13) lệch 6–9 đơn vị. Tạm coi là nằm trên thanh trượt.

## Thiết kế
1. **Dữ liệu:**
   - `data/bo-mau-co-san.json` chứa 14 hàng × 15 ô. Mỗi ô là `[hue, vividness, brightness]` đánh số từ 1, hoặc `null` cho đen tuyệt đối.
   - `tools/tao-bang-mau.js` sinh `ACNH_BO_MAU` (14 bộ, mỗi ô có `{rgb, pos}`) vào `bang-mau.js`.
     `ACNH_MAC_DINH` vẫn giữ và bằng bộ 1. Script kiểm tra hai thứ này trùng nhau.
2. **Chọn bộ:**
   - Thêm `XuLyAnh.chonBo(src, opts)`: chạy tạo bản vẽ với từng bộ làm điểm xuất phát.
   - Trả về số ô cần chỉnh và tổng số nấc của từng bộ, cùng bộ tốt nhất: ít ô cần chỉnh nhất, hòa thì ít nấc hơn, hòa nữa thì bộ có số nhỏ hơn.
3. **Tùy chọn mới "Bộ màu xuất phát"** ở phần tùy chọn:
   - Các lựa chọn: `Tự chọn (ít phải chỉnh nhất)` (mặc định) và `Bộ 1 (mặc định)` … `Bộ 14`.
   - Mỗi bộ ghi kèm số ô cần chỉnh với ảnh hiện tại, ví dụ `Bộ 6 · chỉnh 3 ô`.
   - Đổi tùy chọn này cũng hỏi xác nhận như các tùy chọn khác.
   *(Claude quyết: tự chọn nhưng đổi được; chủ dự án chưa trả lời câu này.)*
4. **Trạng thái lưu:**
   - `settings.bo` là `'auto'` hoặc số 0–13.
   - `boDung` là bộ đã dùng để tạo bản vẽ, số 0–13.
   - Dữ liệu cũ (v2 không có trường này, hoặc chuyển từ v1) được coi là `boDung = 0` và `bo = 'auto'`. Bản vẽ cũ không bị tính lại.
5. **Mọi chỗ dùng "màu xuất phát"** chuyển sang bộ `boDung`:
   - hàng ô màu, ngăn thanh trượt;
   - các trạng thái "dùng ngay", "không dùng";
   - nút "Về màu ban đầu".
6. **Chữ trên trang:**
   - Dòng tóm tắt bắt đầu bằng `Chọn bộ màu số N trong game` khi N > 1. Khi N = 1 thì ghi `Dùng bảng màu mặc định`.
   - Bước 1 của hướng dẫn: `Mở một design trống mới. Nếu dòng tóm tắt ghi "Chọn bộ màu số N", vào danh sách bộ màu và chọn hàng thứ N (không tính hàng trên cùng là bảng màu đang dùng).`
   - Chữ "màu mặc định" trong ngăn đổi thành "màu ban đầu".

## Không làm
- Đo lại các màu lệch 6–9 đơn vị.
- Mẹo "đặt màu nền vào ô 13 để khỏi phải đổ nền" (khung vẽ mới phủ sẵn màu ô 13). Ghi vào việc tiếp theo.
