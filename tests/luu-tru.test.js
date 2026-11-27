const test = require('node:test'), assert = require('node:assert');
const Mau = require('../mau.js');
const LuuTru = require('../luu-tru.js');

const b64 = (n, on) => { const u = new Uint8Array(n); if (on !== undefined) u[on] = 1; return Buffer.from(u).toString('base64'); };

// TrangThai hợp lệ dùng chung
const grid = new Int16Array(1024).fill(3); grid.fill(-1, 0, 5); grid.fill(14, 5, 9);
const done = new Uint8Array(1024); done[7] = 1; done[300] = 1;
const src = new Uint8ClampedArray(4096); src[11] = 200;
const ttMau = {
  src, grid, done,
  o: Mau.MAC_DINH.map((d, i) => i === 3 ? { chinh: true, pos: { h: 2, v: 3, b: 4 }, daChinhGame: true } : { chinh: false, pos: d.pos ? { ...d.pos } : null }),
  settings: { k: 12, fit: 'contain', dither: true, alpha: false, uuTien: false, bo: 5 }, boDung: 5,
  nums: false, guides: true, nganMo: false, daSua: true,
};

test('ghi rồi đọc lại ra cùng trạng thái', () => assert.deepStrictEqual(LuuTru.doc(LuuTru.ghi(ttMau)), ttMau));

test('dữ liệu hỏng → null (Review Focus 4)', () => {
  for (const raw of [null, '', '{', '{"v":2}', JSON.stringify({ v: 2, grid: [1, 2], o: [] }),
    LuuTru.ghi(ttMau).replace('"grid":[', '"grid":[99,')]) assert.strictEqual(LuuTru.doc(raw), null);
});

test('chuyển từ v1', () => {
  const v1 = {
    src: b64(4096), pal: [{ h: 0, v: 12, b: 14 }, { h: 5, v: 5, b: 5 }], grid: Array(1024).fill(1).fill(0, 0, 10).fill(-1, 1000),
    done: b64(1024, 7), settings: { k: 15, fit: 'cover', dither: false, alpha: true }, nums: true, guides: false,
  };
  const tt = LuuTru.chuyenV1(JSON.stringify(v1));
  assert.deepStrictEqual(tt.o[0], { chinh: false, pos: { h: 0, v: 12, b: 14 } });
  assert.deepStrictEqual(tt.o[1], { chinh: true, pos: { h: 5, v: 5, b: 5 } });
  assert.deepStrictEqual(tt.o[2], { chinh: false, pos: { h: 5, v: 13, b: 14 } });
  assert.deepStrictEqual(tt.o[14], { chinh: false, pos: null });
  assert.deepStrictEqual(Array.from(tt.grid), v1.grid);
  assert.strictEqual(tt.done[7], 1);
  assert.strictEqual(tt.settings.uuTien, true);
  assert.strictEqual(tt.guides, false);
  assert.strictEqual(tt.nganMo, true);
  assert.strictEqual(tt.daSua, false);
  assert.strictEqual(LuuTru.chuyenV1('{"pal":[]}'), null);
  assert.strictEqual(LuuTru.chuyenV1(null), null);
});

test('daChinhGame không phải boolean thì coi như chưa chỉnh (không hỏng cả trạng thái)', () => {
  const raw = LuuTru.ghi(ttMau).replace('"daChinhGame":true', '"daChinhGame":"x"');
  const tt = LuuTru.doc(raw);
  assert.ok(tt);
  assert.strictEqual('daChinhGame' in tt.o[3], false);
});

test('thiếu boDung / bo → bộ 1, tự chọn (Review Focus 1); giá trị sai → mặc định', () => {
  const d = JSON.parse(LuuTru.ghi(ttMau)); delete d.boDung; delete d.settings.bo;
  const tt = LuuTru.doc(JSON.stringify(d));
  assert.strictEqual(tt.boDung, 0);
  assert.strictEqual(tt.settings.bo, 'auto');
  d.boDung = 99; d.settings.bo = 'x';
  const tt2 = LuuTru.doc(JSON.stringify(d));
  assert.strictEqual(tt2.boDung, 0);
  assert.strictEqual(tt2.settings.bo, 'auto');
});
test('chuyenV1 → boDung 0, bo auto', () => {
  const v1 = { src: b64(4096), pal: [{ h: 0, v: 12, b: 14 }], grid: Array(1024).fill(0), done: b64(1024), settings: {}, nums: true, guides: true };
  const tt = LuuTru.chuyenV1(JSON.stringify(v1));
  assert.strictEqual(tt.boDung, 0);
  assert.strictEqual(tt.settings.bo, 'auto');
});
