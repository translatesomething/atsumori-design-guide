// Giao diện trang "Tô theo ô".
(() => {
const N = XuLyAnh.N;
const $ = s => document.querySelector(s);
const DEMO = new URLSearchParams(location.search).has('demo');
const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
const luma = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
const NHAN = {
  'can-chinh': ['Cần chỉnh', 'chỉnh'],
  'dung-ngay': ['Dùng ngay, không cần chỉnh', '✓'],
  'khong-dung': ['Không dùng, để nguyên', '–'],
};

/* ---------- Trạng thái ---------- */
const S = {
  img: null, src: null, o: null, grid: null, done: null,
  settings: { k: 15, fit: 'cover', dither: false, alpha: true, uuTien: true, bo: 'auto' },
  mode: 'mark', nums: true, guides: true, nganMo: true,
  boDung: 0,    // bộ màu xuất phát đã dùng để tạo bản vẽ (0..13)
  dsBo: null,   // kết quả thử 14 bộ của lần tạo gần nhất (không lưu)
  daSua: false, // đã sửa ô màu hoặc ô lưới bằng tay (tạo lại sẽ mất, nên phải hỏi trước)
  hi: -1,    // ô đang lọc trên lưới (-1: không lọc)
  sel: 0,    // ô dùng để tô ở chế độ Sửa ô (-1: trong suốt)
  chon: 0,   // ô đang xem ở hàng màu / ngăn thanh trượt
  hover: -1,
};
const XP = () => Mau.BO_MAU[S.boDung]; // bộ màu xuất phát đang dùng
const mauO = i => Mau.mauCuaO(S.o[i], i, XP());
function demO() { const t = new Array(15).fill(0); if (S.grid) for (const g of S.grid) if (g >= 0) t[g]++; return t; }

function save() {
  if (!S.grid || DEMO) return;
  try {
    localStorage.setItem(LuuTru.KEY, LuuTru.ghi({ src: S.src, o: S.o, grid: S.grid, done: S.done,
      settings: S.settings, nums: S.nums, guides: S.guides, nganMo: S.nganMo, daSua: S.daSua, boDung: S.boDung }));
  } catch (e) {}
}
function load() {
  if (DEMO) return false;
  let tt = null;
  try {
    tt = LuuTru.doc(localStorage.getItem(LuuTru.KEY));
    if (!tt) { tt = LuuTru.chuyenV1(localStorage.getItem(LuuTru.KEY_V1)); if (tt) localStorage.setItem(LuuTru.KEY, LuuTru.ghi(tt)); }
  } catch (e) { tt = null; }
  if (!tt) return false;
  Object.assign(S, { src: tt.src, o: tt.o, grid: tt.grid, done: tt.done, settings: tt.settings, nums: tt.nums, guides: tt.guides, nganMo: tt.nganMo, daSua: tt.daSua, boDung: tt.boDung });
  return true;
}

/* ---------- Tạo bản vẽ ---------- */
function generate() {
  if (S.img) S.src = XuLyAnh.sampleImage(S.img, S.settings.fit);
  if (!S.src) return;
  const { tot, ds } = XuLyAnh.chonBo(S.src, S.settings);
  S.dsBo = ds; S.boDung = S.settings.bo === 'auto' ? tot : S.settings.bo;
  const { o, grid } = ds[S.boDung].banVe;
  S.o = o; S.grid = grid; S.done = new Uint8Array(N * N); S.hi = -1; S.sel = 0; S.daSua = false;
  const t = demO(); S.chon = t.indexOf(Math.max(...t));
  setPending(false); renderAll(); save();
}
function doneCount() { let n = 0; if (S.done) for (let i = 0; i < N * N; i++) if (S.done[i] && S.grid[i] >= 0) n++; return n; }
let lastFit = 'cover';
function settingsChanged() {
  syncSettingsUI();
  if (!S.src) return;
  if (S.settings.fit !== lastFit && !S.img) $('#applyHint').textContent = 'Chọn lại ảnh để đổi khung.';
  if (doneCount() > 0 || S.daSua || S.o.some(o => o.daChinhGame === true)) setPending(true); else generate();
}
function setPending(on) {
  $('#apply').classList.toggle('show', on);
  $('#applyHint').textContent = on ? 'Tạo lại sẽ xóa tiến độ, các ô đã sửa và dấu "đã chỉnh trong game".' : '';
}
function loadFile(file) {
  if (!file || !file.type.startsWith('image/')) { $('#status').textContent = 'Tệp này không phải ảnh. Hãy chọn tệp PNG, JPG, GIF hoặc WebP.'; return; }
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => { S.img = img; lastFit = S.settings.fit; generate(); URL.revokeObjectURL(url); };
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
  S.img = c; lastFit = S.settings.fit; generate();
}

/* ---------- Vẽ lưới ---------- */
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
  const step = cell >= 17 ? 1 : cell >= 10 ? 2 : 4;
  for (let i = 0; i < N; i++) {
    if (i === 0 || (i + 1) % step === 0) {
      ctx.fillStyle = (i + 1) % 4 === 0 ? ink : muted;
      ctx.fillText(i + 1, L + (i + .5) * cell, L / 2); ctx.fillText(i + 1, L / 2, L + (i + .5) * cell);
    }
  }
  const pc = S.o.map((o, i) => mauO(i));
  const numFont = `700 ${Math.max(9, cell * 0.5)}px "Baloo 2", system-ui, sans-serif`;
  for (let i = 0; i < N * N; i++) {
    const x = L + (i % N) * cell, y = L + Math.floor(i / N) * cell, g = S.grid[i];
    if (g < 0) {
      ctx.fillStyle = soft; ctx.fillRect(x, y, cell, cell);
      ctx.fillStyle = line; ctx.fillRect(x, y, cell / 2, cell / 2); ctx.fillRect(x + cell / 2, y + cell / 2, cell / 2, cell / 2);
    } else { ctx.fillStyle = css(pc[g]); ctx.fillRect(x, y, cell + .5, cell + .5); }
    const faded = S.hi >= 0 && g !== S.hi;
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

/* ---------- Tương tác trên lưới ---------- */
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
    if (S.hi >= 0 && S.grid[i] !== S.hi) return;
    S.done[i] = drag.val;
  } else if (S.mode === 'paint') {
    if (S.grid[i] !== S.sel) { S.grid[i] = S.sel; S.done[i] = 0; S.daSua = true; }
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
  cv.setPointerCapture(e.pointerId);
  drag = { val: S.done[i] ? 0 : 1 };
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

/* ---------- Hàng ô màu ---------- */
function chooseColor(i) {
  if (i >= 0) S.chon = i;
  if (S.mode === 'paint') S.sel = i;
  else if (i >= 0) S.hi = S.hi === i ? -1 : i;
  renderPalette(); reqDraw();
}
function renderRow() {
  const el = $('#hang-mau'); el.innerHTML = '';
  if (!S.grid) return;
  const t = demO();
  const dangChon = S.mode === 'paint' ? S.sel : S.chon;
  S.o.forEach((o, i) => {
    // Hàng ô màu hiện màu ô đang có trong game (theo tiến trình chỉnh), không phải màu đích.
    const { nen, dich } = Mau.mauHienThiO(o, i, t[i], XP()), tt = Mau.trangThaiO(o, t[i]);
    const daChinh = tt === 'can-chinh' && o.daChinhGame === true;
    const dai = NHAN[tt][0], ngan = daChinh ? '✓' : NHAN[tt][1];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'o-mau' + (dangChon === i ? ' chon' : '') + (S.mode !== 'paint' && S.hi >= 0 && S.hi !== i ? ' mo' : '');
    b.dataset.o = i; b.dataset.trangThai = tt;
    if (daChinh) b.dataset.daChinh = '1';
    b.style.background = css(nen); b.style.color = luma(nen) > 150 ? '#1b2a24' : '#fff';
    // Ô chưa chỉnh: chấm màu đích thay cho nhãn chữ (đứng đúng chỗ nhãn); các ô khác giữ nhãn.
    b.innerHTML = `<span class="so">${i + 1}</span>` + (dich
      ? `<span class="dich" style="background:${css(dich)}" aria-hidden="true"></span>`
      : `<span class="nhan" aria-hidden="true">${ngan}</span>`);
    b.title = `Ô ${i + 1}: ${dai}${tt === 'can-chinh' ? (daChinh ? ' · đã chỉnh trong game' : ' · chưa chỉnh trong game') : ''}${t[i] ? ` · ${t[i]} ô` : ''}`;
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', S.mode === 'paint' ? S.sel === i : S.hi === i);
    b.onclick = () => chooseColor(i);
    el.appendChild(b);
  });
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'o-mau' + (S.mode === 'paint' && S.sel === -1 ? ' chon' : '');
  b.dataset.o = -1; b.dataset.trangThai = 'trong-suot';
  b.title = 'Ô trong suốt'; b.setAttribute('aria-label', S.mode === 'paint' ? 'Tô ô trong suốt' : 'Ô trong suốt');
  b.setAttribute('aria-pressed', S.mode === 'paint' && S.sel === -1);
  b.onclick = () => { if (S.mode === 'paint') chooseColor(-1); };
  el.appendChild(b);
}
function renderSummary() {
  const el = $('#tom-tat');
  if (!S.grid) { el.textContent = ''; return; }
  const t = demO(), can = S.o.filter((o, i) => Mau.trangThaiO(o, t[i]) === 'can-chinh');
  const con = can.filter(o => o.daChinhGame !== true).length, n = can.length;
  const dau = n === 0 ? 'Không cần chỉnh màu nào'
    : con === 0 ? 'Đã chỉnh đủ màu'
    : `Còn <b>${con}/${n}</b> ô cần chỉnh trong game`;
  const max = Math.max(...t);
  const bo = S.boDung > 0 ? `Chọn <b>bộ màu số ${S.boDung + 1}</b> trong game · ` : 'Dùng bảng màu mặc định · ';
  el.innerHTML = bo + (max > 0 ? `${dau} · Màu nhiều ô nhất: <b>số ${t.indexOf(max) + 1}</b>, đổ màu này trước` : dau);
}
/* ---------- Ngăn thanh trượt (giống cách thanh trượt trong game hoạt động) ---------- */
// Thanh Hue trong game là cầu vồng cố định (màu lấy từ ảnh chụp game).
const HUE_BAR = 'FE0001 FE3000 FE6501 FF9A02 FECE01 FFFF01 CDFF01 9AFF02 65FE02 30FF01 02FF01 01FE32 01FE67 02FE9C 00FFCD 01FFFF 00CCFE 009AFE 0166FD 0030FD 0200FE 2F00FE 6702FF 9900FE CD00FD FE00FE FE01CB FF009A FE0067 FE0030'.split(' ').map(h => '#' + h);
const THANH = [['h', 'Hue', 30], ['v', 'Vividness', 15], ['b', 'Brightness', 15]];
function mauNac(k, i, p) {
  if (k === 'h') return HUE_BAR[i];
  return css(k === 'v' ? Mau.rgbAt(p.h, i, p.b) : Mau.rgbAt(p.h, p.v, i));
}
function datO(oi, o) {
  if (o === S.o[oi]) return;
  S.o[oi] = o; S.daSua = true;
  renderPalette(); reqDraw(); drawPreviewOut(); save();
}
const chinhNac = (oi, k, val) => datO(oi, Mau.datNac(S.o[oi], oi, k, val, XP()));
function renderDrawer() {
  const el = $('#ngan');
  const i = S.chon;
  if (!S.grid || i < 0 || i > 14) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const o = S.o[i], t = demO(), tt = Mau.trangThaiO(o, t[i]);
  let d = 0; for (let j = 0; j < N * N; j++) if (S.grid[j] === i && S.done[j]) d++;
  const xong = t[i] > 0 && d === t[i];
  let html = '';
  if (S.nganMo) {
    if (o.pos) {
      html += THANH.map(([k, ten, n]) => {
        const v = o.pos[k];
        const nacs = Array.from({ length: n }, (_, j) =>
          `<button type="button" class="nac${j === v ? ' on' : ''}" data-i="${j}" style="background:${mauNac(k, j, o.pos)}" aria-label="${ten} ${j + 1}" aria-pressed="${j === v}"></button>`).join('');
        return `<div class="thanh" data-k="${k}"><span class="ten">${ten}</span>
          <div class="ray"><span class="kim" style="left:${(v + 0.5) / n * 100}%" aria-hidden="true"></span><div class="nacs">${nacs}</div></div>
          <span class="so">${v + 1}<small>/${n}</small></span></div>`;
      }).join('');
    }
    if (!o.chinh) {
      html += `<p class="ghi-chu">Để nguyên màu ban đầu, không cần chỉnh${o.pos ? '' : ' (màu đen này không có trên thanh trượt).'}</p>`;
      if (!o.pos) html += `<button type="button" class="linkbtn" data-act="chinh-den">Chỉnh màu ô này</button>`;
    } else {
      html += `<p class="ghi-chu"><button type="button" class="linkbtn" data-act="ve-mac-dinh">Về màu ban đầu của ô ${i + 1}</button></p>`;
    }
  }
  html += `<div class="thong-tin"><span>Ô ${i + 1} · ${NHAN[tt][0]} · ${t[i]} ô, đã tô ${d}</span>
    <span class="acts">${tt === 'can-chinh' ? `<button type="button" data-act="da-chinh-game">${o.daChinhGame === true ? 'Chưa chỉnh' : 'Đã chỉnh trong game'}</button>` : ''}
    ${t[i] ? `<button type="button" data-act="xong">${xong ? 'Bỏ đánh dấu' : 'Xong cả màu'}</button>` : ''}
    <button type="button" data-act="gon">${S.nganMo ? 'Thu gọn' : 'Mở thanh trượt'}</button></span></div>`;
  el.innerHTML = html;
  el.querySelectorAll('.thanh').forEach(th => th.querySelectorAll('.nac').forEach(b => {
    b.onclick = () => chinhNac(i, th.dataset.k, +b.dataset.i);
  }));
  const act = a => el.querySelector(`[data-act="${a}"]`);
  if (act('xong')) act('xong').onclick = () => {
    const val = xong ? 0 : 1;
    for (let j = 0; j < N * N; j++) if (S.grid[j] === i) S.done[j] = val;
    save(); renderPalette(); updateProgress(); reqDraw();
  };
  if (act('da-chinh-game')) act('da-chinh-game').onclick = () => {
    // Chỉ đánh dấu tiến trình trong game, không phải chỉnh sửa bản vẽ nên không đặt S.daSua.
    const moi = { chinh: o.chinh, pos: o.pos };
    if (o.daChinhGame !== true) moi.daChinhGame = true;
    S.o[i] = moi; renderPalette(); save();
  };
  act('gon').onclick = () => { S.nganMo = !S.nganMo; save(); renderDrawer(); };
  if (act('chinh-den')) act('chinh-den').onclick = () => datO(i, { chinh: true, pos: { h: 0, v: 0, b: 0 } });
  if (act('ve-mac-dinh')) act('ve-mac-dinh').onclick = () => datO(i, Mau.oMacDinh(i, XP()));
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
  const im = c.createImageData(N, N), pc = S.o.map((o, i) => mauO(i));
  for (let i = 0; i < N * N; i++) { const g = S.grid[i]; if (g < 0) continue; const p = pc[g]; im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255; }
  c.putImageData(im, 0, 0);
}
function setMode(m) {
  S.mode = m;
  if (m === 'paint') S.hi = -1; // ở Sửa ô, hàng màu dùng để chọn màu tô, không còn lọc lưới
  document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  cv.style.touchAction = m === 'view' ? 'pan-y pinch-zoom' : 'none';
  cv.style.cursor = m === 'view' ? 'default' : 'crosshair';
  renderPalette();
}
// Ô chọn bộ màu xuất phát: kèm số ô cần chỉnh của từng bộ khi đã thử (S.dsBo).
function renderBoMau() {
  const sel = $('#bo-mau'), ds = S.dsBo;
  const so = b => ds ? ` · chỉnh ${ds[b].soCanChinh} ô` : '';
  let html = `<option value="auto">Tự chọn (ít phải chỉnh nhất)</option>`;
  for (let b = 0; b < 14; b++) html += `<option value="${b}">Bộ ${b + 1}${b === 0 ? ' (mặc định)' : ''}${so(b)}</option>`;
  sel.innerHTML = html;
  sel.value = String(S.settings.bo);
}
function syncSettingsUI() {
  $('#k').value = S.settings.k; $('#kOut').textContent = S.settings.k;
  renderBoMau();
  $('#fit').value = S.settings.fit; $('#dither').checked = S.settings.dither; $('#alpha').checked = S.settings.alpha;
  $('#uu-tien').checked = S.settings.uuTien;
  $('#nums').checked = S.nums; $('#guides').checked = S.guides;
}
function renderAll() {
  const has = !!S.grid;
  $('#empty').hidden = has; cv.hidden = !has;
  syncSettingsUI(); drawPreviewSrc(); drawPreviewOut(); updateProgress(); setMode(S.mode); layout();
}

/* ---------- Sự kiện ---------- */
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
$('#k').addEventListener('input', e => { $('#kOut').textContent = e.target.value; });
$('#k').addEventListener('change', e => { S.settings.k = +e.target.value; settingsChanged(); });
$('#fit').addEventListener('change', e => { S.settings.fit = e.target.value; settingsChanged(); });
$('#dither').addEventListener('change', e => { S.settings.dither = e.target.checked; settingsChanged(); });
$('#alpha').addEventListener('change', e => { S.settings.alpha = e.target.checked; settingsChanged(); });
$('#bo-mau').addEventListener('change', e => { const v = e.target.value; S.settings.bo = v === 'auto' ? 'auto' : +v; settingsChanged(); });
$('#uu-tien').addEventListener('change', e => { S.settings.uuTien = e.target.checked; settingsChanged(); });
$('#apply').onclick = () => { lastFit = S.settings.fit; generate(); };
$('#nums').addEventListener('change', e => { S.nums = e.target.checked; save(); reqDraw(); });
$('#guides').addEventListener('change', e => { S.guides = e.target.checked; save(); reqDraw(); });
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
$('#resetDone').onclick = () => { if (!S.grid) return; S.done.fill(0); save(); renderPalette(); updateProgress(); reqDraw(); setPending(false); };
new ResizeObserver(() => layout()).observe($('#chartWrap'));
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', reqDraw);
if (document.fonts) document.fonts.ready.then(reqDraw);

if (load()) lastFit = S.settings.fit;
renderAll();

if (DEMO) {
  window.__trangThai = S; // cho tools/khung-kiem-tra.html đọc trạng thái khi chạy kịch bản
  demoImage();
  S.chon = 0; renderPalette();
  document.body.dataset.kiemTra = JSON.stringify({
    soO: document.querySelectorAll('#hang-mau .o-mau').length,
    soNac: document.querySelectorAll('#ngan .nac').length,
    nen: getComputedStyle(document.body).backgroundColor,
    hangTrenLuoi: document.getElementById('hang-mau').getBoundingClientRect().bottom <= document.getElementById('chart').getBoundingClientRect().top,
    scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
  });
}
})();
