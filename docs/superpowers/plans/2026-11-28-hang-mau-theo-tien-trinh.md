# Hàng ô màu theo tiến trình — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hàng ô màu trên trang hiện đúng màu mà game đang có. Ô "cần chỉnh" hiện màu mặc định kèm chấm màu đích cho tới khi người dùng bấm "Đã chỉnh trong game".

**Architecture:**
- Thêm trường tùy chọn `daChinhGame` vào ô màu: chỉ ghi khi là `true`, nên các chỗ đang dùng dạng `{chinh, pos}` không đổi.
- Logic chọn màu hiển thị là hàm thuần trong `mau.js`.
- `app.js` dùng hàm đó cho hàng ô màu, ngăn thanh trượt và dòng tóm tắt.

**Tech Stack:** JS thuần, `node:test`, Chrome headless (`tools/kiem-tra-trang.js`).

**Spec:** `docs/superpowers/specs/2026-11-28-hang-mau-theo-tien-trinh-design.md` (dựa trên `2026-11-28-man-hinh-to-giong-game-design.md`).

## Global Constraints
- Giữ mọi ràng buộc trong CLAUDE.md: không build, không module, chạy được ở `file://`, chữ tiếng Việt.
- Key lưu trữ vẫn là `acnh-to-theo-o-v2`. Dữ liệu cũ không có `daChinhGame` thì coi là chưa chỉnh.
- Chữ cố định:
  - nút `Đã chỉnh trong game` / `Chưa chỉnh`;
  - tóm tắt `Còn {x}/{n} ô cần chỉnh trong game`, hoặc `Đã chỉnh đủ màu` (x = 0, n > 0), hoặc `Không cần chỉnh màu nào` (n = 0);
  - phần sau giữ nguyên: ` · Màu nhiều ô nhất: số {s}, đổ màu này trước`.

## Review Focus
1. **Đổi nấc ở một ô đã đánh dấu:** ô phải quay về "chưa chỉnh" và hiện lại màu mặc định kèm chấm. Test ở Task 1 (`datNac` không mang theo `daChinhGame`) và kịch bản ở Task 2.
2. **Ô "không dùng" đã bị sửa thanh trượt:** hàng màu hiện màu mặc định. Test ở Task 1.
3. **Ô 15 (đen, `pos: null`) ở trạng thái "cần chỉnh" sau khi bấm "Chỉnh màu ô này":** nền là `#000000`, chấm là màu đích. Test ở Task 1.
4. **Dữ liệu lưu có `daChinhGame` không phải boolean:** `doc` coi là `false`, không trả về null. Test ở Task 1.
5. **Tạo lại bản vẽ:** mọi ô quay về chưa đánh dấu. `xepO` không sinh `daChinhGame`, nên test `xepO` hiện có đã phủ trường hợp này.

---

### Task 1: Logic — màu hiển thị và lưu `daChinhGame`

**Files:** Modify `mau.js`, `luu-tru.js`, `tests/mau.test.js`, `tests/luu-tru.test.js`

**Interfaces:**
- Produces:
  - `Mau.mauHienThiO(o, i, soO, xuatPhat = MAC_DINH) → {nen:[r,g,b], dich:[r,g,b]|null}`:
    - `trangThaiO = 'can-chinh'` và chưa có `o.daChinhGame`: `nen` là màu xuất phát của ô i, `dich` là `mauCuaO(o, i)`;
    - `'can-chinh'` và `o.daChinhGame === true`: `nen` là `mauCuaO(o, i)`, `dich` là `null`;
    - còn lại: `nen` là màu xuất phát, `dich` là `null`.
  - `LuuTru.doc` giữ `daChinhGame: true` trên ô khi dữ liệu lưu có đúng `true`; các trường hợp khác không có trường này.

- [ ] **Step 1: Test thất bại**
  - `mau.test.js`: `mauHienThiO` với 4 ca:
    - cần chỉnh chưa đánh dấu (ô 1, pos `{0,14,14}`, soO 5) → `{nen:[230,40,40], dich:[230,6,6]}`;
    - cùng ô đó có `daChinhGame:true` → `{nen:[230,6,6], dich:null}`;
    - không dùng nhưng `chinh:true` (soO 0) → `{nen:[230,40,40], dich:null}`;
    - ô 15 `{chinh:true,pos:{0,0,0}}`, soO 3 → `{nen:[0,0,0], dich:[13,13,13]}`.

    Thêm test `datNac` trên ô `{chinh:true,pos:{0,14,14},daChinhGame:true}` đổi `h` sang 3 → kết quả không có `daChinhGame`.
  - `luu-tru.test.js`:
    - `ttMau.o[3]` thêm `daChinhGame: true` (round-trip giữ nguyên);
    - thêm test: dữ liệu ghi bằng `ghi(ttMau)` nhưng đổi `"daChinhGame":true` thành `"daChinhGame":"x"` → `doc` vẫn trả về trạng thái, và `o[3]` không có `daChinhGame`.
- [ ] **Step 2:** `node --test tests/` → FAIL (`mauHienThiO is not a function`, round-trip mất `daChinhGame`).
- [ ] **Step 3:** Cài đặt. `datNac` vốn đã trả về object mới `{chinh, pos}`, không cần sửa.
- [ ] **Step 4:** `node --test tests/` → PASS.
- [ ] **Step 5:** Commit `feat: màu hiển thị ô theo tiến trình chỉnh trong game`.

### Task 2: Giao diện — hàng ô màu, ngăn, tóm tắt

**Files:** Modify `app.js`, `style.css`, `tools/khung-kiem-tra.html`, `CLAUDE.md`

**Interfaces:**
- Consumes: `Mau.mauHienThiO`, `Mau.trangThaiO` (Task 1).
- Produces:
  - Mỗi nút ô màu có `data-da-chinh="1"` khi đã đánh dấu.
  - Nếu có chấm màu đích thì nút chứa `<span class="dich" style="background:rgb(...)">`.
  - Nút trong ngăn có `data-act="da-chinh-game"`.

- [ ] **Step 1: Kịch bản thất bại** trong `chayKichBan`, đặt trước `doi-tuy-chon-giu-chinh-sua`:
  - `cho-o-can-chinh-hien-mau-mac-dinh`: tìm ô `j` đầu tiên có `data-trang-thai="can-chinh"`. Nền nút bằng `rgb()` của `Mau.MAC_DINH[j].rgb` (lấy qua `w.Mau`) và nút có `.dich`.
  - `bam-da-chinh-game`:
    - bấm ô `j` rồi bấm `[data-act="da-chinh-game"]` → `S.o[j].daChinhGame === true`, nút ô `j` không còn `.dich`, `data-da-chinh="1"`;
    - bấm nút đó lần nữa (giờ là "Chưa chỉnh") → `daChinhGame` falsy.
  - `doi-nac-bo-da-chinh`: đánh dấu lại ô `j`, bấm một nấc Hue khác nấc hiện tại → `S.o[j].daChinhGame` falsy.
  - `tom-tat-dem-con-lai`: `#tom-tat` bắt đầu bằng `Còn `.

  Run `node tools/kiem-tra-trang.js --tuong-tac` → FAIL.
- [ ] **Step 2: Cài đặt `app.js`**
  - **`renderRow`:** nền nút = `mauHienThiO(...).nen`; có `dich` thì thêm `span.dich`; nhãn ngắn của ô cần chỉnh đã đánh dấu là `✓`. `title` ghi thêm `· đã chỉnh trong game` hoặc `· chưa chỉnh trong game`.
  - **`renderDrawer`:** với ô `can-chinh`, thêm nút `Đã chỉnh trong game` (hoặc `Chưa chỉnh` khi đã đánh dấu) vào `.acts`. Bấm thì bật/tắt `daChinhGame`, render lại và lưu. Chỉ đổi cờ này thì không đặt `S.daSua`.
  - **`renderSummary`:** theo chữ ở Global Constraints.
  - **`style.css`:** `.o-mau .dich`: chấm tròn 14 px ở giữa nút, viền trắng 2 px, đổ bóng nhẹ. Số ô dời lên trên chấm, hoặc người làm tự chọn cách để số vẫn đọc được.
- [ ] **Step 3:** `node --test tests/ && node tools/kiem-tra-trang.js --tuong-tac && node tools/kiem-tra-trang.js && node tools/kiem-tra-trang.js --rong 360` → tất cả OK. Chụp màn hình headless để xem hàng màu.
- [ ] **Step 4:** CLAUDE.md: mục Tính năng UI thêm một dòng về `daChinhGame` và nút "Đã chỉnh trong game". Commit `feat: hàng ô màu đi theo tiến trình chỉnh màu trong game`, rồi push `origin main`.
