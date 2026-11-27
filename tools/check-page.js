// Opens index.html?demo in headless Chrome (through tools/test-frame.html), reads the DOM and checks the page works.
// Run: node tools/check-page.js [--width 360] [--interact]
'use strict';
const { spawnSync } = require('child_process'), path = require('path'), url = require('url');

const args = process.argv.slice(2), iWidth = args.indexOf('--width');
const width = iWidth >= 0 ? +args[iWidth + 1] : 1280;
const interact = args.includes('--interact'), reload = args.includes('--reload');
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// Load through a frame of exactly `width` (headless Chrome won't shrink its window below ~500 px).
const page = url.pathToFileURL(path.join(__dirname, 'test-frame.html')).href + '?width=' + width + (interact ? '&interact=1' : '') + (reload ? '&reload=1' : '');

const r = spawnSync(chrome, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--virtual-time-budget=5000', '--allow-file-access-from-files',
  '--enable-logging=stderr', '--v=0', `--window-size=${Math.max(width, 800) + 40},1000`, '--dump-dom', page,
], { encoding: 'utf8', timeout: 60000 });

const errors = [];
if (r.error) errors.push('could not run Chrome: ' + r.error.message);
const stderr = r.stderr || '', dom = r.stdout || '';
for (const line of stderr.split(/\r?\n/)) if (/Uncaught|CONSOLE.*(Error|error)/.test(line)) errors.push('console: ' + line.trim());

const m = dom.match(/data-check="([^"]*)"/);
let c = null;
if (!m) errors.push('no data-check in the DOM (did the demo finish?)');
else {
  try { c = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&')); } catch (e) { errors.push('data-check is not JSON: ' + m[1]); }
}
if (c && reload) {
  // After reloading a saved drawing, each preset option still shows its edit count, and the drawing keeps its preset.
  if (!c.reload) errors.push('reload check did not run');
  else {
    if (!/chỉnh \d+ ô/.test(c.reload.option0)) errors.push(`after reload, preset options lack edit counts: "${c.reload.option0}"`);
    const n = c.reload.expectedPreset;
    const want = n > 0 ? `Chọn bộ màu số ${n + 1}` : 'Dùng bảng màu mặc định';
    if (!c.reload.summary.startsWith(want)) errors.push(`after reload the summary should start with "${want}": "${c.reload.summary}"`);
    if (c.reload.presetValue !== 'auto') errors.push(`a preset change that was never applied must not survive a reload (select shows "${c.reload.presetValue}")`);
    if (!c.reload.info.startsWith(`Ô ${c.reload.mostUsed + 1} ·`)) errors.push(`after reload the drawer should open on the most-used slot ${c.reload.mostUsed + 1}: "${c.reload.info.slice(0, 20)}"`);
    if (c.reload.fitDisabled !== true) errors.push('after reload (no original image) the "Khung ảnh" select must be disabled');
  }
} else if (c) {
  if (c.slotCount !== 16) errors.push(`slotCount = ${c.slotCount}, expected 16`);
  if (c.scrollW > c.clientW) errors.push(`horizontal scroll at width ${width}: scrollW ${c.scrollW} > clientW ${c.clientW}`);
  if (c.stepCount !== 60) errors.push(`stepCount = ${c.stepCount}, expected 60 (slot 1 drawer: 30 + 15 + 15 steps)`);
  const ch = (c.bg || '').match(/\d+/g);
  const light = ch ? 0.299 * ch[0] + 0.587 * ch[1] + 0.114 * ch[2] : 0;
  if (light < 200) errors.push(`page background must be light (luma ${light.toFixed(0)} < 200): ${c.bg}`);
  if (c.rowAboveGrid !== true) errors.push('the palette row must sit above the grid');
  // Readable text: 4.5:1 for normal text, 3:1 for the large bold logo.
  for (const [name, ratio] of Object.entries(c.contrast || {})) {
    const need = name === 'logo' ? 3 : 4.5;
    if (ratio !== null && ratio < need) errors.push(`contrast of ${name} is ${ratio}:1, needs ${need}:1`);
  }
  if (!/Animal Crossing/.test(c.intro || '')) errors.push('the intro sentence explaining the tool is missing');
  if (c.introBelowLogo !== true) errors.push('the intro sentence must sit below the logo');
  if (c.uploadIsButton !== true) errors.push('the "Tải ảnh lên" pill must be a focusable button');
  if (width >= 761 && c.paletteOneRow !== true) errors.push(`the 15 slots + transparent slot must fit on one row at width ${width}`);
  if (interact) {
    if (!c.interactions) errors.push('interaction scenarios did not run' + (c.error ? ': ' + c.error : ''));
    else for (const [name, ok] of Object.entries(c.interactions)) if (ok !== true) errors.push(`scenario ${name}: ${ok}`);
  }
}

if (errors.length) { console.error('FAIL\n- ' + errors.join('\n- ')); process.exit(1); }
console.log(`OK (width ${width}) ${JSON.stringify(c)}`);
