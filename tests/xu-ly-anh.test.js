const test = require('node:test'), assert = require('node:assert');
const XuLyAnh = require('../xu-ly-anh.js');

const anh = fn => {
  const a = new Uint8ClampedArray(32 * 32 * 4);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) a.set(fn(x, y), (y * 32 + x) * 4);
  return a;
};
const opts = { k: 15, dither: false, alpha: true, uuTien: true };
const dem = (g, v) => g.filter(x => x === v).length;

test('ảnh 2 màu (Review Focus 1)', () => {
  const r = XuLyAnh.taoBanVe(anh(x => x < 16 ? [255, 255, 255, 255] : [230, 40, 40, 255]), opts);
  assert.strictEqual(dem(r.grid, 12), 512);
  assert.strictEqual(dem(r.grid, 0), 512);
  assert.ok(r.o.every(o => !o.chinh));
});

test('ảnh trong suốt hoàn toàn (Review Focus 2)', () => {
  const r = XuLyAnh.taoBanVe(anh(() => [0, 0, 0, 0]), opts);
  assert.strictEqual(dem(r.grid, -1), 1024);
  assert.ok(r.o.every(o => !o.chinh));
});

test('đen tuyệt đối (Review Focus 3)', () => {
  const den = anh(() => [0, 0, 0, 255]);
  assert.strictEqual(dem(XuLyAnh.taoBanVe(den, opts).grid, 14), 1024);
  const r = XuLyAnh.taoBanVe(den, { ...opts, uuTien: false });
  assert.strictEqual(dem(r.grid, 14), 0);
  assert.ok(r.o[r.grid[0]].chinh);
});

test('đỏ tươi E60606 vào ô 1, cần chỉnh', () => {
  const r = XuLyAnh.taoBanVe(anh(() => [230, 6, 6, 255]), opts);
  assert.strictEqual(dem(r.grid, 0), 1024);
  assert.deepStrictEqual(r.o[0], { chinh: true, pos: { h: 0, v: 14, b: 14 } });
});

test('k = 4 thì tối đa 4 ô được dùng; chạy hai lần ra cùng kết quả', () => {
  const grad = anh((x, y) => [x * 8, y * 8, 128, 255]);
  const a = XuLyAnh.taoBanVe(grad, { ...opts, k: 4 }), b = XuLyAnh.taoBanVe(grad, { ...opts, k: 4 });
  assert.ok(new Set(a.grid).size <= 4);
  assert.deepStrictEqual(a, b);
});

// ---- chọn bộ màu xuất phát ----
const thuTu = (a, b) => a.soCanChinh - b.soCanChinh || a.saiSo - b.saiSo || a.tongNac - b.tongNac || a.bo - b.bo;
test('chonBo: ảnh toàn màu của bộ 1 → chọn bộ 1 (Review Focus 2)', () => {
  const r = XuLyAnh.chonBo(anh(() => [230, 40, 40, 255]), opts);
  assert.strictEqual(r.ds[0].soCanChinh, 0);
  assert.strictEqual(r.tot, 0);
});
test('chonBo: ảnh toàn màu chỉ bộ 14 có → bộ 14 không cần chỉnh (Review Focus 3)', () => {
  const r = XuLyAnh.chonBo(anh(() => [200, 200, 200, 255]), opts);
  assert.strictEqual(r.ds[13].soCanChinh, 0);
  // bộ 7 cũng 0 ô nhưng chỉ có xám ngả xanh C9CDD8; bộ 14 có đúng C8C8C8 → hòa số ô thì chọn bộ giống ảnh hơn
  assert.strictEqual(r.tot, 13);
});
test('chonBo: đủ 14 bộ, chọn đúng theo thứ tự, đủ nhanh (Review Focus 5)', () => {
  const t0 = Date.now();
  const r = XuLyAnh.chonBo(anh((x, y) => [x * 8, y * 8, 128, 255]), opts);
  assert.ok(Date.now() - t0 < 3000, `chạy ${Date.now() - t0} ms`);
  assert.strictEqual(r.ds.length, 14);
  assert.strictEqual(r.ds[r.tot], r.ds.slice().sort(thuTu)[0]);
  assert.ok(r.ds[r.tot].banVe.grid.length === 1024);
});
