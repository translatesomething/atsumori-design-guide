# Dữ liệu màu

`acnh-mau-thanh-truot.csv` là bảng màu của thanh trượt chỉnh màu trong Animal Crossing: New Horizons, đủ 6.750 vị trí (Hue 30 × Vividness 15 × Brightness 15).

- Tác giả: u/LukasIpsum — https://www.reddit.com/user/LukasIpsum/
- Bài đăng: https://www.reddit.com/r/AnimalCrossing/comments/ga0znf/acnh_custom_design_color_palette/
- Bảng tính gốc ("ACNH Color choices"): https://docs.google.com/spreadsheets/d/1l22Pwz_pg8wA1Bkan-tBUTNLrAtNmRoh3U7m2nVjgw4

Các cột `HUE`, `VIVIDNESS`, `BRIGHTNESS` đánh số từ 1, đếm từ đầu trái của mỗi thanh trượt.

`bang-mau.js` ở thư mục gốc được sinh từ file này bằng `node tools/tao-bang-mau.js`.

## 14 bộ màu có sẵn

`bo-mau-co-san.json`: 14 bộ màu có sẵn trong game, mỗi bộ 15 ô, ghi theo vị trí thanh trượt (số từ 1).
`null` là đen tuyệt đối `#000000`, không có trên thanh trượt.

- Nguồn: ảnh chụp màn hình game của chủ dự án; màu từng ô được lấy ở tâm chấm tròn rồi khớp vào vị trí thanh trượt gần nhất.
  Phần lớn lệch dưới 7 đơn vị RGB (do nén ảnh); vài màu vàng/cam rất đậm lệch 6–9.
- Thứ tự: bộ 1 là hàng ngay dưới hàng trên cùng (hàng trên cùng là bảng màu đang dùng, không tính); bộ 14 là hàng các màu xám.
- Bộ 1 trùng với bảng màu mặc định khi mở design trống mới (`tools/tao-bang-mau.js` kiểm tra điều này).
