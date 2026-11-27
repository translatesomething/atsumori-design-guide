# Hàng ô màu đi theo tiến trình chỉnh màu trong game

Quy mô: thay đổi nhỏ · Dựa trên: `2026-11-28-man-hinh-to-giong-game-design.md`

## Vì sao
Chủ dự án đối chiếu hàng ô màu trên trang với hàng màu trong game suốt quá trình tô.
Hiện nay mỗi ô trên trang hiện **màu bản vẽ cần**.
Với ô "cần chỉnh", màu đó khác màu mặc định mà game đang hiện, nên hai hàng trông không giống nhau.
Mục tiêu: hàng ô màu trên trang lúc nào cũng trông giống hàng màu trong game ở thời điểm đó.

## Các cách đã cân nhắc (chủ dự án chọn B)
- **A.** Hàng màu luôn hiện màu mặc định, màu cần đổi hiện thành chấm nhỏ.
  Giống game lúc mới mở design, nhưng lệch dần khi người chơi chỉnh màu trong game.
- **B. Hàng màu đi theo tiến trình.**
  Mỗi ô "cần chỉnh" có nút "Đã chỉnh trong game".
  Chưa bấm: ô hiện màu mặc định, kèm chấm màu đích. Đã bấm: ô hiện màu đích.

## Thiết kế
1. **Dữ liệu:**
   - Mỗi ô thêm trường `daChinhGame: boolean`, mặc định `false`.
   - Lưu trong key `acnh-to-theo-o-v2` như cũ. Dữ liệu cũ không có trường này thì coi là `false`.
   - Chuyển từ v1 cũng đặt `false`.
2. **Màu hiển thị của ô trên hàng màu:**
   - Ô "cần chỉnh" và chưa đánh dấu: nền là **màu mặc định** của ô, có **chấm màu đích** nhỏ trong ô.
   - Ô "cần chỉnh" đã đánh dấu: nền là màu đích, nhãn ✓.
   - Ô "dùng ngay" và "không dùng": nền là màu mặc định.
     Ô "không dùng" mà đã bị sửa thanh trượt cũng hiện màu mặc định, vì game vẫn giữ màu mặc định ở ô đó.
3. **Lưới và ảnh "Kết quả":** không đổi, vẫn tô màu bản vẽ.
4. **Ngăn thanh trượt:**
   - Với ô "cần chỉnh", có nút **"Đã chỉnh trong game"**; đã bấm thì nút thành **"Chưa chỉnh"** để bỏ đánh dấu.
   - Nếu người dùng đổi nấc hoặc bấm "Về màu mặc định", ô quay lại chưa đánh dấu, vì màu đích đã đổi.
5. **Dòng tóm tắt:**
   - `Còn {x}/{n} ô cần chỉnh trong game · Màu nhiều ô nhất: số s, đổ màu này trước`.
   - Khi x = 0 thì phần đầu thành `Đã chỉnh đủ màu`.
   - Nếu không có ô nào cần chỉnh thì phần đầu thành `Không cần chỉnh màu nào`.
6. **Logic thuần** `Mau.mauHienThiO(o, i, soO) → {nen, dich}` (`dich` là `null` khi không có chấm), có test Node.
   Kịch bản bấm thử mới trong `tools/khung-kiem-tra.html`.

## Không làm
- Thay đổi cách chọn màu hay xếp ô.
- Các lỗi nhỏ đã để lại ở lần trước, trừ lỗi "ô không dùng đã sửa vẫn hiện màu đã sửa", vì mục 2 sửa luôn lỗi đó.
