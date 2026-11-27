# Atsumori Design Guide

Turn any image into a **32×32 custom design** for *Animal Crossing: New Horizons*, then **redraw it by hand in the game**, square by square. No QR code, no Nintendo Switch Online or NookLink, no modded console.

**Try it:** https://translatesomething.github.io/atsumori-design-guide/

![Atsumori Design Guide](docs/images/screenshot.png)

*The interface is in Vietnamese; the code and this README are in English.*

## Why another design tool?

Tools like acpatterns.com or the GameWith QR maker export **QR codes**. Scanning one needs Nintendo Switch Online plus the NookLink app, and the QR format only holds the 159-colour New Leaf palette. This tool takes a different route:

- **No QR codes.** It tells you which palette colour goes in every square, and you draw it yourself.
- **The game's full colour range.** Colours come from all 6,750 slider positions (about 5,800 distinct colours), using measured in-game values rather than an approximate formula.
- **As little colour editing as possible.**
  - It tries all **14 built-in palettes** and suggests the one that needs the fewest slots changed.
  - It then places colours in the slots that need the fewest slider steps.

## How to use

1. Open the page and click **Tải ảnh lên** (upload), or drag/paste an image. **Thử với ảnh mẫu** loads a sample.
2. Read the summary line, e.g. *"Chọn bộ màu số 6 trong game · Còn 10/10 ô cần chỉnh"*. It means "pick built-in palette 6 · 10 of 10 slots still need editing".
3. In the game, open a new blank design and pick that built-in palette. Count rows below the top row, which is the palette in use.
4. In the page's palette row, **a slot with a small dot in its corner needs editing**. The dot shows the target colour.
   - Click the slot to see three sliders with the same number of steps as in the game.
   - Match them in the game, then click **Đã chỉnh trong game** ("done in game").
5. Fill the background with the most-used colour, then paint by the numbers on the grid. Use **Đánh dấu** (mark) mode to tick off finished squares.

Progress is saved in your browser.

### Options

| Option (UI label) | What it does |
|---|---|
| Số màu | 2–15 colours. Fewer colours are easier to draw. |
| Khung ảnh | Crop to a square, or fit the whole image. |
| Bộ màu xuất phát | Starting palette: pick automatically (fewest edits) or choose one of the 14. Each option shows how many slots it needs edited. |
| Ưu tiên màu có sẵn của bộ | Reuse a palette colour when it is close enough. Fewer edits, slightly less faithful colours. |
| Hòa trộn điểm màu | Dithering: smoother result, harder to draw. |
| Giữ vùng trong suốt | Keep transparent parts of a PNG as transparent squares. |

## Colour data

- **Slider colours (6,750 positions):** measured and shared by [u/LukasIpsum](https://www.reddit.com/user/LukasIpsum/) ([Reddit post](https://www.reddit.com/r/AnimalCrossing/comments/ga0znf/acnh_custom_design_color_palette/), [spreadsheet](https://docs.google.com/spreadsheets/d/1l22Pwz_pg8wA1Bkan-tBUTNLrAtNmRoh3U7m2nVjgw4)). Checked against in-game screenshots: 30 sampled colours match within ±2.
- **14 built-in palettes:** sampled from in-game screenshots. A few very saturated yellows/oranges may be slightly off because of image compression.

See [`data/README.md`](data/README.md) for details.

## Running locally

There is nothing to install and no build step: clone the repo and **open `index.html` in a browser**.

The checks need Node.js 20+; the page checks also need Chrome:

```bash
node --test tests/                    # unit tests (colour model, converter, storage)
node tools/check-page.js              # load the page in headless Chrome and check it
node tools/check-page.js --width 360  # same at phone width
node tools/check-page.js --interact   # click-through scenarios
node tools/check-page.js --reload     # save, reload, check the restored page
node tools/build-palette.js           # regenerate palette-data.js from data/
```

### Project layout

| File | Purpose |
|---|---|
| `index.html`, `style.css`, `app.js` | User interface |
| `color.js` | ACNH colour model: picking colours, assigning them to the 15 slots |
| `converter.js` | Image → 32×32 pattern, trying the 14 built-in palettes |
| `store.js` | Saving/loading progress (localStorage) |
| `palette-data.js` | Colour data, generated from `data/` |
| `tools/`, `tests/` | Data generator and checks |

Plain HTML/CSS/JavaScript loaded with classic `<script>` tags, so it also runs from `file://`.
Project notes and design documents ([`CLAUDE.md`](CLAUDE.md), [`docs/`](docs/)) are in Vietnamese.

## License

The code is released under the [MIT License](LICENSE). The slider colour data is the work of u/LukasIpsum and is credited above.

## Disclaimer

This is a fan project, not affiliated with or endorsed by Nintendo. *Animal Crossing* is a trademark of Nintendo. No game assets are used.
