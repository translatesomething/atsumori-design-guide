// Mở index.html?demo bằng Chrome headless, đọc DOM và kiểm tra trang chạy đúng.
// Chạy: node tools/kiem-tra-trang.js [--rong 360]
'use strict';
const { spawnSync } = require('child_process'), path = require('path'), url = require('url');

const args = process.argv.slice(2), iRong = args.indexOf('--rong');
const rong = iRong >= 0 ? +args[iRong + 1] : 1280;
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// Nạp trang qua khung có bề rộng đúng `rong` (Chrome headless không thu cửa sổ dưới ~500 px).
const tuongTac = args.includes('--tuong-tac');
const trang = url.pathToFileURL(path.join(__dirname, 'khung-kiem-tra.html')).href + '?rong=' + rong + (tuongTac ? '&tuong-tac=1' : '');

const r = spawnSync(chrome, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--virtual-time-budget=5000', '--allow-file-access-from-files',
  '--enable-logging=stderr', '--v=0', `--window-size=${Math.max(rong, 800) + 40},1000`, '--dump-dom', trang,
], { encoding: 'utf8', timeout: 60000 });

const loi = [];
if (r.error) loi.push('không chạy được Chrome: ' + r.error.message);
const stderr = r.stderr || '', dom = r.stdout || '';
for (const line of stderr.split(/\r?\n/)) if (/Uncaught|CONSOLE.*(Error|error)/.test(line)) loi.push('console: ' + line.trim());

const m = dom.match(/data-kiem-tra="([^"]*)"/);
let kt = null;
if (!m) loi.push('không thấy data-kiem-tra trong DOM (trang chưa chạy xong demo?)');
else {
  try { kt = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&')); } catch (e) { loi.push('data-kiem-tra không phải JSON: ' + m[1]); }
}
if (kt) {
  if (kt.soO !== 16) loi.push(`soO = ${kt.soO}, cần 16`);
  if (kt.scrollW > kt.clientW) loi.push(`cuộn ngang ở bề rộng ${rong}: scrollW ${kt.scrollW} > clientW ${kt.clientW}`);
  if (kt.soNac !== 60) loi.push(`soNac = ${kt.soNac}, cần 60 (ngăn thanh trượt của ô 1: 30 + 15 + 15 nấc)`);
  const kenh = (kt.nen || '').match(/\d+/g);
  const sang = kenh ? 0.299 * kenh[0] + 0.587 * kenh[1] + 0.114 * kenh[2] : 0;
  if (sang < 200) loi.push(`nền trang phải sáng (độ sáng ${sang.toFixed(0)} < 200): ${kt.nen}`);
  if (kt.hangTrenLuoi !== true) loi.push('hàng ô màu phải nằm trên lưới');
  if (tuongTac) {
    if (!kt.tuongTac) loi.push('không chạy được kịch bản tương tác' + (kt.loi ? ': ' + kt.loi : ''));
    else for (const [ten, ok] of Object.entries(kt.tuongTac)) if (ok !== true) loi.push(`kịch bản ${ten}: ${ok}`);
  }
}

if (loi.length) { console.error('FAIL\n- ' + loi.join('\n- ')); process.exit(1); }
console.log(`OK (rộng ${rong}) ${JSON.stringify(kt)}`);
