// Sinh bang-mau.js từ data/acnh-mau-thanh-truot.csv rồi tự kiểm tra lại.
// Chạy: node tools/tao-bang-mau.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const CSV = path.join(ROOT, 'data', 'acnh-mau-thanh-truot.csv');
const OUT = path.join(ROOT, 'bang-mau.js');
const NH = 30, NV = 15, NB = 15, TOTAL = NH * NV * NB;

// Bảng màu mặc định khi mở design trống mới (spec mục 5), số từ 1; null = không có trên thanh trượt.
const MAC_DINH_1 = [
  [1, 13, 15], [3, 13, 15], [6, 14, 15], [9, 13, 15], [11, 14, 9], [17, 12, 14], [18, 13, 14],
  [21, 12, 15], [23, 11, 15], [27, 10, 15], [2, 6, 15], [2, 9, 9], [1, 1, 15], [1, 1, 7], null,
];

function fail(msg) { console.error('LỖI: ' + msg); process.exit(1); }

function docCSV() {
  const lines = fs.readFileSync(CSV, 'utf8').trim().split(/\r?\n/);
  const head = lines[0].split(',');
  const col = n => { const i = head.indexOf(n); if (i < 0) fail('thiếu cột ' + n); return i; };
  const cH = col('HUE'), cV = col('VIVIDNESS'), cB = col('BRIGHTNESS'), cHex = col('hex');
  const hex = new Array(TOTAL).fill(null);
  for (const line of lines.slice(1)) {
    const f = line.split(',');
    const h = +f[cH] - 1, v = +f[cV] - 1, b = +f[cB] - 1, x = (f[cHex] || '').trim().toUpperCase();
    if (!(h >= 0 && h < NH && v >= 0 && v < NV && b >= 0 && b < NB)) fail('vị trí sai: ' + line);
    if (!/^[0-9A-F]{6}$/.test(x)) fail('hex sai: ' + line);
    const i = (h * NV + v) * NB + b;
    if (hex[i] !== null) fail('trùng vị trí: ' + line);
    hex[i] = x;
  }
  const thieu = hex.indexOf(null);
  if (thieu >= 0) fail('thiếu vị trí chỉ số ' + thieu);
  return hex;
}

const hex = docCSV();
const toRgb = x => [0, 2, 4].map(k => parseInt(x.substr(k, 2), 16));
const macDinh = MAC_DINH_1.map(p => {
  if (!p) return { rgb: [0, 0, 0], pos: null };
  const pos = { h: p[0] - 1, v: p[1] - 1, b: p[2] - 1 };
  return { rgb: toRgb(hex[(pos.h * NV + pos.v) * NB + pos.b]), pos };
});

const chunks = [];
for (let h = 0; h < NH; h++) chunks.push(JSON.stringify(hex.slice(h * NV * NB, (h + 1) * NV * NB).join('')));
const src = `// File sinh tự động, đừng sửa tay, chạy node tools/tao-bang-mau.js
// Bảng màu thanh trượt ACNH: u/LukasIpsum (Reddit), xem data/README.md.
// ACNH_BANG_MAU: 6750 mã hex nối liền, thứ tự Hue → Vividness → Brightness (đánh số từ 0);
// màu của (h,v,b) nằm ở ký tự ((h*15+v)*15+b)*6. Mỗi dòng dưới đây là một Hue.
const ACNH_BANG_MAU =
  ${chunks.join(' +\n  ')};
// Bảng màu mặc định khi mở design trống mới; pos = null: không có trên thanh trượt (đen tuyệt đối).
const ACNH_MAC_DINH = ${JSON.stringify(macDinh)};
if (typeof module !== 'undefined') module.exports = { ACNH_BANG_MAU, ACNH_MAC_DINH };
`;
fs.writeFileSync(OUT, src);

// Tự kiểm tra: đọc lại file vừa ghi và so với CSV.
delete require.cache[require.resolve(OUT)];
const { ACNH_BANG_MAU, ACNH_MAC_DINH } = require(OUT);
if (ACNH_BANG_MAU.length !== TOTAL * 6) fail('độ dài bảng sai');
for (let i = 0; i < TOTAL; i++) if (ACNH_BANG_MAU.substr(i * 6, 6) !== hex[i]) fail('lệch ở chỉ số ' + i);
if (ACNH_MAC_DINH.length !== 15) fail('bảng mặc định phải có 15 ô');
console.log('OK ' + TOTAL);
