// UI of the Atsumori Design Guide page. (User-facing text stays Vietnamese.)
(() => {
const N = Converter.N;
const $ = s => document.querySelector(s);
const DEMO = new URLSearchParams(location.search).has('demo');
const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
const luma = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
// Slot status → [full label, short badge]
const LABELS = {
  'needs-edit': ['Cần chỉnh', 'chỉnh'],
  'ready': ['Dùng ngay, không cần chỉnh', '✓'],
  'unused': ['Không dùng, để nguyên', '–'],
};

/* ---------- State ---------- */
const S = {
  img: null, src: null, slots: null, grid: null, done: null,
  settings: { k: 15, fit: 'cover', dither: false, alpha: true, preferPreset: true, preset: 'auto' },
  applied: null,       // settings the current drawing was made with (a pending change is not saved)
  mode: 'mark', nums: true, guides: true, drawerOpen: true,
  presetUsed: 0,       // starting preset used to make the pattern (0..13)
  presetResults: null, // results of trying all 14 presets on the last generate (not saved)
  edited: false,       // slots or cells changed by hand (regenerating loses them, so ask first)
  filter: -1,          // slot highlighted on the grid (-1: none)
  paintSlot: 0,        // slot used to repaint cells in "Sửa ô" mode (-1: transparent)
  selected: 0,         // slot shown in the palette row / slider drawer
  hover: -1,
};
const base = () => Color.PRESETS[S.presetUsed]; // starting preset in use
const colorOf = i => Color.slotColor(S.slots[i], i, base());
function cellCounts() { const t = new Array(15).fill(0); if (S.grid) for (const g of S.grid) if (g >= 0) t[g]++; return t; }

// What gets saved (also used by tools/test-frame.html to simulate a reload).
const snapshot = () => ({ src: S.src, slots: S.slots, grid: S.grid, done: S.done, settings: S.applied || S.settings,
  nums: S.nums, guides: S.guides, drawerOpen: S.drawerOpen, edited: S.edited, presetUsed: S.presetUsed });
function save() {
  if (!S.grid || DEMO) return;
  try { localStorage.setItem(Store.KEY, Store.serialize(snapshot())); } catch (e) {}
}
function load() {
  if (DEMO) return false;
  let st = null;
  try {
    st = Store.parse(localStorage.getItem(Store.KEY));
  } catch (e) { st = null; }
  if (!st) return false;
  Object.assign(S, { src: st.src, slots: st.slots, grid: st.grid, done: st.done, settings: st.settings, nums: st.nums,
    guides: st.guides, drawerOpen: st.drawerOpen, edited: st.edited, presetUsed: st.presetUsed });
  S.applied = { ...st.settings };
  const t = cellCounts(); S.selected = t.indexOf(Math.max(...t)); // B1: open the drawer on the most-used slot
  return true;
}

/* ---------- Making the pattern ---------- */
function generate() {
  if (S.img) S.src = Converter.sampleImage(S.img, S.settings.fit);
  if (!S.src) return;
  const { best, results } = Converter.pickPreset(S.src, S.settings);
  S.presetResults = results; S.presetUsed = S.settings.preset === 'auto' ? best : S.settings.preset;
  S.applied = { ...S.settings };
  const { slots, grid } = results[S.presetUsed].pattern;
  S.slots = slots; S.grid = grid; S.done = new Uint8Array(N * N); S.filter = -1; S.paintSlot = 0; S.edited = false;
  const t = cellCounts(); S.selected = t.indexOf(Math.max(...t));
  setPending(false); renderAll(); save();
}
function doneCount() { let n = 0; if (S.done) for (let i = 0; i < N * N; i++) if (S.done[i] && S.grid[i] >= 0) n++; return n; }
function settingsChanged() {
  syncSettingsUI();
  if (!S.src) return;
  if (doneCount() > 0 || S.edited || S.slots.some(s => s.doneInGame === true)) setPending(true); else generate();
}
function setPending(on) {
  $('#apply').classList.toggle('show', on);
  $('#applyHint').textContent = on ? 'Tạo lại sẽ xóa tiến độ, các ô đã sửa và dấu "đã chỉnh trong game".' : '';
}
function loadFile(file) {
  if (!file || !file.type.startsWith('image/')) { $('#status').textContent = 'Tệp này không phải ảnh. Hãy chọn tệp PNG, JPG, GIF hoặc WebP.'; return; }
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => { S.img = img; generate(); URL.revokeObjectURL(url); };
  img.onerror = () => { $('#status').textContent = 'Không đọc được ảnh này. Hãy thử một ảnh khác.'; };
  img.src = url;
}
function demoImage() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, 170); sky.addColorStop(0, '#F7B267'); sky.addColorStop(1, '#F4845F');
  x.fillStyle = sky; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#FFE8A3'; x.beginPath(); x.arc(128, 150, 52, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#3E7CB1'; x.fillRect(0, 165, 256, 91);
  x.fillStyle = '#7FB8E0'; for (let i = 0; i < 5; i++) x.fillRect(70 + i * 6, 180 + i * 14, 116 - i * 12, 5);
  x.fillStyle = '#2C7D6D'; x.beginPath(); x.moveTo(20, 256); x.quadraticCurveTo(40, 120, 120, 80); x.quadraticCurveTo(70, 160, 60, 256); x.fill();
  x.fillStyle = '#9BCB6C'; x.beginPath(); x.ellipse(205, 70, 34, 18, -0.6, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#2C7D6D'; x.lineWidth = 4; x.beginPath(); x.moveTo(180, 92); x.lineTo(232, 50); x.stroke();
  S.img = c; generate();
}

/* ---------- Drawing the grid ---------- */
const cv = $('#chart'), ctx = cv.getContext('2d'); let geo = { W: 0, L: 0, cell: 0 }, raf = 0;
function layout() {
  if (!S.grid) return;
  const W = Math.floor($('#chartWrap').clientWidth); if (!W) return;
  const L = Math.max(20, Math.round(W / 34)), cell = (W - L) / N, dpr = window.devicePixelRatio || 1;
  cv.style.height = W + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(W * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); geo = { W, L, cell }; draw();
}
const reqDraw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
function draw() {
  if (!S.grid || !geo.W) return;
  const st = getComputedStyle(document.documentElement), v = n => st.getPropertyValue(n).trim();
  const surface = v('--surface'), ink = v('--ink'), muted = v('--muted'), line = v('--line'), soft = v('--soft');
  const { W, L, cell } = geo;
  ctx.clearRect(0, 0, W, W); ctx.fillStyle = surface; ctx.fillRect(0, 0, W, W);
  const fs = Math.max(8, Math.min(12, cell * 0.42));
  ctx.font = `600 ${fs}px "Be Vietnam Pro", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const labelStep = cell >= 17 ? 1 : cell >= 10 ? 2 : 4;
  for (let i = 0; i < N; i++) {
    if (i === 0 || (i + 1) % labelStep === 0) {
      ctx.fillStyle = (i + 1) % 4 === 0 ? ink : muted;
      ctx.fillText(i + 1, L + (i + .5) * cell, L / 2); ctx.fillText(i + 1, L / 2, L + (i + .5) * cell);
    }
  }
  const pc = S.slots.map((s, i) => colorOf(i));
  const numFont = `700 ${Math.max(9, cell * 0.5)}px "Baloo 2", system-ui, sans-serif`;
  for (let i = 0; i < N * N; i++) {
    const x = L + (i % N) * cell, y = L + Math.floor(i / N) * cell, g = S.grid[i];
    if (g < 0) {
      ctx.fillStyle = soft; ctx.fillRect(x, y, cell, cell);
      ctx.fillStyle = line; ctx.fillRect(x, y, cell / 2, cell / 2); ctx.fillRect(x + cell / 2, y + cell / 2, cell / 2, cell / 2);
    } else { ctx.fillStyle = css(pc[g]); ctx.fillRect(x, y, cell + .5, cell + .5); }
    const faded = S.filter >= 0 && g !== S.filter;
    if (faded) { ctx.globalAlpha = .8; ctx.fillStyle = surface; ctx.fillRect(x, y, cell + .5, cell + .5); ctx.globalAlpha = 1; }
    if (S.done[i] && g >= 0) {
      if (!faded) { ctx.globalAlpha = .5; ctx.fillStyle = surface; ctx.fillRect(x, y, cell + .5, cell + .5); ctx.globalAlpha = 1; }
      ctx.strokeStyle = faded ? line : ink; ctx.lineWidth = Math.max(1.2, cell * 0.09); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + cell * .25, y + cell * .52); ctx.lineTo(x + cell * .43, y + cell * .7); ctx.lineTo(x + cell * .76, y + cell * .32); ctx.stroke();
    } else if (S.nums && g >= 0 && !faded && cell >= 11) {
      ctx.font = numFont; ctx.fillStyle = luma(pc[g]) > 150 ? 'rgba(20,30,25,.8)' : 'rgba(255,255,255,.92)';
      ctx.fillText(g + 1, x + cell / 2, y + cell / 2 + 1);
    }
  }
  for (let k = 0; k <= N; k++) {
    let lw = .5, col = line;
    if (k % 16 === 0) { lw = 2; col = ink; } else if (S.guides && k % 4 === 0) { lw = 1.3; col = muted; }
    ctx.strokeStyle = col; ctx.lineWidth = lw;
    const p = L + k * cell;
    ctx.beginPath(); ctx.moveTo(p, L); ctx.lineTo(p, L + N * cell); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L, p); ctx.lineTo(L + N * cell, p); ctx.stroke();
  }
  if (S.hover >= 0) {
    const x = L + (S.hover % N) * cell, y = L + Math.floor(S.hover / N) * cell;
    ctx.strokeStyle = '#F2B630'; ctx.lineWidth = 2.5; ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
  }
}

/* ---------- Grid interaction ---------- */
function cellAt(e) {
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left - geo.L, y = e.clientY - r.top - geo.L;
  const cx = Math.floor(x / geo.cell), cy = Math.floor(y / geo.cell);
  return (cx < 0 || cy < 0 || cx >= N || cy >= N) ? -1 : cy * N + cx;
}
let drag = null;
function applyCell(i) {
  if (i < 0) return;
  if (S.mode === 'mark') {
    if (S.grid[i] < 0) return;
    if (S.filter >= 0 && S.grid[i] !== S.filter) return;
    if (drag.val === null) drag.val = S.done[i] ? 0 : 1;
    S.done[i] = drag.val;
  } else if (S.mode === 'paint') {
    if (S.grid[i] !== S.paintSlot) { S.grid[i] = S.paintSlot; S.done[i] = 0; S.edited = true; }
  }
}
function statusFor(i) {
  if (i < 0) return '';
  const g = S.grid[i], pos = `Hàng ${Math.floor(i / N) + 1}, cột ${i % N + 1}`;
  return g < 0 ? `${pos}: trong suốt` : `${pos}: màu ${g + 1}${S.done[i] ? ' (đã tô)' : ''}`;
}
cv.addEventListener('pointerdown', e => {
  if (!S.grid || S.mode === 'view') return;
  const i = cellAt(e); if (i < 0) return;
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  drag = { val: null }; // set by the first cell that is actually marked/unmarked
  applyCell(i); reqDraw(); e.preventDefault();
});
cv.addEventListener('pointermove', e => {
  if (!S.grid) return;
  const i = cellAt(e);
  if (i !== S.hover) { S.hover = i; $('#status').textContent = statusFor(i); reqDraw(); }
  if (drag) { applyCell(i); reqDraw(); }
});
const endDrag = () => { if (!drag) return; drag = null; save(); renderPalette(); updateProgress(); drawPreviewOut(); };
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('pointerleave', () => { if (!drag) { S.hover = -1; reqDraw(); } });

/* ---------- Palette row ---------- */
function chooseSlot(i) {
  if (i >= 0) S.selected = i;
  if (S.mode === 'paint') S.paintSlot = i;
  else if (i >= 0) S.filter = S.filter === i ? -1 : i;
  renderPalette(); reqDraw();
}
function renderRow() {
  const el = $('#palette-row'); el.innerHTML = '';
  if (!S.grid) return;
  const t = cellCounts();
  const current = S.mode === 'paint' ? S.paintSlot : S.selected;
  S.slots.forEach((slot, i) => {
    // The row shows the colour each slot currently has in the game (following edit progress), not the target colour.
    const { fill, target } = Color.displayColor(slot, i, t[i], base()), status = Color.slotStatus(slot, t[i]);
    const doneInGame = status === 'needs-edit' && slot.doneInGame === true;
    const label = LABELS[status][0], badge = doneInGame ? '✓' : LABELS[status][1];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'slot' + (current === i ? ' selected' : '') + (S.mode !== 'paint' && S.filter >= 0 && S.filter !== i ? ' dim' : '');
    b.dataset.slot = i; b.dataset.status = status;
    if (doneInGame) b.dataset.doneInGame = '1';
    b.style.background = css(fill); b.style.color = luma(fill) > 150 ? '#1b2a24' : '#fff';
    // Not yet edited in the game: a target-colour dot sits where the badge would be; other slots keep the badge.
    b.innerHTML = `<span class="num">${i + 1}</span>` + (target
      ? `<span class="target" style="background:${css(target)}" aria-hidden="true"></span>`
      : `<span class="badge" aria-hidden="true">${badge}</span>`);
    b.title = `Ô ${i + 1}: ${label}${status === 'needs-edit' ? (doneInGame ? ' · đã chỉnh trong game' : ' · chưa chỉnh trong game') : ''}${t[i] ? ` · ${t[i]} ô` : ''}`;
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', S.mode === 'paint' ? S.paintSlot === i : S.filter === i);
    b.onclick = () => chooseSlot(i);
    el.appendChild(b);
  });
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'slot' + (S.mode === 'paint' && S.paintSlot === -1 ? ' selected' : '');
  b.dataset.slot = -1; b.dataset.status = 'transparent';
  b.title = 'Ô trong suốt'; b.setAttribute('aria-label', S.mode === 'paint' ? 'Tô ô trong suốt' : 'Ô trong suốt');
  b.setAttribute('aria-pressed', S.mode === 'paint' && S.paintSlot === -1);
  b.onclick = () => { if (S.mode === 'paint') chooseSlot(-1); };
  el.appendChild(b);
}
function renderSummary() {
  const el = $('#summary');
  if (!S.grid) { el.textContent = ''; return; }
  const t = cellCounts(), toEdit = S.slots.filter((s, i) => Color.slotStatus(s, t[i]) === 'needs-edit');
  const left = toEdit.filter(s => s.doneInGame !== true).length, n = toEdit.length;
  const edits = n === 0 ? 'Không cần chỉnh màu nào'
    : left === 0 ? 'Đã chỉnh đủ màu'
    : `Còn <b>${left}/${n}</b> ô cần chỉnh trong game`;
  const max = Math.max(...t);
  const preset = S.presetUsed > 0 ? `Chọn <b>bộ màu số ${S.presetUsed + 1}</b> trong game · ` : 'Dùng bảng màu mặc định · ';
  el.innerHTML = preset + (max > 0 ? `${edits} · Màu nhiều ô nhất: <b>số ${t.indexOf(max) + 1}</b>, đổ màu này trước` : edits);
}

/* ---------- Slider drawer (works like the in-game sliders) ---------- */
// The in-game Hue bar is a fixed rainbow (colours sampled from a game screenshot).
const HUE_BAR = 'FE0001 FE3000 FE6501 FF9A02 FECE01 FFFF01 CDFF01 9AFF02 65FE02 30FF01 02FF01 01FE32 01FE67 02FE9C 00FFCD 01FFFF 00CCFE 009AFE 0166FD 0030FD 0200FE 2F00FE 6702FF 9900FE CD00FD FE00FE FE01CB FF009A FE0067 FE0030'.split(' ').map(h => '#' + h);
const SLIDERS = [['h', 'Hue', 30], ['v', 'Vividness', 15], ['b', 'Brightness', 15]];
function stepColor(k, i, p) {
  if (k === 'h') return HUE_BAR[i];
  return css(k === 'v' ? Color.rgbAt(p.h, i, p.b) : Color.rgbAt(p.h, p.v, i));
}
function setSlot(i, slot) {
  if (slot === S.slots[i]) return;
  S.slots[i] = slot; S.edited = true;
  renderPalette(); reqDraw(); drawPreviewOut(); save();
}
const clickStep = (i, k, val) => setSlot(i, Color.setStep(S.slots[i], i, k, val, base()));
function renderDrawer() {
  const el = $('#drawer');
  const i = S.mode === 'paint' ? S.paintSlot : S.selected;
  if (!S.grid || i < 0 || i > 14) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const slot = S.slots[i], t = cellCounts(), status = Color.slotStatus(slot, t[i]);
  let d = 0; for (let j = 0; j < N * N; j++) if (S.grid[j] === i && S.done[j]) d++;
  const allDone = t[i] > 0 && d === t[i];
  let html = '';
  if (S.drawerOpen) {
    if (slot.pos) {
      html += SLIDERS.map(([k, name, n]) => {
        const v = slot.pos[k];
        const steps = Array.from({ length: n }, (_, j) =>
          `<button type="button" class="step${j === v ? ' on' : ''}" data-index="${j}" style="background:${stepColor(k, j, slot.pos)}" aria-label="${name} ${j + 1}" aria-pressed="${j === v}"></button>`).join('');
        return `<div class="slider" data-key="${k}"><span class="name">${name}</span>
          <div class="track"><span class="pointer" style="left:${(v + 0.5) / n * 100}%" aria-hidden="true"></span><div class="step-row">${steps}</div></div>
          <span class="value">${v + 1}<small>/${n}</small></span></div>`;
      }).join('');
    }
    if (!slot.custom) {
      html += `<p class="note">Để nguyên màu ban đầu, không cần chỉnh${slot.pos ? '' : ' (màu đen này không có trên thanh trượt).'}</p>`;
      if (!slot.pos) html += `<button type="button" class="link-btn" data-act="edit-black">Chỉnh màu ô này</button>`;
    } else {
      html += `<p class="note"><button type="button" class="link-btn" data-act="reset-slot">Về màu ban đầu của ô ${i + 1}</button></p>`;
    }
  }
  html += `<div class="info"><span>Ô ${i + 1} · ${LABELS[status][0]} · ${t[i]} ô, đã tô ${d}</span>
    <span class="acts">${status === 'needs-edit' ? `<button type="button" data-act="done-in-game">${slot.doneInGame === true ? 'Chưa chỉnh' : 'Đã chỉnh trong game'}</button>` : ''}
    ${t[i] ? `<button type="button" data-act="mark-all">${allDone ? 'Bỏ đánh dấu' : 'Xong cả màu'}</button>` : ''}
    <button type="button" data-act="collapse">${S.drawerOpen ? 'Thu gọn' : 'Mở thanh trượt'}</button></span></div>`;
  el.innerHTML = html;
  el.querySelectorAll('.slider').forEach(sl => sl.querySelectorAll('.step').forEach(b => {
    b.onclick = () => clickStep(i, sl.dataset.key, +b.dataset.index);
  }));
  const act = a => el.querySelector(`[data-act="${a}"]`);
  if (act('mark-all')) act('mark-all').onclick = () => {
    const val = allDone ? 0 : 1;
    for (let j = 0; j < N * N; j++) if (S.grid[j] === i) S.done[j] = val;
    save(); renderPalette(); updateProgress(); reqDraw();
  };
  if (act('done-in-game')) act('done-in-game').onclick = () => {
    // Only tracks in-game progress; not an edit of the pattern, so S.edited stays as is.
    const next = { custom: slot.custom, pos: slot.pos };
    if (slot.doneInGame !== true) next.doneInGame = true;
    S.slots[i] = next; renderPalette(); save();
  };
  act('collapse').onclick = () => { S.drawerOpen = !S.drawerOpen; save(); renderDrawer(); };
  if (act('edit-black')) act('edit-black').onclick = () => setSlot(i, { custom: true, pos: { h: 0, v: 0, b: 0 } });
  if (act('reset-slot')) act('reset-slot').onclick = () => setSlot(i, Color.baseSlot(i, base()));
}

function renderPalette() { renderRow(); renderSummary(); renderDrawer(); }

function updateProgress() {
  if (!S.grid) { $('#bar').style.width = '0'; $('#progText').textContent = '0/1024 ô'; return; }
  let total = 0; for (let i = 0; i < N * N; i++) if (S.grid[i] >= 0) total++;
  const d = doneCount();
  $('#bar').style.width = (total ? d / total * 100 : 0) + '%';
  $('#progText').textContent = `Đã tô ${d}/${total} ô`;
}
function drawPreviewSrc() {
  const c = $('#pvSrc').getContext('2d'); c.clearRect(0, 0, N, N);
  if (S.src) c.putImageData(new ImageData(new Uint8ClampedArray(S.src), N, N), 0, 0);
}
function drawPreviewOut() {
  const c = $('#pvOut').getContext('2d'); c.clearRect(0, 0, N, N);
  if (!S.grid) return;
  const im = c.createImageData(N, N), pc = S.slots.map((s, i) => colorOf(i));
  for (let i = 0; i < N * N; i++) { const g = S.grid[i]; if (g < 0) continue; const p = pc[g]; im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255; }
  c.putImageData(im, 0, 0);
}
function setMode(m) {
  S.mode = m;
  if (m === 'paint') { S.filter = -1; if (S.selected >= 0) S.paintSlot = S.selected; } // in "Sửa ô" the row picks the paint colour; it no longer filters the grid
  document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  cv.style.touchAction = m === 'view' ? 'pan-y pinch-zoom' : 'none';
  cv.style.cursor = m === 'view' ? 'default' : 'crosshair';
  renderPalette();
}
// Starting-preset select, with each preset's edit count once all 14 were tried (S.presetResults).
function renderPresetSelect() {
  const sel = $('#preset'), res = S.presetResults;
  const edits = p => res ? ` · chỉnh ${res[p].editCount} ô` : '';
  let html = `<option value="auto">Tự chọn (ít phải chỉnh nhất)</option>`;
  for (let p = 0; p < 14; p++) html += `<option value="${p}">Bộ ${p + 1}${p === 0 ? ' (mặc định)' : ''}${edits(p)}</option>`;
  sel.innerHTML = html;
  sel.value = String(S.settings.preset);
}
function syncSettingsUI() {
  $('#k').value = S.settings.k; $('#kOut').textContent = S.settings.k;
  renderPresetSelect();
  $('#fit').value = S.settings.fit;
  const noOriginal = !!S.src && !S.img; // after a reload only the 32×32 sample is kept
  $('#fit').disabled = noOriginal; $('#fit').title = noOriginal ? 'Chọn lại ảnh để đổi khung' : ''; $('#dither').checked = S.settings.dither; $('#alpha').checked = S.settings.alpha;
  $('#prefer-preset').checked = S.settings.preferPreset;
  $('#nums').checked = S.nums; $('#guides').checked = S.guides;
}
function renderAll() {
  const has = !!S.grid;
  $('#empty').hidden = has; cv.hidden = !has;
  syncSettingsUI(); drawPreviewSrc(); drawPreviewOut(); updateProgress(); setMode(S.mode); layout();
}

/* ---------- Events ---------- */
$('#file').addEventListener('change', e => loadFile(e.target.files[0]));
const drop = $('#drop');
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => loadFile(e.dataTransfer.files[0]));
window.addEventListener('paste', e => {
  const it = [...(e.clipboardData?.items || [])].find(x => x.type.startsWith('image/'));
  if (it) loadFile(it.getAsFile());
});
$('#demo').onclick = demoImage;
$('#upload').onclick = () => $('#file').click();
$('#k').addEventListener('input', e => { $('#kOut').textContent = e.target.value; });
$('#k').addEventListener('change', e => { S.settings.k = +e.target.value; settingsChanged(); });
$('#fit').addEventListener('change', e => { S.settings.fit = e.target.value; settingsChanged(); });
$('#dither').addEventListener('change', e => { S.settings.dither = e.target.checked; settingsChanged(); });
$('#alpha').addEventListener('change', e => { S.settings.alpha = e.target.checked; settingsChanged(); });
$('#preset').addEventListener('change', e => { const v = e.target.value; S.settings.preset = v === 'auto' ? 'auto' : +v; settingsChanged(); });
$('#prefer-preset').addEventListener('change', e => { S.settings.preferPreset = e.target.checked; settingsChanged(); });
$('#apply').onclick = generate;
$('#nums').addEventListener('change', e => { S.nums = e.target.checked; save(); reqDraw(); });
$('#guides').addEventListener('change', e => { S.guides = e.target.checked; save(); reqDraw(); });
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
$('#resetDone').onclick = () => { if (!S.grid) return; S.done.fill(0); save(); renderPalette(); updateProgress(); reqDraw(); setPending(false); };
new ResizeObserver(() => layout()).observe($('#chartWrap'));
if (document.fonts) document.fonts.ready.then(reqDraw);

if (load()) {
  // Per-preset edit counts are not saved; recompute them for the preset select only (the restored drawing is untouched).
  if (S.src) S.presetResults = Converter.pickPreset(S.src, S.settings).results;
}
renderAll();

if (DEMO) {
  window.__state = S; // read by tools/test-frame.html when running interaction scenarios
  window.__snapshot = snapshot;
  demoImage();
  S.selected = 0; renderPalette();
  // WCAG contrast of an element's text against the first opaque background behind it.
  const rgbOf = s => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const contrastOf = el => {
    if (!el) return null;
    let bg = null;
    for (let e = el; e; e = e.parentElement) { const c = rgbOf(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c.length < 4 || c[3] > 0.9)) { bg = c; break; } }
    const fg = rgbOf(getComputedStyle(el).color), a = lum(fg), b = lum(bg || [255, 255, 255]);
    return Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 100) / 100;
  };
  // offsetTop ignores the lift transform on the selected slot
  const rowTops = [...document.querySelectorAll('#palette-row .slot')].map(b => b.offsetTop);
  document.body.dataset.check = JSON.stringify({
    contrast: {
      summary: contrastOf(document.getElementById('summary')), info: contrastOf(document.querySelector('#drawer .info')),
      note: contrastOf(document.querySelector('#drawer .note')), drawerAction: contrastOf(document.querySelector('#drawer .acts button')),
      demoPill: contrastOf(document.getElementById('demo')), activeMode: contrastOf(document.querySelector('.seg button[aria-pressed="true"]')),
      hint: contrastOf(document.querySelector('.guide .hint')), logo: contrastOf(document.querySelector('.logo')),
      status: contrastOf(document.getElementById('status')),
    },
    intro: (document.getElementById('intro') || {}).textContent || '',
    paletteOneRow: new Set(rowTops).size === 1,
    uploadIsButton: document.querySelector('.pill-brown').tagName === 'BUTTON',
    introBelowLogo: document.querySelector('.logo').getBoundingClientRect().bottom <= document.getElementById('intro').getBoundingClientRect().top,
    slotCount: document.querySelectorAll('#palette-row .slot').length,
    stepCount: document.querySelectorAll('#drawer .step').length,
    bg: getComputedStyle(document.body).backgroundColor,
    rowAboveGrid: document.getElementById('palette-row').getBoundingClientRect().bottom <= document.getElementById('chart').getBoundingClientRect().top,
    scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
  });
}
})();
