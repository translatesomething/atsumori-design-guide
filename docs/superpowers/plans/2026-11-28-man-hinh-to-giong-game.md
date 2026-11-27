# Màn hình tô giống game — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay prototype một file bằng trang nhiều file. Màu lấy từ bảng đo thật của ACNH. Trang luôn có đủ 15 ô màu, xếp vào ô mặc định sao cho ít phải chỉnh nhất. Màn hình tô sắp xếp giống game (hàng ô màu ở trên, thanh trượt chia nấc, lưới ở dưới).

**Architecture:**
- Logic thuần (bảng màu, chọn màu, xếp ô, đọc/ghi trạng thái) nằm trong các file JS dùng được cả trên trình duyệt (biến toàn cục) lẫn Node (`module.exports`), nên kiểm thử được bằng `node --test`.
- Giao diện nằm trong `app.js`, thao tác DOM và canvas.
- Trang được kiểm tra bằng Chrome headless qua một script đọc DOM, nạp trang ở chế độ `?demo`.

**Tech Stack:** HTML/CSS/JS thuần, không npm, không bước build. Node ≥ 20 chỉ để chạy `tools/` và test (`node:test`). Chrome để kiểm tra headless.

**Spec:** `docs/superpowers/specs/2026-11-28-man-hinh-to-giong-game-design.md`. Đọc spec trước. Plan này không lặp lại phần "vì sao".

## Global Constraints

- Không bước build, không dependency npm. Trang mở được bằng `file://` (bấm đúp `index.html`).
- Chỉ dùng `<script src>` thường, **không** `type="module"`, **không** `fetch`.
  Thứ tự nạp: `bang-mau.js` → `mau.js` → `xu-ly-anh.js` → `luu-tru.js` → `app.js`.
- Mỗi file logic theo mẫu sau: khai báo `const TenModule = (() => { … return {…}; })();` ở cấp cao nhất, rồi thêm `if (typeof module !== 'undefined') module.exports = TenModule;`.
  Khi cần file khác thì viết `const X = (typeof require === 'function') ? require('./x.js') : X_TOAN_CUC;` **bên trong** IIFE, không khai báo lại tên toàn cục.
- Trong code, vị trí thanh trượt đánh số từ 0: `{h:0..29, v:0..14, b:0..14}`. Trên giao diện hiện số từ 1.
- Chữ trên giao diện bằng tiếng Việt. Font Baloo 2 (tiêu đề) và Be Vietnam Pro (nội dung). Giữ các biến màu teal/mustard và light/dark mode của prototype (`acnh-to-theo-o.html:11-30`).
- Không dùng hình ảnh, icon hay kiểu dáng của Nintendo (nền hồng sọc, kim chỉ hình con vật, giá vẽ...). Kim chỉ là hình tam giác.
- localStorage: key mới `acnh-to-theo-o-v2`. Đọc được `acnh-to-theo-o-v1` để chuyển đổi, không bao giờ xóa key v1.
- Ở bề rộng 360 px: không cuộn ngang.
- Commit message kết thúc bằng dòng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Không push.

## Review Focus

1. **Ảnh ít màu hơn k** (logo 2 màu): bản vẽ chỉ dùng 2 ô, các ô khác "không dùng", không lỗi. Test ở Task 4.
2. **Ảnh trong suốt hoàn toàn** (khi bật "Giữ vùng trong suốt"): lưới toàn −1, 15 ô đều không dùng, không lỗi. Test ở Task 4.
3. **Đen/trắng tuyệt đối:**
   - Trắng `#FFFFFF` phải vào ô 13 (mặc định `#E6E6E6`) ở trạng thái không cần chỉnh.
   - Đen `#000000`, khi bật ưu tiên, phải vào ô 15 (mặc định đen).
   - Khi tắt ưu tiên, đen thành màu cần chỉnh và không nằm ở ô 15.
   
   Test ở Task 4.
4. **localStorage hỏng hoặc dữ liệu lạ** (JSON sai, lưới sai độ dài, số ô ngoài khoảng): trang mở trống, không lỗi. Test ở Task 5.
5. **Xám nằm ở ô có Hue mặc định xa Hue 1:** thanh trượt phải hiện Hue gần Hue mặc định của ô, không phải Hue 1. Test ở Task 3.

---

### Task 1: Dữ liệu màu và script sinh `bang-mau.js`

**Files:**
- Create: `.gitignore`, `data/acnh-mau-thanh-truot.csv`, `data/README.md`, `tools/tao-bang-mau.js`, `bang-mau.js` (sinh ra), `tests/bang-mau.test.js`

**Interfaces:**
- Produces:
  - Hai biến toàn cục trong `bang-mau.js`, Node export `{ACNH_BANG_MAU, ACNH_MAC_DINH}`:
    - `ACNH_BANG_MAU: string`: 40.500 ký tự hex in hoa. Màu của `(h,v,b)` là `ACNH_BANG_MAU.substr(((h*15+v)*15+b)*6, 6)`.
    - `ACNH_MAC_DINH: Array<{rgb:[r,g,b], pos:{h,v,b}|null}>`, đủ 15 phần tử.
  - Lệnh: `node tools/tao-bang-mau.js` (sinh lại file và tự kiểm tra; in `OK 6750` khi thành công, thoát với mã ≠ 0 khi lỗi).

- [ ] **Step 1: Khởi tạo git và dữ liệu nguồn**

```bash
git init
printf '.superpowers/\n' > .gitignore
mkdir -p data tools tests
curl -sL "https://docs.google.com/spreadsheets/d/1l22Pwz_pg8wA1Bkan-tBUTNLrAtNmRoh3U7m2nVjgw4/export?format=csv&gid=721831729" -o data/acnh-mau-thanh-truot.csv
```

Kiểm tra: file có 6.751 dòng (một dòng tiêu đề `HUE,VIVIDNESS,BRIGHTNESS,hex,r,g,b,sample`). Dòng `1,1,1` có hex `0D0D0D`.

`data/README.md` ghi nguồn. Tác giả: u/LukasIpsum (https://www.reddit.com/user/LukasIpsum/). Bài đăng: https://www.reddit.com/r/AnimalCrossing/comments/ga0znf/acnh_custom_design_color_palette/. Bảng tính: link Google Sheets ở trên. Ghi thêm một dòng: các cột Hue, Vividness, Brightness đánh số từ 1, đếm từ trái thanh trượt.

- [ ] **Step 2: Viết test thất bại `tests/bang-mau.test.js`**

```js
const test = require('node:test'), assert = require('node:assert');
const { ACNH_BANG_MAU: T, ACNH_MAC_DINH: D } = require('../bang-mau.js');
const at = (h, v, b) => T.substr(((h * 15 + v) * 15 + b) * 6, 6);
test('bảng đủ 6750 màu', () => assert.strictEqual(T.length, 6750 * 6));
test('giá trị mẫu', () => {
  assert.strictEqual(at(0, 0, 0), '0D0D0D');
  assert.strictEqual(at(0, 14, 14), 'E60606');
  assert.strictEqual(at(8, 12, 14), '78E729');
  assert.strictEqual(at(29, 14, 14), 'E6063A');
});
test('bảng màu mặc định', () => {
  assert.strictEqual(D.length, 15);
  assert.deepStrictEqual(D[0], { rgb: [230, 40, 40], pos: { h: 0, v: 12, b: 14 } });
  assert.deepStrictEqual(D[14], { rgb: [0, 0, 0], pos: null });
  for (let i = 0; i < 14; i++) {
    const p = D[i].pos, hex = at(p.h, p.v, p.b);
    assert.deepStrictEqual(D[i].rgb, [0, 2, 4].map(k => parseInt(hex.substr(k, 2), 16)));
  }
});
```

- [ ] **Step 3: Chạy để xác nhận thất bại.** Run: `node --test tests/` → FAIL (`Cannot find module '../bang-mau.js'`).

- [ ] **Step 4: Viết `tools/tao-bang-mau.js`**

Script đọc CSV theo giá trị cột, không dựa vào thứ tự dòng, và báo lỗi nếu thiếu hoặc trùng vị trí. Sau đó ghi `bang-mau.js` theo đúng mẫu module ở Global Constraints. Đầu file ghi chú nguồn và dòng "File sinh tự động, đừng sửa tay, chạy node tools/tao-bang-mau.js".
Cuối script, `require` lại file vừa ghi (xóa cache trước) và so đủ 6.750 màu với CSV.

Bảng màu mặc định viết cứng trong script, theo spec mục 5. Ghi ở đây theo số từ 1; script trừ 1 khi ghi ra file. `rgb` của ô 1–14 lấy từ bảng tại vị trí đó; ô 15 là `[0,0,0]` với `pos:null`.

```
1:1/13/15  2:3/13/15  3:6/14/15  4:9/13/15  5:11/14/9  6:17/12/14  7:18/13/14
8:21/12/15 9:23/11/15 10:27/10/15 11:2/6/15 12:2/9/9  13:1/1/15  14:1/1/7  15:đen
```

- [ ] **Step 5: Sinh và chạy test.** Run: `node tools/tao-bang-mau.js && node --test tests/` → in `OK 6750`, rồi tất cả PASS.

- [ ] **Step 6: Commit**

```bash
git add .gitignore data tools bang-mau.js tests
git commit -m "feat: bảng màu thanh trượt thật của ACNH và bảng màu mặc định"
```

---

### Task 2: `mau.js` — mô hình màu và chọn màu

**Files:**
- Create: `mau.js`, `tests/mau.test.js`

**Interfaces:**
- Consumes: `ACNH_BANG_MAU`, `ACNH_MAC_DINH` (Task 1).
- Produces (`Mau`):
  - `rgbAt(h,v,b) → [r,g,b]`.
  - `rgb2lab(r,g,b) → [L,a,b]`: chép công thức sRGB → Lab D65 từ `acnh-to-theo-o.html:248-254`.
  - `kc(labA, labB) → number`: khoảng cách Euclid trong Lab.
  - `MAC_DINH: Array<{rgb, pos|null, lab}>`: 15 phần tử.
  - `UNG_VIEN: Array<{rgb, lab, positions: Array<{h,v,b}>}>`: các màu thanh trượt, mỗi màu một lần. `positions` được sắp tăng dần theo h, rồi v, rồi b.
  - `NGUONG_MAC_DINH = 8`.
  - `chonMau(centroids: Array<{lab, n}>, opts:{uuTien:boolean, xuatPhat?}) → Array<MauBanVe>`, trong đó `MauBanVe = {rgb, lab, positions, macDinh: number}`. `macDinh` là chỉ số ô 0–14 nếu đây là màu mặc định được dùng nguyên, ngược lại là −1. Màu đen mặc định có `positions: []`.

- [ ] **Step 1: Viết test thất bại `tests/mau.test.js`**

```js
const test = require('node:test'), assert = require('node:assert');
const Mau = require('../mau.js');
const lab = rgb => Mau.rgb2lab(...rgb);
test('rgbAt', () => assert.deepStrictEqual(Mau.rgbAt(0, 14, 14), [230, 6, 6]));
test('ứng viên bỏ trùng, giữ đủ vị trí', () => {
  assert.strictEqual(Mau.UNG_VIEN.length, 5837);
  const xam = Mau.UNG_VIEN.find(c => c.rgb.join() === '230,230,230');
  assert.strictEqual(xam.positions.length, 30);
  assert.deepStrictEqual(xam.positions[0], { h: 0, v: 0, b: 14 });
});
test('ưu tiên mặc định trong ngưỡng', () => {
  const r = Mau.chonMau([{ lab: lab([230, 40, 40]), n: 10 }], { uuTien: true });
  assert.strictEqual(r[0].macDinh, 0);
});
test('ngoài ngưỡng thì lấy màu thanh trượt gần nhất (E60606 cách đỏ mặc định 12.8)', () => {
  const r = Mau.chonMau([{ lab: lab([230, 6, 6]), n: 10 }], { uuTien: true });
  assert.strictEqual(r[0].macDinh, -1);
  assert.deepStrictEqual(r[0].rgb, [230, 6, 6]);
});
test('đen: bật ưu tiên → ô 15; tắt → màu thanh trượt 01060A', () => {
  assert.strictEqual(Mau.chonMau([{ lab: lab([0, 0, 0]), n: 5 }], { uuTien: true })[0].macDinh, 14);
  const r = Mau.chonMau([{ lab: lab([0, 0, 0]), n: 5 }], { uuTien: false });
  assert.strictEqual(r[0].macDinh, -1);
  assert.deepStrictEqual(r[0].rgb, [1, 6, 10]);
});
test('mỗi màu mặc định dùng tối đa một lần; nhóm lớn được chọn trước; bỏ màu trùng', () => {
  const r = Mau.chonMau([{ lab: lab([231, 41, 41]), n: 1 }, { lab: lab([230, 40, 40]), n: 9 }], { uuTien: true });
  assert.strictEqual(r.filter(c => c.macDinh === 0).length, 1);
  const r2 = Mau.chonMau([{ lab: lab([230, 6, 6]), n: 3 }, { lab: lab([230, 6, 6]), n: 2 }], { uuTien: false });
  assert.strictEqual(r2.length, 1);
});
```

- [ ] **Step 2: Chạy để xác nhận thất bại.** Run: `node --test tests/mau.test.js` → FAIL (`Cannot find module '../mau.js'`).

- [ ] **Step 3: Viết `mau.js`**

`chonMau` xử lý các centroid theo `n` giảm dần. Với mỗi centroid:
- **Khi `uuTien` bật:** tìm màu mặc định chưa dùng, gần nhất, với `kc ≤ NGUONG_MAC_DINH`. Nếu có thì lấy màu đó (`macDinh = i`, `positions = pos ? [pos] : []`).
- **Nếu không** (hoặc khi tắt ưu tiên): lấy ứng viên gần nhất trong `UNG_VIEN` (`macDinh = -1`).
- Bỏ kết quả trùng `rgb` với một màu đã chọn trước đó.

`xuatPhat` mặc định là `MAC_DINH`, nhận mảng cùng dạng.

- [ ] **Step 4: Chạy test.** Run: `node --test tests/` → PASS.

- [ ] **Step 5: Commit** `git add mau.js tests/mau.test.js && git commit -m "feat: mô hình màu từ bảng thật, ưu tiên màu mặc định"`

---

### Task 3: `mau.js` — xếp màu vào 15 ô

**Files:**
- Modify: `mau.js`, `tests/mau.test.js`

**Interfaces:**
- Consumes: `MauBanVe` và `MAC_DINH` (Task 2).
- Produces (`Mau`):
  - `O = {chinh:boolean, pos:{h,v,b}|null}`: một ô màu.
    - `chinh=false` nghĩa là ô giữ màu xuất phát.
    - `chinh=true` nghĩa là màu của ô là `rgbAt(pos)`.
  - `soNac(a, b) → number` = |Δh|+|Δv|+|Δb|. Thanh Hue không vòng.
  - `viTriGanNhat(positions, from:{h,v,b}|null) → {h,v,b}`: vị trí có `soNac` nhỏ nhất tới `from`. Hòa thì lấy phần tử đứng trước. Nếu `from` là null thì lấy `positions[0]`.
  - `xepO(mauBanVe: MauBanVe[], xuatPhat = MAC_DINH) → {o: O[15], oCuaMau: number[]}`. `oCuaMau[i]` là chỉ số ô (0–14) của màu thứ i.
  - `mauCuaO(o, i, xuatPhat = MAC_DINH) → [r,g,b]`.
  - `trangThaiO(o, soO) → 'khong-dung' | 'can-chinh' | 'dung-ngay'`. Thứ tự xét: `soO === 0` → `'khong-dung'`; `o.chinh` → `'can-chinh'`; còn lại → `'dung-ngay'`.

- [ ] **Step 1: Thêm test thất bại vào `tests/mau.test.js`**

```js
const m = (rgb, positions, macDinh = -1) => ({ rgb, lab: Mau.rgb2lab(...rgb), positions, macDinh });
test('màu mặc định và màu trùng màu mặc định nằm đúng ô, không cần chỉnh', () => {
  const xam = Mau.UNG_VIEN.find(c => c.rgb.join() === '230,230,230');
  const r = Mau.xepO([m([230, 40, 40], [{ h: 0, v: 12, b: 14 }], 0), m(xam.rgb, xam.positions)]);
  assert.deepStrictEqual(r.oCuaMau, [0, 12]);
  assert.ok(r.o.every(o => o.chinh === false));
});
test('màu cần chỉnh vào ô gần nhất về số nấc', () => {
  const r = Mau.xepO([m([230, 6, 6], [{ h: 0, v: 14, b: 14 }])]);
  assert.deepStrictEqual(r.oCuaMau, [0]);
  assert.deepStrictEqual(r.o[0], { chinh: true, pos: { h: 0, v: 14, b: 14 } });
});
test('xám ở ô 8 hiện Hue gần Hue mặc định của ô (Review Focus 5)', () => {
  const den = Mau.UNG_VIEN.find(c => c.rgb.join() === '13,13,13');
  assert.deepStrictEqual(Mau.viTriGanNhat(den.positions, { h: 20, v: 11, b: 14 }), { h: 20, v: 0, b: 0 });
});
test('không dùng ô 15 khi còn ô khác trống', () => {
  const ung = Mau.UNG_VIEN.filter((_, i) => i % 400 === 7).slice(0, 14).map(c => m(c.rgb, c.positions));
  assert.ok(!Mau.xepO(ung).oCuaMau.includes(14));
});
test('xếp tối ưu: tổng số nấc bằng vét cạn với 1–4 màu', () => {
  // dùng 20 bộ màu chọn theo bước cố định từ UNG_VIEN, so tổng soNac của xepO với vét cạn mọi cách đặt vào 15 ô
});
test('trangThaiO', () => {
  assert.strictEqual(Mau.trangThaiO({ chinh: true, pos: null }, 0), 'khong-dung');
  assert.strictEqual(Mau.trangThaiO({ chinh: true, pos: { h: 0, v: 0, b: 0 } }, 3), 'can-chinh');
  assert.strictEqual(Mau.trangThaiO({ chinh: false, pos: null }, 3), 'dung-ngay');
});
```

Test vét cạn:
- Chi phí của một cách đặt là tổng `soNac(viTriGanNhat(positions, xuatPhat[o].pos), xuatPhat[o].pos)`; ô 15 tính 1000.
- Bộ màu thứ j lấy `UNG_VIEN[(j*977 + t*131) % UNG_VIEN.length]` với t = 0..(1 + j%4); bỏ qua bộ nào có màu trùng màu mặc định.
- Kiểm tra: `chi phí(xepO) === min(vét cạn)`.

- [ ] **Step 2: Chạy để xác nhận thất bại.** Run: `node --test tests/mau.test.js` → FAIL (`Mau.xepO is not a function`).

- [ ] **Step 3: Viết `xepO`, `soNac`, `viTriGanNhat`, `mauCuaO`, `trangThaiO`**

`xepO` làm theo thứ tự sau:
1. Màu có `macDinh ≥ 0` vào đúng ô đó, `{chinh:false, pos: xuatPhat[i].pos}`.
2. Màu `macDinh = -1` mà `rgb` bằng `rgb` của một ô xuất phát còn trống: vào ô đó, `chinh:false`.
3. Các màu còn lại xếp vào các ô còn trống bằng **thuật toán Hungarian** trên ma trận chi phí, thêm cột/hàng giả chi phí 0 cho thành ma trận vuông.
   - Chi phí của (màu, ô) = `soNac(viTriGanNhat(positions, ô.pos), ô.pos)`.
   - Ô có `pos === null` thì chi phí là 1000.
   - Ô được gán: `{chinh:true, pos: viTriGanNhat(...)}`.
4. Các ô còn trống: `{chinh:false, pos: xuatPhat[i].pos}`.

- [ ] **Step 4: Chạy test.** Run: `node --test tests/` → PASS.

- [ ] **Step 5: Commit** `git commit -am "feat: xếp màu vào 15 ô để ít phải chỉnh nhất"` (nhớ `git add` nếu có file mới).

---

### Task 4: `xu-ly-anh.js` — từ ảnh tới bản vẽ

**Files:**
- Create: `xu-ly-anh.js`, `tests/xu-ly-anh.test.js`

**Interfaces:**
- Consumes: `Mau.rgb2lab`, `Mau.kc`, `Mau.chonMau`, `Mau.xepO` (Task 2–3).
- Produces (`XuLyAnh`):
  - `N = 32`.
  - `sampleImage(img, fit:'cover'|'contain') → Uint8ClampedArray(4096)`: chỉ chạy trên trình duyệt, chép nguyên từ `acnh-to-theo-o.html:267-280`.
  - `taoBanVe(src: Uint8ClampedArray(4096), opts:{k, dither, alpha, uuTien}, xuatPhat?) → {o: O[15], grid: Int16Array(1024)}`.
    Giá trị trong `grid` là chỉ số ô 0–14, hoặc −1 cho ô trong suốt.

- [ ] **Step 1: Viết test thất bại `tests/xu-ly-anh.test.js`**

Hàm phụ `anh(fn)` trả về `Uint8ClampedArray(4096)`, trong đó `fn(x,y)` trả `[r,g,b,a]` cho từng điểm ảnh.

```js
const opts = { k: 15, dither: false, alpha: true, uuTien: true };
const dem = (g, v) => g.filter(x => x === v).length;
test('ảnh 2 màu (Review Focus 1)', () => {
  const r = XuLyAnh.taoBanVe(anh((x) => x < 16 ? [255, 255, 255, 255] : [230, 40, 40, 255]), opts);
  assert.strictEqual(dem(r.grid, 12), 512); assert.strictEqual(dem(r.grid, 0), 512);
  assert.ok(r.o.every(o => !o.chinh));
});
test('ảnh trong suốt hoàn toàn (Review Focus 2)', () => {
  const r = XuLyAnh.taoBanVe(anh(() => [0, 0, 0, 0]), opts);
  assert.strictEqual(dem(r.grid, -1), 1024); assert.ok(r.o.every(o => !o.chinh));
});
test('đen tuyệt đối (Review Focus 3)', () => {
  const den = anh(() => [0, 0, 0, 255]);
  assert.strictEqual(dem(XuLyAnh.taoBanVe(den, opts).grid, 14), 1024);
  const r = XuLyAnh.taoBanVe(den, { ...opts, uuTien: false });
  assert.strictEqual(dem(r.grid, 14), 0); assert.ok(r.o[r.grid[0]].chinh);
});
test('đỏ tươi E60606 vào ô 1, cần chỉnh', () => {
  const r = XuLyAnh.taoBanVe(anh(() => [230, 6, 6, 255]), opts);
  assert.strictEqual(dem(r.grid, 0), 1024);
  assert.deepStrictEqual(r.o[0], { chinh: true, pos: { h: 0, v: 14, b: 14 } });
});
test('k = 4 thì tối đa 4 ô được dùng; chạy hai lần ra cùng kết quả', () => {
  const grad = anh((x, y) => [x * 8, y * 8, 128, 255]);
  const a = XuLyAnh.taoBanVe(grad, { ...opts, k: 4 }), b = XuLyAnh.taoBanVe(grad, { ...opts, k: 4 });
  assert.ok(new Set(a.grid).size <= 4); assert.deepStrictEqual(a, b);
});
```

- [ ] **Step 2: Chạy để xác nhận thất bại.** Run: `node --test tests/xu-ly-anh.test.js` → FAIL.

- [ ] **Step 3: Viết `taoBanVe`**

Chuyển `quantize` từ `acnh-to-theo-o.html:283-349`, giữ nguyên k-means++ seed 42, Lloyd 30 vòng, 3 vòng tinh chỉnh, dithering Floyd–Steinberg 0.75. Hai thay đổi:
- **Snap:** thay `snap`/`nearestACNH` bằng `Mau.chonMau(centroids.map((lab,i)=>({lab, n: số điểm ảnh của cụm i})), {uuTien, xuatPhat})`, rồi lấy lại `lab` của các màu đã chọn làm centroid cho vòng tiếp theo.
- **Kết thúc:** sau khi gán điểm ảnh, bỏ các màu không được dùng, rồi gọi `Mau.xepO(mauDaDung, xuatPhat)` và đổi chỉ số trong `grid` sang `oCuaMau`.

Bỏ bước sắp xếp theo số ô; số trên lưới giờ chính là số ô.

- [ ] **Step 4: Chạy test.** Run: `node --test tests/` → PASS.

- [ ] **Step 5: Commit** `git add xu-ly-anh.js tests/xu-ly-anh.test.js && git commit -m "feat: tạo bản vẽ với màu thật và xếp ô"`

---

### Task 5: `luu-tru.js` — đọc/ghi trạng thái v2, chuyển từ v1

**Files:**
- Create: `luu-tru.js`, `tests/luu-tru.test.js`

**Interfaces:**
- Consumes: `Mau.MAC_DINH`.
- Produces (`LuuTru`):
  - `KEY = 'acnh-to-theo-o-v2'`, `KEY_V1 = 'acnh-to-theo-o-v1'`.
  - `TrangThai = {src: Uint8ClampedArray(4096), o: O[15], grid: Int16Array(1024), done: Uint8Array(1024), settings:{k, fit, dither, alpha, uuTien}, nums, guides, nganMo}`.
  - `ghi(tt: TrangThai) → string`: JSON có `v:2`. `src` và `done` mã hóa base64 như prototype (`acnh-to-theo-o.html:357-358`).
  - `doc(raw: string|null) → TrangThai|null`. Trả null khi:
    - JSON sai;
    - `v !== 2`;
    - `grid` dài khác 1024 hoặc có giá trị ngoài −1..14;
    - `o` dài khác 15;
    - `done` dài khác 1024.
  - `chuyenV1(raw: string|null) → TrangThai|null` theo spec mục 7.5:
    - màu thứ i của v1 nằm ở ô i;
    - `chinh` = vị trí v1 khác `MAC_DINH[i].pos`;
    - các ô sau màu cuối cùng có `{chinh:false, pos: MAC_DINH[i].pos}`;
    - `settings.uuTien = true`, `nganMo = true`.

- [ ] **Step 1: Viết test thất bại `tests/luu-tru.test.js`**

```js
// ttMau: TrangThai hợp lệ dựng ở đầu file (src toàn 0, o = 15 ô {chinh:false, pos: MAC_DINH[i].pos}, grid có vài giá trị 0..14 và -1, done có vài 1)
test('ghi rồi đọc lại ra cùng trạng thái', () => assert.deepStrictEqual(LuuTru.doc(LuuTru.ghi(ttMau)), ttMau));
test('dữ liệu hỏng → null (Review Focus 4)', () => {
  for (const raw of [null, '', '{', '{"v":2}', JSON.stringify({ v: 2, grid: [1, 2], o: [] }),
    LuuTru.ghi(ttMau).replace('"grid":[', '"grid":[99,')]) assert.strictEqual(LuuTru.doc(raw), null);
});
test('chuyển từ v1', () => {
  const v1 = { src: b64(4096), pal: [{ h: 0, v: 12, b: 14 }, { h: 5, v: 5, b: 5 }], grid: Array(1024).fill(1).fill(0, 0, 10).fill(-1, 1000),
    done: b64(1024, 7), settings: { k: 15, fit: 'cover', dither: false, alpha: true }, nums: true, guides: false };
  const tt = LuuTru.chuyenV1(JSON.stringify(v1));
  assert.deepStrictEqual(tt.o[0], { chinh: false, pos: { h: 0, v: 12, b: 14 } });
  assert.deepStrictEqual(tt.o[1], { chinh: true, pos: { h: 5, v: 5, b: 5 } });
  assert.deepStrictEqual(tt.o[2], { chinh: false, pos: { h: 5, v: 13, b: 14 } });
  assert.deepStrictEqual(Array.from(tt.grid), v1.grid);
  assert.strictEqual(tt.done[7], 1); assert.strictEqual(tt.settings.uuTien, true); assert.strictEqual(tt.guides, false);
  assert.strictEqual(LuuTru.chuyenV1('{"pal":[]}'), null);
});
```

Trong test: `b64(n, on)` tạo base64 của `Uint8Array(n)`, với byte thứ `on` bằng 1 nếu có tham số `on`. Base64 trong Node làm bằng `Buffer`. `luu-tru.js` thì dùng `btoa`/`atob`, có sẵn ở cả trình duyệt và Node 20.

- [ ] **Step 2: Chạy để xác nhận thất bại.** Run: `node --test tests/luu-tru.test.js` → FAIL.
- [ ] **Step 3: Viết `luu-tru.js`.**
- [ ] **Step 4: Chạy test.** Run: `node --test tests/` → PASS.
- [ ] **Step 5: Commit** `git add luu-tru.js tests/luu-tru.test.js && git commit -m "feat: lưu trạng thái v2 và chuyển đổi từ v1"`

---

### Task 6: Trang mới — khung, lưới, hàng ô màu, công cụ kiểm tra headless

**Files:**
- Create: `index.html`, `style.css`, `app.js`, `tools/kiem-tra-trang.js`
- Modify: `acnh-to-theo-o.html` (thay bằng trang chuyển hướng)

**Interfaces:**
- Consumes: `XuLyAnh.sampleImage`, `XuLyAnh.taoBanVe`, `Mau.mauCuaO`, `Mau.trangThaiO`, và toàn bộ `LuuTru`.
- Produces:
  - **DOM ổn định mà Task 7–8 và script kiểm tra dựa vào:**
    - `#hang-mau`: chứa 16 `button.o-mau`. 15 nút có `data-o="0".."14"`, nút cuối là ô trong suốt với `data-o="-1"`. Mỗi nút có `data-trang-thai`.
    - `#tom-tat`: dòng tóm tắt.
    - `#ngan`: khung ngăn thanh trượt, Task 7 làm nội dung.
    - `#uu-tien`: checkbox.
    - Giữ nguyên các id cũ: `#file #drop #demo #k #fit #dither #alpha #apply #chart #nums #guides #resetDone #status #bar #progText #pvSrc #pvOut`.
  - **Chế độ `?demo`:** khi URL có `?demo`, trang bỏ qua localStorage (không đọc, không ghi), tự chạy ảnh mẫu, rồi đặt `document.body.dataset.kiemTra = JSON.stringify({soO: document.querySelectorAll('#hang-mau .o-mau').length, scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth})`.
  - **Script kiểm tra:** `node tools/kiem-tra-trang.js [--rong 360]`.
    - Chạy Chrome headless (`process.env.CHROME`, mặc định `C:/Program Files/Google/Chrome/Application/chrome.exe`) với `--headless=new --disable-gpu --virtual-time-budget=5000 --enable-logging=stderr --v=0 --window-size=<rong>,900 --dump-dom file:///<đường dẫn index.html>?demo`.
    - Đọc `data-kiem-tra` trong DOM. Thoát với mã ≠ 0 nếu stderr có `Uncaught`, nếu `soO !== 16`, hoặc nếu `scrollW > clientW`.
    - Thành công thì in `OK`.

- [ ] **Step 1: Viết `tools/kiem-tra-trang.js` và chạy.** Run: `node tools/kiem-tra-trang.js` → FAIL (chưa có `index.html`).

- [ ] **Step 2: Tạo `index.html` + `style.css` + `app.js` từ prototype**

Chuyển CSS và JS từ `acnh-to-theo-o.html` sang các file mới, thay phần xử lý màu và lưu trữ bằng các module ở Task 1–5. Những điểm thay đổi so với prototype:
- **Trạng thái trong `app.js`:** `S.o` thay cho `S.pal`; `S.grid` giữ chỉ số ô. Màu của ô i lấy bằng `Mau.mauCuaO(S.o[i], i)`. Số ô của mỗi ô màu đếm từ `S.grid`.
- **Hàng ô màu `#hang-mau`:**
  - Nằm ngay trên `#chart`, trong cùng khung `.board`. Xóa `.strip` và panel "Bảng màu" (`#pal`).
  - Mỗi nút hiện số ô (1–15), nền là màu của ô, và một nhãn trạng thái bằng **chữ hoặc ký hiệu**, không chỉ dựa vào màu: "Cần chỉnh", "Dùng ngay", "Không dùng, để nguyên". Nhãn đầy đủ để ở `title` và `aria-label`; nhãn ngắn trên nút do người làm chọn.
  - Ô đang chọn to hơn và có viền mustard.
- **Hành vi khi bấm ô màu:** giữ như `chooseColor` của prototype.
  - Ở chế độ Xem/Đánh dấu thì lọc lưới theo ô.
  - Ở chế độ Sửa ô thì chọn màu để tô, kể cả ô "không dùng" và ô trong suốt `-1`.
- **`#tom-tat`:** đúng chữ `Cần chỉnh {n}/15 ô · Màu nhiều ô nhất: số {s}, đổ màu này trước`. `n` đếm các ô có trạng thái `can-chinh`. Nếu chưa có bản vẽ thì để trống.
- **Công tắc `#uu-tien`:** thêm vào `.settings`, nhãn đúng chữ `Ưu tiên màu mặc định (ít phải chỉnh màu hơn)`, bật sẵn. Đổi công tắc thì xử lý như các tùy chọn khác: hỏi xác nhận nếu đã có tiến độ (`settingsChanged`).
- **Khởi động:**
  1. Đọc `LuuTru.doc(localStorage[KEY])`.
  2. Nếu null thì `LuuTru.chuyenV1(localStorage[KEY_V1])`. Nếu chuyển được thì ghi ngay sang key v2.
  3. Nếu vẫn null thì hiện trang trống.

  Mọi truy cập localStorage đều bọc trong `try/catch`.
- **`acnh-to-theo-o.html`:** thay bằng trang ngắn có `<meta http-equiv="refresh" content="0; url=index.html">` và một link tới `index.html`.

- [ ] **Step 3: Chạy kiểm tra.** Run: `node tools/kiem-tra-trang.js && node --test tests/` → `OK`, test PASS.

- [ ] **Step 4: Kiểm tra bằng mắt.** Mở `index.html` bằng Chrome và thử các việc sau:
  - Bấm "Thử với ảnh mẫu".
  - Bấm từng ô màu: lưới lọc theo ô.
  - Kéo để đánh dấu, rồi F5: tiến độ còn nguyên.
  - Ở chế độ Sửa ô, tô bằng một ô "không dùng": ô đó chuyển sang "Dùng ngay".

- [ ] **Step 5: Commit** `git add index.html style.css app.js tools/kiem-tra-trang.js acnh-to-theo-o.html && git commit -m "feat: trang mới với hàng 15 ô màu giống game"`

---

### Task 7: Ngăn thanh trượt và chỉnh màu bằng nấc

**Files:**
- Modify: `app.js`, `style.css`, `index.html`, `tools/kiem-tra-trang.js`

**Interfaces:**
- Consumes: `Mau.rgbAt`, `Mau.mauCuaO`, `Mau.trangThaiO`, cùng `#ngan` và `S.o` từ Task 6.
- Produces:
  - Trong `#ngan` có 3 `.thanh` với `data-k="h"|"v"|"b"`. Mỗi thanh có 30/15/15 `button.nac` với `data-i` từ 0, và một `.kim`.
  - Trạng thái `nganMo` được lưu.
  - Trong chế độ demo, `kiemTra` có thêm `soNac: 60` (tổng số `.nac`, khi ô 1 đang chọn và ô đó có vị trí).

- [ ] **Step 1: Mở rộng script kiểm tra.** Thêm điều kiện `soNac === 60` vào `tools/kiem-tra-trang.js`. Trong chế độ demo, sau khi tạo bản vẽ, app tự chọn ô 1. Run: `node tools/kiem-tra-trang.js` → FAIL.

- [ ] **Step 2: Làm ngăn thanh trượt** (phương án B trong spec, mục 7.4)
  - **Màu các nấc:**
    - Thanh Hue có 30 nấc với màu cố định, lấy theo thứ tự từ ảnh chụp game:
      `FE0001 FE3000 FE6501 FF9A02 FECE01 FFFF01 CDFF01 9AFF02 65FE02 30FF01 02FF01 01FE32 01FE67 02FE9C 00FFCD 01FFFF 00CCFE 009AFE 0166FD 0030FD 0200FE 2F00FE 6702FF 9900FE CD00FD FE00FE FE01CB FF009A FE0067 FE0030`.
    - Nấc thứ i của thanh Vividness là `rgbAt(h, i, b)`; nấc thứ i của thanh Brightness là `rgbAt(h, v, i)`. Trong đó `(h, v, b)` là vị trí hiện tại của ô.
  - **Kim và số:** kim hình tam giác nằm trên nấc đang chọn. Số bên phải thanh ghi dạng `9/30`, đếm từ 1.
  - **Dòng thông tin dưới thanh:** `Ô {i} · {nhãn trạng thái} · {tổng} ô, đã tô {d}`, kèm nút `Xong cả màu`/`Bỏ đánh dấu` (logic như `acnh-to-theo-o.html:576-580`).
  - **Ô chưa chỉnh:**
    - Ô có trạng thái `dung-ngay` hoặc `khong-dung` và `chinh=false`: hiện thanh theo `pos` mặc định, kèm dòng `Để nguyên màu mặc định, không cần chỉnh`.
    - Ô 15 khi `pos === null`: không hiện thanh, chỉ hiện dòng chữ đó.
    - Ô trong suốt: ẩn ngăn.
  - **Bấm một nấc:** đặt `S.o[i] = {chinh:true, pos:{…}}` với giá trị mới. Vẽ lại hàng ô màu, lưới, ngăn và bản xem trước, rồi lưu.
    Ô 15 khi `pos === null` sẽ bắt đầu từ `{h:0, v:0, b:0}` khi người dùng bấm nút `Chỉnh màu ô này`. Nút này chỉ có ở ô 15.
  - **Nút thu gọn:** chữ `Thu gọn` / `Mở thanh trượt`. Trạng thái lưu vào `nganMo`.
  - **Bỏ hẳn** 3 ô nhập số của prototype.

- [ ] **Step 3: Chạy kiểm tra.** Run: `node tools/kiem-tra-trang.js && node --test tests/` → `OK`, PASS.

- [ ] **Step 4: Kiểm tra bằng mắt.**
  - Bấm nấc Hue 5 của một ô: màu của ô, lưới và bản xem trước đổi; ô chuyển sang "Cần chỉnh"; tải lại trang thì vẫn giữ.
  - Thanh Vividness/Brightness đổi màu theo Hue.

- [ ] **Step 5: Commit** `git commit -am "feat: ngăn thanh trượt chia nấc và chỉnh màu bằng nấc"`

---

### Task 8: Chữ hướng dẫn, ghi nguồn, màn hình hẹp, CLAUDE.md

**Files:**
- Modify: `index.html`, `style.css`, `app.js`, `CLAUDE.md`

- [ ] **Step 1: Chạy kiểm tra ở màn hình hẹp.** Run: `node tools/kiem-tra-trang.js --rong 360`. Nếu FAIL vì `scrollW > clientW` thì sửa CSS ở Step 3.

- [ ] **Step 2: Chữ cố định**
  - **Panel "Cách tô trong game":** thay bằng 4 bước sau, giữ đúng nội dung:
    1. `Mở một design trống mới để hàng màu là bảng màu mặc định.`
    2. `Chỉnh từng ô có dấu "Cần chỉnh" theo thanh trượt trên trang.`
    3. `Đổ nền bằng màu chiếm nhiều ô nhất (xem dòng tóm tắt).`
    4. `Tô theo số trên lưới và đánh dấu trên trang khi xong.`
  - **Câu cũ:** bỏ "Màu hiển thị trên trang là ước lượng gần đúng…", giữ câu "Tiến độ được lưu trên trình duyệt này."
  - **Footer:** `Bảng màu thanh trượt: <a href="https://www.reddit.com/r/AnimalCrossing/comments/ga0znf/acnh_custom_design_color_palette/">u/LukasIpsum trên Reddit</a> · <a href="https://docs.google.com/spreadsheets/d/1l22Pwz_pg8wA1Bkan-tBUTNLrAtNmRoh3U7m2nVjgw4">bảng tính</a>`

- [ ] **Step 3: Màn hình hẹp**
  - Hàng ô màu tự xuống dòng; ngăn thanh trượt ngay dưới hàng, rồi tới lưới; cột bên chuyển xuống dưới.
  - Ở 360 px, nút ô màu cao ít nhất 32 px.

  Run: `node tools/kiem-tra-trang.js --rong 360 && node tools/kiem-tra-trang.js` → `OK` cả hai.

- [ ] **Step 4: Cập nhật CLAUDE.md** theo spec mục 10:
  - cấu trúc file;
  - bảng màu thật và nguồn (u/LukasIpsum);
  - kênh màu tối đa 230;
  - ô đen mặc định;
  - bảng màu mặc định;
  - cách xếp ô;
  - key v2;
  - lệnh `node tools/tao-bang-mau.js`, `node --test tests/`, `node tools/kiem-tra-trang.js`;
  - "Việc tiếp theo": bỏ mục bảng tra màu, thêm "14 bộ màu có sẵn: chọn bộ xuất phát (cần ảnh chụp)".

- [ ] **Step 5: Kiểm tra cuối và commit.**
  - Run: `node --test tests/ && node tools/kiem-tra-trang.js && node tools/kiem-tra-trang.js --rong 360` → tất cả PASS / `OK`.
  - Mở `index.html` bằng `file://` với một ảnh thật, xem chế độ sáng và tối.
  - `git commit -am "docs: hướng dẫn tô, ghi nguồn bảng màu, cập nhật CLAUDE.md"`

**Chủ dự án tự kiểm tra trong game** (spec mục 9) sau khi xong Task 8:
- So vị trí kim của ô mặc định 1–7, 11 và 12.
- Chỉnh thử 3–4 ô "Cần chỉnh" theo trang rồi so màu.
- Tô thử trọn một design nhỏ.
