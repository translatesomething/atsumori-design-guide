const test = require('node:test'), assert = require('node:assert');
const { ACNH_BANG_MAU: T, ACNH_MAC_DINH: D } = require('../bang-mau.js');
const at = (h, v, b) => T.substr(((h * 15 + v) * 15 + b) * 6, 6);

test('bảng đủ 6750 màu', () => assert.strictEqual(T.length, 6750 * 6));

test('giá trị mẫu', () => {
  assert.strictEqual(at(0, 0, 0), '0D0D0D');
  assert.strictEqual(at(0, 14, 14), 'E60606');
  assert.strictEqual(at(8, 12, 14), '78E729');
  assert.strictEqual(at(29, 14, 14), 'E6063A');
});

test('bảng màu mặc định', () => {
  assert.strictEqual(D.length, 15);
  assert.deepStrictEqual(D[0], { rgb: [230, 40, 40], pos: { h: 0, v: 12, b: 14 } });
  assert.deepStrictEqual(D[14], { rgb: [0, 0, 0], pos: null });
  for (let i = 0; i < 14; i++) {
    const p = D[i].pos, hex = at(p.h, p.v, p.b);
    assert.deepStrictEqual(D[i].rgb, [0, 2, 4].map(k => parseInt(hex.substr(k, 2), 16)));
  }
});

// ---- 14 bộ màu có sẵn ----
const { ACNH_BO_MAU: B } = require('../bang-mau.js');
test('14 bộ màu có sẵn, mỗi bộ 15 ô', () => {
  assert.strictEqual(B.length, 14);
  for (const bo of B) assert.strictEqual(bo.length, 15);
});
test('bộ 1 chính là bảng màu mặc định', () => assert.deepStrictEqual(B[0], D));
test('giá trị mẫu của bộ màu', () => {
  assert.deepStrictEqual(B[13][2], { rgb: [200, 200, 200], pos: { h: 0, v: 0, b: 12 } });
  assert.deepStrictEqual(B[1][14], { rgb: [0, 0, 0], pos: null });
});
test('mỗi ô có vị trí thì màu khớp bảng', () => {
  for (const bo of B) for (const c of bo) if (c.pos) {
    const hex = at(c.pos.h, c.pos.v, c.pos.b);
    assert.deepStrictEqual(c.rgb, [0, 2, 4].map(k => parseInt(hex.substr(k, 2), 16)));
  }
});
