# Atsumori Design Guide

Biến một ảnh bất kỳ thành bản vẽ **My Design 32×32** cho *Animal Crossing: New Horizons*, để bạn **tự tô tay lại trong game** theo từng ô. Không cần QR code, không cần Nintendo Switch Online hay NookLink, không cần máy đã hack.

**Dùng ngay:** https://translatesomething.github.io/atsumori-design-guide/

![Giao diện Atsumori Design Guide](docs/images/screenshot.png)

> *English:* Turns any image into a 32×32 ACNH custom design that you redraw **by hand** in the game, square by square, with the exact slider positions (Hue / Vividness / Brightness) for each of the 15 palette colours. No QR codes, NSO or modded console needed. The interface is in Vietnamese.

## Khác gì các công cụ có sẵn?

Các công cụ như acpatterns.com hay GameWith QR maker xuất **QR code**. Để quét được QR, bạn cần Nintendo Switch Online và app NookLink, và QR chỉ chứa được bảng 159 màu cũ của New Leaf. Trang này làm theo hướng khác:

- **Không cần QR:** trang cho biết từng ô tô màu số mấy, bạn tô lại trong game.
- **Dùng hết dải màu của game:** chọn trong 6.750 vị trí thanh trượt (khoảng 5.800 màu), lấy từ bảng màu đo thật, không phải công thức ước lượng.
- **Ít phải chỉnh màu nhất có thể:**
  - trang thử cả **14 bộ màu có sẵn** trong game và gợi ý bộ phải chỉnh ít ô nhất;
  - màu bản vẽ được xếp vào các ô sao cho bạn kéo thanh trượt ít nấc nhất.

## Cách dùng

1. Mở trang, bấm **Tải ảnh lên**, hoặc kéo thả hay dán ảnh vào. Muốn xem thử thì bấm **Thử với ảnh mẫu**.
2. Đọc dòng tóm tắt, ví dụ *"Chọn bộ màu số 6 trong game · Còn 10/10 ô cần chỉnh"*.
3. Trong game, mở một design trống mới. Vào danh sách bộ màu và chọn hàng thứ N. Hàng trên cùng là bảng màu đang dùng, không tính.
4. Trên hàng ô màu của trang, **ô có chấm màu nhỏ ở góc là ô cần chỉnh**. Bấm vào ô đó, trang hiện 3 thanh trượt chia đúng số nấc như trong game. Chỉnh theo trong game, rồi bấm **Đã chỉnh trong game**.
5. Đổ nền bằng màu chiếm nhiều ô nhất, rồi tô theo số trên lưới. Dùng chế độ **Đánh dấu** để đánh dấu những ô đã tô xong.

Tiến độ được lưu trong trình duyệt bạn đang dùng.

### Tùy chọn

| Tùy chọn | Ý nghĩa |
|---|---|
| Số màu | 2–15 màu. Ít màu thì dễ tô hơn. |
| Khung ảnh | Cắt cho vừa ô vuông, hoặc giữ toàn bộ ảnh. |
| Bộ màu xuất phát | Tự chọn bộ phải chỉnh ít nhất, hoặc chọn tay một trong 14 bộ. Mỗi bộ ghi kèm số ô phải chỉnh. |
| Ưu tiên màu có sẵn của bộ | Màu gần với màu có sẵn thì dùng luôn màu có sẵn. Ít phải chỉnh hơn, nhưng ảnh có thể lệch tông một chút. |
| Hòa trộn điểm màu | Dithering. Ảnh mịn hơn nhưng khó tô hơn. |
| Giữ vùng trong suốt | Phần trong suốt của ảnh PNG được giữ là ô trong suốt. |

## Dữ liệu màu

- **Bảng 6.750 màu thanh trượt:** do [u/LukasIpsum](https://www.reddit.com/user/LukasIpsum/) đo và chia sẻ ([bài Reddit](https://www.reddit.com/r/AnimalCrossing/comments/ga0znf/acnh_custom_design_color_palette/), [bảng tính](https://docs.google.com/spreadsheets/d/1l22Pwz_pg8wA1Bkan-tBUTNLrAtNmRoh3U7m2nVjgw4)). Đã đối chiếu 30 màu với ảnh chụp game: khớp trong khoảng ±2.
- **14 bộ màu có sẵn:** lấy từ ảnh chụp màn hình game. Một vài màu vàng/cam rất đậm có thể lệch nhẹ do ảnh bị nén.

Chi tiết nằm trong [`data/README.md`](data/README.md).

## Chạy trên máy

Trang không cần cài gì và không có bước build. Tải repo về rồi **mở `index.html` bằng trình duyệt** là chạy được.

Các lệnh kiểm tra cần Node.js 20 trở lên, và Chrome cho phần kiểm tra trang:

```bash
node --test tests/                    # test logic (màu, chuyển ảnh, lưu trữ)
node tools/check-page.js              # mở trang bằng Chrome headless và kiểm tra
node tools/check-page.js --width 360  # kiểm tra ở cỡ điện thoại
node tools/check-page.js --interact   # chạy các kịch bản bấm thử
node tools/check-page.js --reload     # kiểm tra lưu rồi tải lại trang
node tools/build-palette.js           # sinh lại palette-data.js từ data/
```

### Cấu trúc

| File | Việc |
|---|---|
| `index.html`, `style.css`, `app.js` | Giao diện |
| `color.js` | Mô hình màu ACNH: chọn màu, xếp màu vào 15 ô |
| `converter.js` | Từ ảnh ra bản vẽ 32×32, thử 14 bộ màu |
| `store.js` | Lưu và đọc tiến độ (localStorage) |
| `palette-data.js` | Dữ liệu màu, sinh tự động từ `data/` |
| `tools/`, `tests/` | Công cụ sinh dữ liệu và kiểm tra |

Tên trong code viết bằng tiếng Anh, còn giao diện và tài liệu dự án ([`CLAUDE.md`](CLAUDE.md), [`docs/`](docs/)) viết bằng tiếng Việt.

## Lưu ý

Đây là dự án của người hâm mộ, không liên quan và không được Nintendo bảo trợ. *Animal Crossing* là thương hiệu của Nintendo. Trang không dùng hình ảnh hay tài nguyên nào của game.
