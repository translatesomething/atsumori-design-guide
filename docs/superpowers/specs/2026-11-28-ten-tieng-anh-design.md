# Đổi tên code sang tiếng Anh

Quy mô: đổi tên, không đổi chức năng. Chủ dự án yêu cầu để chuẩn hóa vì repo công khai.

## Giữ tiếng Việt
- Chữ trên giao diện.
- CLAUDE.md và tài liệu trong `docs/`. Tài liệu cũ giữ nguyên tên cũ như ghi chép lịch sử.
- **Định dạng lưu trữ:** key `acnh-to-theo-o-v2` / `-v1` và tên trường trong JSON đã lưu (`o`, `chinh`, `daChinhGame`, `settings.uuTien`, `settings.bo`, `nganMo`, `daSua`, `boDung`).
  `store.js` chuyển giữa tên lưu trữ và tên tiếng Anh trong bộ nhớ, nên người đang dùng không mất tiến độ.
- `acnh-to-theo-o.html`: trang chuyển hướng, giữ để link cũ vẫn chạy.

## Đổi sang tiếng Anh (Claude quyết: cả chú thích trong code)
| Cũ | Mới |
|---|---|
| `bang-mau.js` (`ACNH_BANG_MAU`, `ACNH_BO_MAU`, `ACNH_MAC_DINH`) | `palette-data.js` (`ACNH_SLIDER_COLORS`, `ACNH_PRESETS`, `ACNH_DEFAULT_PALETTE`) |
| `mau.js` (`Mau`) | `color.js` (`Color`) |
| `xu-ly-anh.js` (`XuLyAnh`) | `converter.js` (`Converter`) |
| `luu-tru.js` (`LuuTru`) | `store.js` (`Store`) |
| `data/acnh-mau-thanh-truot.csv`, `data/bo-mau-co-san.json` | `data/acnh-slider-colors.csv`, `data/presets.json` |
| `tools/tao-bang-mau.js` | `tools/build-palette.js` |
| `tools/kiem-tra-trang.js` (`--rong`, `--tuong-tac`) | `tools/check-page.js` (`--width`, `--interact`) |
| `tools/khung-kiem-tra.html` | `tools/test-frame.html` |
| `tests/bang-mau`, `mau`, `xu-ly-anh`, `luu-tru` `.test.js` | `tests/palette-data`, `color`, `converter`, `store` `.test.js` |

### API
- **`Color`**:
  - `kc` → `labDist`; `BO_MAU` → `PRESETS`; `MAC_DINH` → `DEFAULT`; `UNG_VIEN` → `CANDIDATES`; `NGUONG_MAC_DINH` → `SNAP_THRESHOLD`.
  - `chonMau(centroids, {uuTien, xuatPhat})` → `pickColors(centroids, {preferPreset, base})`.
  - `soNac` → `stepDistance`; `viTriGanNhat` → `nearestPosition`.
  - `xepO(colors, base)` → `assignSlots(colors, base)`, trả về `{slots, slotOfColor}`.
  - `mauCuaO` → `slotColor`; `trangThaiO` → `slotStatus`, với giá trị `'needs-edit' | 'ready' | 'unused'`.
  - `oMacDinh` → `baseSlot`; `datNac` → `setStep`; `mauHienThiO` → `displayColor`, trả về `{fill, target}`.
  - Màu bản vẽ: `{rgb, lab, positions, presetSlot}`.
  - Ô màu: `{custom, pos, doneInGame?}`.
- **`Converter`**:
  - `taoBanVe(src, {k, dither, alpha, uuTien}, xuatPhat)` → `makePattern(src, {k, dither, alpha, preferPreset}, base)`, trả về `{slots, grid, error}`.
  - `chonBo` → `pickPreset`, trả về `{best, results: [{preset, editCount, totalSteps, error, pattern}]}`.
- **`Store`**: `ghi` → `serialize`; `doc` → `parse`; `chuyenV1` → `migrateV1`. Trạng thái trong bộ nhớ:
  - `{src, slots, grid, done, settings:{k, fit, dither, alpha, preferPreset, preset}, nums, guides, drawerOpen, edited, presetUsed}`.

### DOM / CSS
- **id:**
  - `hang-mau` → `palette-row`; `tom-tat` → `summary`; `ngan` → `drawer`;
  - `uu-tien` → `prefer-preset`; `bo-mau` → `preset`; `huong-dan` → `guide`.
- **data:** `data-trang-thai` → `data-status`; `data-da-chinh` → `data-done-in-game`; `data-act` dùng tên tiếng Anh.
- **Hook kiểm tra:** `data-kiem-tra` → `data-check`; `window.__trangThai` → `window.__state`.
- **Class và biến CSS:** đổi sang tiếng Anh theo cùng ý nghĩa.
