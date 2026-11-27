// Generates palette-data.js from data/acnh-slider-colors.csv and data/presets.json, then verifies it.
// Run: node tools/build-palette.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const CSV = path.join(ROOT, 'data', 'acnh-slider-colors.csv');
const OUT = path.join(ROOT, 'palette-data.js');
const NH = 30, NV = 15, NB = 15, TOTAL = NH * NV * NB;

// The 14 in-game presets (1-based slider positions; null = pure black, not reachable with the sliders).
// Preset 1 is the default palette of a new blank design.
const PRESETS_1 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'presets.json'), 'utf8'));
// The default palette as measured separately earlier — used to cross-check preset 1.
const DEFAULT_MEASURED = [
  [1, 13, 15], [3, 13, 15], [6, 14, 15], [9, 13, 15], [11, 14, 9], [17, 12, 14], [18, 13, 14],
  [21, 12, 15], [23, 11, 15], [27, 10, 15], [2, 6, 15], [2, 9, 9], [1, 1, 15], [1, 1, 7], null,
];

function fail(msg) { console.error('ERROR: ' + msg); process.exit(1); }

function readCsv() {
  const lines = fs.readFileSync(CSV, 'utf8').trim().split(/\r?\n/);
  const head = lines[0].split(',');
  const col = n => { const i = head.indexOf(n); if (i < 0) fail('missing column ' + n); return i; };
  const cH = col('HUE'), cV = col('VIVIDNESS'), cB = col('BRIGHTNESS'), cHex = col('hex');
  const hex = new Array(TOTAL).fill(null);
  for (const line of lines.slice(1)) {
    const f = line.split(',');
    const h = +f[cH] - 1, v = +f[cV] - 1, b = +f[cB] - 1, x = (f[cHex] || '').trim().toUpperCase();
    if (!(h >= 0 && h < NH && v >= 0 && v < NV && b >= 0 && b < NB)) fail('bad position: ' + line);
    if (!/^[0-9A-F]{6}$/.test(x)) fail('bad hex: ' + line);
    const i = (h * NV + v) * NB + b;
    if (hex[i] !== null) fail('duplicate position: ' + line);
    hex[i] = x;
  }
  const missing = hex.indexOf(null);
  if (missing >= 0) fail('missing position at index ' + missing);
  return hex;
}

const hex = readCsv();
const toRgb = x => [0, 2, 4].map(k => parseInt(x.substr(k, 2), 16));
const presetSlot = p => {
  if (!p) return { rgb: [0, 0, 0], pos: null };
  if (!(p[0] >= 1 && p[0] <= NH && p[1] >= 1 && p[1] <= NV && p[2] >= 1 && p[2] <= NB)) fail('bad preset position: ' + JSON.stringify(p));
  const pos = { h: p[0] - 1, v: p[1] - 1, b: p[2] - 1 };
  return { rgb: toRgb(hex[(pos.h * NV + pos.v) * NB + pos.b]), pos };
};
if (PRESETS_1.length !== 14 || PRESETS_1.some(p => p.length !== 15)) fail('need 14 presets × 15 slots');
const presets = PRESETS_1.map(p => p.map(presetSlot));
if (JSON.stringify(presets[0]) !== JSON.stringify(DEFAULT_MEASURED.map(presetSlot))) fail('preset 1 does not match the measured default palette');

const chunks = [];
for (let h = 0; h < NH; h++) chunks.push(JSON.stringify(hex.slice(h * NV * NB, (h + 1) * NV * NB).join('')));
const src = `// Generated file, do not edit by hand: run node tools/build-palette.js
// ACNH slider colours: u/LukasIpsum (Reddit), see data/README.md.
// ACNH_SLIDER_COLORS: 6750 hex codes back to back, ordered Hue → Vividness → Brightness (0-based);
// the colour of (h,v,b) starts at character ((h*15+v)*15+b)*6. Each line below is one Hue.
const ACNH_SLIDER_COLORS =
  ${chunks.join(' +\n  ')};
// The 14 in-game presets (preset 1 = the row right below the palette in use); pos = null: pure black, not on the sliders.
const ACNH_PRESETS = [
  ${presets.map(p => JSON.stringify(p)).join(',\n  ')},
];
// The default palette of a new blank design = preset 1.
const ACNH_DEFAULT_PALETTE = ACNH_PRESETS[0];
if (typeof module !== 'undefined') module.exports = { ACNH_SLIDER_COLORS, ACNH_PRESETS, ACNH_DEFAULT_PALETTE };
`;
fs.writeFileSync(OUT, src);

// Self-check: read the file back and compare with the CSV.
delete require.cache[require.resolve(OUT)];
const { ACNH_SLIDER_COLORS, ACNH_DEFAULT_PALETTE } = require(OUT);
if (ACNH_SLIDER_COLORS.length !== TOTAL * 6) fail('wrong table length');
for (let i = 0; i < TOTAL; i++) if (ACNH_SLIDER_COLORS.substr(i * 6, 6) !== hex[i]) fail('mismatch at index ' + i);
if (ACNH_DEFAULT_PALETTE.length !== 15) fail('default palette must have 15 slots');
console.log('OK ' + TOTAL);
