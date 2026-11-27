# Chọn bộ màu xuất phát — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang thử 14 bộ màu có sẵn làm điểm xuất phát, tự chọn bộ phải chỉnh ít ô nhất (đổi tay được), và mọi chỗ hiển thị đều tính theo bộ đó.

**Architecture:**
- Dữ liệu 14 bộ nằm trong `data/bo-mau-co-san.json`. Script `tools/tao-bang-mau.js` sinh `ACNH_BO_MAU` vào `bang-mau.js`.
- `XuLyAnh.chonBo` gọi `taoBanVe` với từng bộ và giữ lại cả kết quả, để `app.js` dùng luôn mà không phải tính lại.
- `app.js` dùng `XP()` (bộ đang dùng) thay cho mặc định ngầm `MAC_DINH`.

**Tech Stack:** JS thuần, `node:test`, Chrome headless.

**Spec:** `docs/superpowers/specs/2026-11-28-chon-bo-mau-xuat-phat-design.md`.

## Global Constraints
- Giữ mọi ràng buộc trong CLAUDE.md: không build, không module, chạy được ở `file://`, chữ tiếng Việt.
- Chỉ số bộ trong code đánh từ 0 (0..13); trên giao diện ghi từ 1 ("Bộ 1".."Bộ 14").
- Chữ cố định:
  - Option: `Tự chọn (ít phải chỉnh nhất)`, `Bộ 1 (mặc định)`, `Bộ N`. Khi đã có số liệu thì thêm ` · chỉnh {x} ô`.
  - Nhãn tùy chọn: `Bộ màu xuất phát`.
  - Tiền tố tóm tắt: `Chọn bộ màu số {N} trong game · ` khi N > 1; `Dùng bảng màu mặc định · ` khi N = 1.
  - Hướng dẫn bước 1: `Mở một design trống mới. Nếu dòng tóm tắt ghi "Chọn bộ màu số N", vào danh sách bộ màu và chọn hàng thứ N (không tính hàng trên cùng là bảng màu đang dùng).`
- Dữ liệu cũ không có `boDung` thì coi là `0`; không có `settings.bo` thì coi là `'auto'`.

## Review Focus
1. **Bản vẽ cũ tải lại** (không có `boDung`): hiện y như trước với bộ 1, không bị tính lại. Test `luu-tru` ở Task 2.
2. **Ảnh toàn màu có sẵn trong bộ 1** (đỏ `E62828`): chọn bộ 1 (index 0), vì hòa thì lấy bộ có số nhỏ hơn. Test ở Task 2.
3. **Ảnh toàn màu chỉ bộ 14 có** (`C8C8C8`): bộ 14 có 0 ô cần chỉnh. Test ở Task 2.
4. **Chọn tay một bộ khi đã có tiến độ:** hỏi xác nhận như các tùy chọn khác, không tạo lại ngay. Kịch bản ở Task 3.
5. **Thời gian:** thử đủ 14 bộ không làm trang treo; trong Node, `chonBo` với ảnh 32×32 chạy dưới 3 giây. Test ở Task 2.

---

### Task 1: Dữ liệu 14 bộ màu

**Files:** Create `data/bo-mau-co-san.json`. Modify `tools/tao-bang-mau.js`, `bang-mau.js` (sinh ra), `data/README.md`, `tests/bang-mau.test.js`.

**Interfaces:**
- Produces: `ACNH_BO_MAU: Array<Array<{rgb:[r,g,b], pos:{h,v,b}|null}>>` (14 × 15), export trong `bang-mau.js` cạnh `ACNH_MAC_DINH`.

- [ ] **Step 1: Test thất bại**, thêm vào `tests/bang-mau.test.js`:
  - `ACNH_BO_MAU.length === 14` và mỗi bộ có 15 ô;
  - `deepStrictEqual(ACNH_BO_MAU[0], ACNH_MAC_DINH)`;
  - `ACNH_BO_MAU[13][2]` có `pos` `{h:0,v:0,b:12}`, `rgb` `[200,200,200]`;
  - `ACNH_BO_MAU[1][14]` là `{rgb:[0,0,0], pos:null}`;
  - mỗi ô có `pos` thì `rgb` khớp với bảng tại vị trí đó.
- [ ] **Step 2:** `node --test tests/` → FAIL.
- [ ] **Step 3: Viết `data/bo-mau-co-san.json`**
  - Đây là các vị trí thanh trượt (đánh số từ 1) đã khớp được từ ảnh chụp (scratchpad `bo-mau.json`).
  - Ô là `null` khi màu đo được có mọi kênh ≤ 5, tức đen tuyệt đối: ô 15 của bộ 1, 2, 12 và 14.
  - `tao-bang-mau.js` đọc file này, sinh `ACNH_BO_MAU`, và lấy `ACNH_MAC_DINH = ACNH_BO_MAU[0]`. Bỏ hằng `MAC_DINH_1`, rồi tự kiểm tra rằng bộ 1 vẫn khớp với bảng mặc định cũ.
  - `data/README.md` ghi thêm: nguồn là ảnh chụp game của chủ dự án; bộ 1 là hàng ngay dưới bảng màu đang dùng.
- [ ] **Step 4:** `node tools/tao-bang-mau.js && node --test tests/` → in `OK 6750`, tất cả PASS.
- [ ] **Step 5:** Commit `feat: dữ liệu 14 bộ màu có sẵn của game`.

### Task 2: Logic chọn bộ và lưu trạng thái

**Files:** Modify `mau.js`, `xu-ly-anh.js`, `luu-tru.js`, `tests/mau.test.js`, `tests/xu-ly-anh.test.js`, `tests/luu-tru.test.js`.

**Interfaces:**
- Consumes: `ACNH_BO_MAU` (Task 1).
- Produces:
  - `Mau.BO_MAU`: 14 bộ, mỗi ô `{rgb, pos, lab}`. `Mau.MAC_DINH === Mau.BO_MAU[0]`.
  - `XuLyAnh.chonBo(src, opts) → {tot: number, ds: Array<{bo, soCanChinh, tongNac, banVe:{o, grid}}>}`.
    - `soCanChinh` là số ô có `chinh`.
    - `tongNac` là tổng `soNac(o.pos, BO_MAU[bo][i].pos)` qua các ô có `chinh`. Nếu `pos` xuất phát là `null` thì cộng 1000.
    - Bộ tốt nhất: `soCanChinh` nhỏ nhất, rồi `tongNac`, rồi `bo`.
  - `LuuTru.TrangThai`:
    - thêm `boDung` (số 0..13, mặc định 0);
    - `settings.bo` là `'auto'` hoặc số 0..13, mặc định `'auto'`;
    - `ghi`/`doc` giữ hai trường này;
    - giá trị không hợp lệ thì dùng mặc định;
    - `chuyenV1` cho ra `boDung: 0`, `bo: 'auto'`.

- [ ] **Step 1: Test thất bại**
  - `mau.test.js`: `Mau.BO_MAU.length === 14`; `Mau.BO_MAU[0] === Mau.MAC_DINH`.
  - `xu-ly-anh.test.js`:
    - `chonBo(anh(() => [230,40,40,255]), opts)`: `tot === 0` và `ds[0].soCanChinh === 0`;
    - `chonBo(anh(() => [200,200,200,255]), opts)`: `ds[13].soCanChinh === 0`, và `ds[tot].soCanChinh === 0`;
    - với ảnh gradient: `ds.length === 14`, chạy dưới 3000 ms, và `ds[tot]` bằng phần tử nhỏ nhất theo thứ tự (soCanChinh, tongNac, bo).
  - `luu-tru.test.js`:
    - `ttMau` thêm `boDung: 5` và `settings.bo: 5`, round-trip phải giữ nguyên;
    - dữ liệu thiếu `boDung` thì `doc` cho ra `boDung === 0` và `settings.bo === 'auto'`;
    - `boDung: 99` thì cho ra 0;
    - `chuyenV1` cho ra `boDung === 0`.
- [ ] **Step 2:** `node --test tests/` → FAIL.
- [ ] **Step 3:** Cài đặt.
- [ ] **Step 4:** `node --test tests/` → PASS.
- [ ] **Step 5:** Commit `feat: chọn bộ màu xuất phát phải chỉnh ít ô nhất`.

### Task 3: Giao diện

**Files:** Modify `index.html`, `app.js`, `tools/khung-kiem-tra.html`, `CLAUDE.md`.

**Interfaces:**
- Consumes: `XuLyAnh.chonBo`, `Mau.BO_MAU`, `LuuTru` (Task 2).
- Produces: `<select id="bo-mau">` với option `value="auto"` và `value="0".."13"`.

- [ ] **Step 1: Kịch bản thất bại**, đặt ở đầu `chayKichBan`:
  - `tom-tat-co-bo-mau`: chữ trong `#tom-tat` bắt đầu bằng `Chọn bộ màu số ` hoặc `Dùng bảng màu mặc định`.
  - `option-co-so-o`: option `value="0"` có chữ `chỉnh`.
  - `chon-bo-thu-cong`: đặt `#bo-mau` = `13` rồi phát sự kiện `change` → `S.boDung === 13` (lúc này chưa có tiến độ nên tạo lại ngay).
  - Sau đó đặt `#bo-mau` = `0`, phát `change`, bấm ô 1 (`data-o="0"`) để các kịch bản cũ chạy trên bộ 1 như trước.
  - `doi-bo-khi-co-tien-do-thi-hoi`: đặt ở cuối, trước `doi-tuy-chon-giu-chinh-sua`. Đánh dấu một ô lưới bằng cách đặt thẳng `S.done[i]=1` với một ô có màu, đổi `#bo-mau` = `5` → `#apply` có class `show` và `S.boDung === 0`. Sau đó bấm `#apply` để dọn.

  Run `node tools/kiem-tra-trang.js --tuong-tac` → FAIL.
- [ ] **Step 2: Cài đặt**
  - `index.html`: thêm hàng `Bộ màu xuất phát` (select) sau "Khung ảnh"; sửa bước 1 hướng dẫn theo Global Constraints.
  - `app.js`:
    - **`XP()`** = `Mau.BO_MAU[S.boDung]`. Truyền nó vào mọi lời gọi `mauCuaO`, `trangThaiO` (không cần), `mauHienThiO`, `datNac`, `oMacDinh`, và vào phần vẽ.
    - **`generate()`:** gọi `chonBo`. Bộ dùng là `tot` nếu `settings.bo === 'auto'`, ngược lại là `settings.bo`. Lấy `banVe` của bộ đó. Giữ `S.dsBo = ds` để ghi số ô vào option; dữ liệu này không lưu.
    - **Lưu/đọc** thêm `boDung`.
    - **Đổi select:** `settings.bo` → `settingsChanged()`.
    - **`renderSummary`:** thêm tiền tố.
    - **Ngăn thanh trượt:** "màu mặc định" đổi thành "màu ban đầu", cả nút "Về màu ban đầu của ô N".
- [ ] **Step 3:** `node --test tests/ && node tools/kiem-tra-trang.js --tuong-tac && node tools/kiem-tra-trang.js && node tools/kiem-tra-trang.js --rong 360` → tất cả OK. Chụp màn hình để xem.
- [ ] **Step 4:**
  - CLAUDE.md: cập nhật mô hình màu (14 bộ, `boDung`) và việc tiếp theo (bỏ mục 14 bộ; thêm mẹo "ô 13 là nền sẵn").
  - Commit `feat: tùy chọn bộ màu xuất phát, tự chọn bộ ít phải chỉnh nhất`.
  - Review cuối, rồi push.
