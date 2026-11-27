# Màn hình tô giống game, bảng màu thật, đủ 15 ô màu

Ngày: 2026-11-28 · Quy mô: dự án nhỏ · Thay cho bản nháp `2026-11-27-bang-mau-that-design.md` (chưa duyệt, đã gộp vào đây)

## 1. Mục đích và lý do

Trang "Tô theo ô" nhận một ảnh bất kỳ và tạo bản vẽ 32×32, tối đa 15 màu, cho Animal Crossing: New Horizons (ACNH).
Người chơi **nhìn số trên từng ô của trang, rồi trong game chọn đúng ô màu mang số đó để tô**.
Trang không xuất QR code. Vì vậy người không có NSO/NookLink hay máy hack vẫn dùng được.

Người dùng: trước hết là chủ dự án và người quen; sau đó đưa cho nhiều người hơn thử để lấy ý kiến.
Ý kiến được thu bằng cách khác, không làm form trong trang.
Làm xong ở máy local, chủ dự án tự đưa lên GitHub Pages.

Ba vấn đề của prototype hiện tại (`acnh-to-theo-o.html`):
1. **Màu là đoán.** Màu của mỗi vị trí thanh trượt được tính bằng `hsv(h*12°, v/14, b/14)`.
   So với bảng đo thật, công thức lệch trung bình 13 đơn vị RGB, có màu lệch tới 43.
   Hậu quả: trang có thể chọn sai vị trí thanh trượt, và màu trên trang khác màu trong game.
2. **Bố cục khác game.** Trong game, hàng 15 ô màu nằm trên lưới, còn trang lại để danh sách màu ở bên phải.
   Người tô phải dò lại mỗi lần chuyển mắt giữa trang và game.
3. **Không khớp với hàng màu luôn đủ 15 ô trong game.** Trang chỉ hiện các màu bản vẽ dùng.
   Nếu bản vẽ dùng ít hơn 15 màu, người tô không biết các ô còn lại trong game phải làm gì.
   Thêm nữa, mỗi màu đều phải chỉnh lại bằng thanh trượt, trong khi nhiều màu có thể dùng luôn màu mặc định của game.

## 2. Mục tiêu

- **G1.** Mọi màu đều lấy từ bảng đo thật của game, không dùng công thức đoán.
- **G2.** Màn hình tô sắp xếp giống màn hình vẽ của game:
  hàng 15 ô màu cộng ô trong suốt ở trên, lưới ở dưới, thanh trượt mở ra dưới hàng màu khi chọn một ô.
- **G3.** Trang luôn hiện đủ 15 ô màu. Mỗi ô ứng đúng với ô cùng vị trí trong game, khi người chơi bắt đầu từ một design trống mới.
- **G4.** Giảm tối đa số lần phải chỉnh màu:
  - màu bản vẽ trùng màu mặc định thì dùng luôn ô đó, không phải chỉnh;
  - màu phải chỉnh thì đặt vào ô có màu mặc định gần nó nhất, để kéo thanh trượt ít nấc nhất.
- **G5.** Tách code thành vài file, vẫn mở được bằng cách bấm đúp (`file://`), không cần bước build.

## 3. Không làm lần này

- Chọn bộ màu xuất phát trong 14 bộ có sẵn của game: trang thử từng bộ và chọn bộ phải chỉnh ít ô nhất.
  Làm ở đợt sau; chủ dự án sẽ chụp đủ 14 hàng.
  Trong đợt này, code coi "bảng màu xuất phát" là một tham số (hiện luôn là bảng mặc định),
  để sau này thêm 14 bộ chỉ cần thêm dữ liệu và một bước chọn bộ, không phải viết lại phần xếp ô.
- Design ghép nhiều ô, Pro Design quần áo, chế độ hướng dẫn từng bước, preview 3D.
- Xuất QR code. Form thu ý kiến.
- Gợi ý "bấm ← 2 nấc" tính từ vị trí mặc định. Có thể làm sau.

## 4. Điều không được xảy ra

- **Bắt chước vẻ ngoài của game.** Không dùng nền hồng sọc, icon, font, giá vẽ hay bất kỳ hình ảnh nào của Nintendo.
  Chỉ giống ở **cách sắp xếp và cách hoạt động**: thứ tự ô màu, số nấc, kim chỉ.
  Phong cách hình ảnh giữ như trang hiện tại: màu teal/mustard, font Baloo 2 + Be Vietnam Pro, light/dark mode.
  Lý do: trang sẽ đưa lên mạng công khai.
- Trang cần máy chủ hoặc bước build mới chạy được.
- Người đang dùng prototype mất tiến độ đã lưu.
- Trang hiện số thanh trượt cho một màu mà thanh trượt trong game không tạo ra được.
  Ngoại lệ duy nhất là màu mặc định ở ô chưa bị chỉnh. Trường hợp này trang không hiện số, mà ghi "để nguyên".

## 5. Dữ kiện đã kiểm chứng

### Bảng màu thanh trượt
- **Nguồn:** một người dùng Reddit đăng tại bài "ACNH custom design color palette" trên r/AnimalCrossing
  (https://www.reddit.com/r/AnimalCrossing/comments/ga0znf/acnh_custom_design_color_palette/).
  Dữ liệu nằm trong Google Sheets "ACNH Color choices"
  (https://docs.google.com/spreadsheets/d/1l22Pwz_pg8wA1Bkan-tBUTNLrAtNmRoh3U7m2nVjgw4, tab gid=721831729).
  Tác giả: u/LukasIpsum (https://www.reddit.com/user/LukasIpsum/).
  Bảng có đủ 6.750 dòng: Hue 1–30 × Vividness 1–15 × Brightness 1–15, kèm hex và r, g, b.
- **Đã đối chiếu với ảnh chụp game:** 15 nấc Vividness (Hue 9, Brightness 15) và 15 nấc Brightness (Hue 9, Vividness 13), tổng 30 màu.
  Tất cả khớp với bảng, lệch tối đa ±2 do nén ảnh.
- **Đặc điểm:**
  - Hue 1 là đỏ; Hue chạy đỏ → vàng → xanh lá → xanh dương → tím → hồng.
  - Giá trị kênh màu nằm trong khoảng ~0–230; xám sáng nhất là `#E6E6E6`, xám tối nhất (Brightness 1) là `#0D0D0D`.
  - 6.750 vị trí cho ra 5.837 màu khác nhau, phần lớn trùng ở vùng xám.

### Giao diện chỉnh màu trong game
Theo ảnh chụp của chủ dự án:
- Hàng 15 ô màu nằm ngang ở trên cùng, ô trong suốt là ô thứ 16, đứng cuối và không chỉnh được.
- Bấm L/R để chuyển ô. Ô đang chỉnh to hơn và có gạch chân.
- Ba thanh trượt Hue (30 nấc), Vividness (15), Brightness (15), chia thành từng nấc nhìn thấy được.
  Một kim chỉ nằm phía trên thanh, ở nấc đang chọn. **Game không hiện số.**
- Thanh Hue luôn là cầu vồng cố định, độ bão hòa tối đa, không đổi theo màu đang chỉnh.
  Thanh Vividness đổi từ xám sang màu đang chỉnh. Thanh Brightness đổi từ gần đen sang màu đang chỉnh.
- Khi mở chỉnh một ô, kim chỉ bắt đầu ở vị trí của màu hiện tại trong ô đó.

### Bảng màu mặc định khi mở design trống mới
Lấy từ ảnh chụp, rồi khớp với bảng màu thanh trượt:

| Ô | Màu | Vị trí thanh trượt (H/V/B) | Hex theo bảng | Lệch so với ảnh |
|---|---|---|---|---|
| 1 | đỏ | 1/13/15 | E62828 | 3.6 |
| 2 | cam | 3/13/15 | E77829 | 3.3 |
| 3 | vàng | 6/14/15 | E6E519 | 3.2 |
| 4 | xanh lá nhạt | 9/13/15 | 78E729 | 2.4 |
| 5 | xanh lá đậm | 11/14/9 | 0A8D09 | 5.4 |
| 6 | xanh ngọc | 17/12/14 | 36B8D8 | 1.7 |
| 7 | xanh dương | 18/13/14 | 2595D7 | 2.4 |
| 8 | xanh chàm | 21/12/15 | 3A3AE6 | 0 |
| 9 | tím | 23/11/15 | 8B4BE7 | 0 |
| 10 | hồng | 27/10/15 | E75ACB | 0 |
| 11 | da/cam nhạt | 2/6/15 | E7A99A | 2.2 |
| 12 | nâu | 2/9/9 | 8D4E3F | 2.4 |
| 13 | trắng (xám sáng) | 1/1/15 | E6E6E6 | 0 |
| 14 | xám | 1/1/7 | 6E6E6E | 0 |
| 15 | đen | **không có trên thanh trượt** | 000000 | — |

- Ô 1–14 được coi là đúng vị trí thanh trượt trong bảng. Các mức lệch ≤ 5,4 nằm trong mức nhiễu do nén ảnh.
  Cần chủ dự án xác nhận trong game (xem mục 9).
- Ô 15 là đen tuyệt đối `#000000`, thanh trượt không tạo ra được.
  Màu này chỉ dùng được khi để nguyên ô 15. Nếu đã chỉnh ô 15 thì không quay lại `#000000` được nữa.

## 6. Các cách đã cân nhắc

### Tổ chức code (chủ dự án chọn B)
| Cách | Được | Mất |
|---|---|---|
| A. Giữ một file HTML | Gửi một file là xong | Phình to (+40 KB dữ liệu, giao diện viết lại), khó sửa về sau |
| **B. Tách file, nạp bằng thẻ `<script>` thường** | Dễ đọc, dễ mở rộng (sau còn ghép nhiều ô, Pro Design); vẫn mở bằng `file://`; GitHub Pages chạy bình thường | Phải giữ đủ các file khi chia sẻ |
| C. Tải dữ liệu bằng `fetch` JSON | Dữ liệu tách hẳn | Hỏng với `file://`; bị loại |

Cũng đã loại: tìm công thức mới gần đúng với bảng, vì đã có số đo thật.

### Cách hiện vị trí thanh trượt (chủ dự án chọn B)
- A. Chỉ ghi số, như hiện tại: phải tự đếm nấc trong game.
- **B. Thanh chia nấc giống game, kim chỉ ở trên, kèm số.**
- C. Như B, thêm khe chia mỗi 5 nấc: chủ dự án không chọn.

### Bố cục và cách xếp ô màu (chủ dự án đồng ý theo đề xuất)
- Hàng màu đặt trên lưới như game, luôn đủ 15 ô. Ô không dùng hiện màu mặc định, ghi "để nguyên".
- Màu bản vẽ được xếp vào ô màu mặc định trùng hoặc gần nhất.
  Đổi lại, **màu số 1 không còn là màu chiếm nhiều ô nhất**; trang phải chỉ rõ màu nào nên đổ nền.

## 7. Thiết kế

### 7.1. Cấu trúc file
```
index.html            trang (thay acnh-to-theo-o.html)
style.css
app.js                giao diện + trạng thái
xu-ly-anh.js          lấy mẫu ảnh, k-means, snap màu, dithering, xếp ô
bang-mau.js           SINH TỰ ĐỘNG: bảng 6.750 màu + bảng màu mặc định
data/acnh-mau-thanh-truot.csv   bảng gốc, ghi nguồn (đưa vào repo công khai: chủ dự án đã đồng ý)
tools/tao-bang-mau.js           Node: CSV → bang-mau.js, kèm bước tự kiểm tra
```
- Tất cả nạp bằng `<script src>` thường, không dùng `type="module"`, vì module bị chặn ở `file://`.
  Thứ tự nạp: `bang-mau.js` → `xu-ly-anh.js` → `app.js`.
- `acnh-to-theo-o.html` bị xóa, hoặc thay bằng trang chuyển hướng tới `index.html` (người làm tự chọn).
- **Định dạng `bang-mau.js`:**
  - Một chuỗi 6.750 × 6 ký tự hex, thứ tự Hue → Vividness → Brightness, đánh số từ 0.
    Màu của vị trí `(h, v, b)` nằm ở chỉ số `(h*15 + v)*15 + b`.
  - Kèm mảng 15 màu mặc định, mỗi phần tử có `rgb` và vị trí `{h, v, b}`; riêng ô 15 có vị trí là `null`.
  - Có dòng chú thích ghi nguồn và ghi "đừng sửa tay, chạy tools/tao-bang-mau.js".
- `tools/tao-bang-mau.js` đọc CSV, sinh `bang-mau.js`, rồi đọc lại file vừa sinh để so đủ 6.750 màu với CSV.
  Bảng màu mặc định nằm trong script này dưới dạng dữ liệu cố định, lấy từ bảng ở mục 5.

### 7.2. Mô hình màu
- **Tập màu ứng viên** để chọn màu cho bản vẽ:
  - (a) 6.750 vị trí thanh trượt, bỏ trùng theo màu.
    Nhiều vị trí có thể cho cùng một màu: 279 màu xuất hiện ở hơn một vị trí, 15 màu ở từ 20 vị trí trở lên, ví dụ mọi xám ở Vividness 1 đều trùng ở cả 30 Hue.
    Vì vậy mỗi màu **giữ danh sách mọi vị trí** cho ra nó.
    Khi màu đó được xếp vào một ô, trang hiện vị trí trong danh sách **gần vị trí mặc định của ô nhất**, tính bằng tổng số nấc như ở mục 7.3, và chi phí xếp ô cũng dùng vị trí đó.
    Nếu hòa thì lấy vị trí có số nhỏ nhất theo thứ tự Hue → Vividness → Brightness. *(Quyết định của Claude.)*
    `bang-mau.js` vẫn chỉ chứa chuỗi 6.750 màu; danh sách vị trí được dựng lúc trang chạy;
  - (b) 15 màu mặc định, trong đó có `#000000`.
- **Ưu tiên màu mặc định.** Khi snap một centroid, nếu có màu mặc định nằm trong ngưỡng ΔE (khoảng cách Lab) so với centroid thì chọn màu mặc định đó, kể cả khi có màu thanh trượt gần hơn.
  - Ngưỡng là một hằng số. Gợi ý bắt đầu khoảng 8, người làm thử với vài ảnh rồi chỉnh.
  - Có công tắc "Ưu tiên màu mặc định (ít phải chỉnh màu hơn)", bật sẵn. Tắt thì chỉ chọn theo màu gần nhất. *(Quyết định của Claude.)*
- **Màu mặc định không dùng được hai lần.** Mỗi màu mặc định chỉ có ở một ô, nên mỗi màu mặc định chỉ được chọn tối đa một lần.
- **Giới hạn ô màu.** Tổng số màu của bản vẽ ≤ 15, theo thanh trượt "Số màu" như hiện tại.

### 7.3. Xếp màu vào 15 ô
Sau khi có bộ màu của bản vẽ:
1. Màu nào là màu mặc định thì nằm đúng ô của nó. Ô đó **không cần chỉnh**.
2. Các màu còn lại **cần chỉnh**, được xếp vào các ô mặc định còn trống sao cho tổng số nấc phải kéo là nhỏ nhất.
   - Chi phí của một cặp (màu, ô) = |ΔHue| + |ΔVividness| + |ΔBrightness|, tính từ vị trí mặc định của ô tới vị trí của màu.
   - Thanh Hue không vòng; kéo từ 1 sang 30 là 29 nấc.
   - Ô 15 (đen) không có vị trí thanh trượt nên tính chi phí rất lớn; nó chỉ được dùng cho màu cần chỉnh khi không còn ô nào khác.
   - Với tối đa 15 × 15 cặp, tìm cách xếp tối ưu (ví dụ thuật toán Hungarian) hay xếp tham lam là do người làm chọn, miễn kết quả hợp lý.
3. Các ô còn lại **không dùng**, giữ màu mặc định.

Số trên lưới chính là số thứ tự ô, từ 1 đến 15. Ô trong suốt không có số.

### 7.4. Màn hình tô
Phần upload và tùy chọn vẫn ở đầu trang như hiện tại, thêm công tắc ở mục 7.2. Bên dưới là màn hình tô:

```
┌──────────────────────────────────────────────┐  ┌── cột bên ──────────┐
│ ① ② ③ ④ ⑤ … ⑮ ▨     (hàng ô màu)          │  │ Xem/Đánh dấu/Sửa ô  │
│ ┌ ngăn thanh trượt của ô đang chọn ───────┐ │  │ Tiến độ             │
│ │ Hue        ▼                       9/30  │ │  │ Hiện số / vạch 4 ô  │
│ │ Vividness  …                      13/15  │ │  │ Ảnh gốc / kết quả   │
│ │ Brightness …                      15/15  │ │  │ Cách tô trong game  │
│ │ Ô 4 · cần chỉnh · 412 ô, đã tô 120 [Xong]│ │  └─────────────────────┘
│ └──────────────────────────────── [Thu gọn]┘ │
│ lưới 32×32 có số, tọa độ, vạch 4 ô, vạch giữa│
└──────────────────────────────────────────────┘
```

**Hàng ô màu**
- Luôn có 15 ô màu + ô trong suốt ở cuối.
- Mỗi ô có số và một dấu trạng thái: **cần chỉnh** / **dùng ngay, không cần chỉnh** / **không dùng, để nguyên**.
- Ô đang chọn to hơn và có viền nổi, giống cách game làm ô đang chỉnh nổi lên.
- Tóm tắt ngay cạnh hàng: "Cần chỉnh 4/15 ô · Màu nhiều ô nhất: số 13, đổ màu này trước".

**Bấm một ô màu**
- Ở chế độ Xem và Đánh dấu: lưới chỉ làm nổi các ô của màu đó, như cách lọc hiện tại; bấm lại thì bỏ lọc.
- Ở chế độ Sửa ô: chọn màu dùng để tô lại ô, kể cả ô trong suốt.
  Cho phép chọn cả ô "không dùng"; tô bằng ô đó sẽ biến nó thành ô được dùng, với màu mặc định.

**Ngăn thanh trượt** (phương án B đã chọn)
- Ba thanh chia đúng 30/15/15 nấc, kim chỉ ở trên nấc đang chọn, số ở bên phải.
  - Thanh Hue: cầu vồng cố định (30 màu bão hòa tối đa, giống game).
  - Thanh Vividness và Brightness: màu lấy từ bảng thật tại Hue/Brightness hoặc Hue/Vividness của màu đang chọn.
- Dòng thông tin: số ô, số ô đã tô, trạng thái ô, nút "Xong cả màu" / "Bỏ đánh dấu".
- **Ô không cần chỉnh hoặc không dùng:** ghi "Để nguyên màu mặc định, không cần chỉnh".
  Ô 13 và ô 14 vẫn có thể hiện thanh trượt cho rõ. Riêng ô 15 (đen) chỉ hiện chữ, vì không có vị trí thanh trượt.
- **Chỉnh màu tay:** bấm vào một nấc trên thanh để đổi giá trị đó.
  Ô đó chuyển thành "cần chỉnh", lưới và bản xem trước cập nhật ngay. Cách này thay cho 3 ô nhập số hiện tại.
- Nút thu gọn/mở ngăn. Trạng thái thu gọn được lưu.

**Lưới**
- Giữ như hiện tại: số trên ô, tọa độ hàng/cột, vạch mỗi 4 ô (bật/tắt được), vạch đậm ở giữa (16).
  Đánh dấu bằng cách kéo; lọc theo màu; sửa ô.
- Màu ô lấy từ bảng thật hoặc màu mặc định.

**Bỏ đi**
- Hàng chip màu phía trên lưới.
- Danh sách "Bảng màu" ở cột phải.
- 3 ô nhập số Hue/Vividness/Brightness.

**"Cách tô trong game"** viết lại:
1. Mở một design **trống mới**, để hàng màu là bảng màu mặc định.
2. Chỉnh từng ô có dấu "cần chỉnh" theo thanh trượt trên trang.
3. Đổ nền bằng màu chiếm nhiều ô nhất (trang ghi rõ số).
4. Tô theo số, đánh dấu trên trang khi xong.

**Ghi nguồn**
- Cuối trang có một dòng ghi nguồn bảng màu: tên tài khoản Reddit của tác giả, link bài Reddit và link bảng tính.
- File CSV gốc và bảng đã chuyển đổi đều được đưa vào repo công khai; chủ dự án chọn cách này. File CSV có dòng ghi nguồn ở đầu, hoặc có `data/README.md` ghi nguồn.

**Màn hình hẹp (điện thoại)**
- Hàng ô màu được xuống dòng; ngăn thanh trượt nằm ngay dưới hàng, rồi tới lưới.
- Cột bên chuyển xuống dưới lưới.
- Không có cuộn ngang.

### 7.5. Lưu trạng thái
- Key mới: `acnh-to-theo-o-v2`.
  Lưu ảnh nguồn 32×32, 15 ô (vị trí thanh trượt hoặc "mặc định"), lưới (số ô 0–14, −1 là trong suốt), tiến độ, tùy chọn, trạng thái thu gọn.
- **Chuyển từ v1:** nếu có `acnh-to-theo-o-v1` mà chưa có v2 thì chuyển đổi, giữ nguyên lưới, số và tiến độ.
  - **Màu thứ i của v1 nằm ở ô i**, không xếp lại.
    Lý do: prototype đã hướng dẫn người dùng đặt màu 1–15 vào ô 1–15 trong game. Nếu xếp lại, số trên trang không còn khớp với hàng màu họ đã cài. *(Quyết định của Claude.)*
  - Ô i đánh dấu "không cần chỉnh" nếu vị trí v1 trùng vị trí mặc định của ô i; ngược lại là "cần chỉnh".
    Các ô sau màu cuối cùng của v1 là "không dùng".
  - Không chọn màu lại từ ảnh. Màu sẽ hiện theo bảng thật. Muốn dùng cách xếp ô mới thì người dùng tạo lại bản vẽ.
  - Giữ key v1, không xóa, để còn đường lùi.

## 8. Phần để người làm tự quyết
- Ngưỡng ΔE cụ thể (gợi ý ~8) và cách thử để chọn ngưỡng.
- Xếp ô bằng thuật toán tối ưu hay tham lam.
- Kiểu chữ/biểu tượng cho ba trạng thái ô, cách hiện "dùng ngay" và "để nguyên" (miễn phân biệt được và không dựa chỉ vào màu sắc).
- Xử lý `acnh-to-theo-o.html` cũ: xóa hay chuyển hướng.
- Cách chia nhỏ code trong `app.js` / `xu-ly-anh.js`.

## 9. Kiểm tra
**Tự động hoặc người làm tự chạy**
- `tools/tao-bang-mau.js` tự so đủ 6.750 màu sau khi sinh.
- Kiểm tra vài giá trị:
  - Hue 1 / Vividness 15 / Brightness 15 = `#E60606`;
  - Hue 9 / Vividness 13 / Brightness 15 = `#78E729`;
  - Hue 1 / Vividness 1 / Brightness 1 = `#0D0D0D`.
- Xếp ô:
  - một bản vẽ toàn màu mặc định → 0 ô cần chỉnh;
  - không màu mặc định nào bị dùng hai lần;
  - không ô "cần chỉnh" nào nằm ở ô 15 nếu còn ô khác trống.
- Mở `index.html` bằng `file://` trên Chrome; chạy ảnh mẫu và một ảnh thật; không có lỗi console.
- Thử ở bề rộng 360 px: không cuộn ngang, hàng màu và lưới dùng được.
- Chuyển đổi v1 → v2: tạo dữ liệu v1 bằng prototype cũ, đánh dấu vài ô, mở trang mới; tiến độ còn nguyên.

**Chủ dự án kiểm tra trong game**
- Mở design trống mới, so ô 1–7, 11, 12 với số trên trang: mở chỉnh từng ô xem kim chỉ có nằm đúng vị trí trong bảng ở mục 5 không.
- Chỉnh 3–4 ô "cần chỉnh" theo trang (một màu tươi, một màu xám, một màu tối), chụp màn hình, so với màu trên trang.
- Tô thử trọn một design nhỏ, ghi lại chỗ vướng.

## 10. Cập nhật tài liệu
Viết lại CLAUDE.md cho đúng thực tế mới:
- cấu trúc file;
- mô hình màu: bảng thật, nguồn, kênh màu tối đa 230 (không có trắng `#FFFFFF`), ô đen mặc định;
- bảng màu mặc định;
- cách xếp ô;
- key lưu trạng thái;
- danh sách việc tiếp theo, bỏ mục 1 vì đã xong.
