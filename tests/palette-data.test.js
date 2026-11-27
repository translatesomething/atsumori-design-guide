const test = require('node:test'), assert = require('node:assert');
const { ACNH_SLIDER_COLORS: T, ACNH_DEFAULT_PALETTE: D, ACNH_PRESETS: P } = require('../palette-data.js');
const at = (h, v, b) => T.substr(((h * 15 + v) * 15 + b) * 6, 6);
const hexToRgb = hex => [0, 2, 4].map(k => parseInt(hex.substr(k, 2), 16));

test('the slider table has all 6750 colours', () => assert.strictEqual(T.length, 6750 * 6));

test('sample slider values', () => {
  assert.strictEqual(at(0, 0, 0), '0D0D0D');
  assert.strictEqual(at(0, 14, 14), 'E60606');
  assert.strictEqual(at(8, 12, 14), '78E729');
  assert.strictEqual(at(29, 14, 14), 'E6063A');
});

test('default palette', () => {
  assert.strictEqual(D.length, 15);
  assert.deepStrictEqual(D[0], { rgb: [230, 40, 40], pos: { h: 0, v: 12, b: 14 } });
  assert.deepStrictEqual(D[14], { rgb: [0, 0, 0], pos: null });
  for (let i = 0; i < 14; i++) {
    const p = D[i].pos;
    assert.deepStrictEqual(D[i].rgb, hexToRgb(at(p.h, p.v, p.b)));
  }
});

test('14 presets with 15 slots each', () => {
  assert.strictEqual(P.length, 14);
  for (const preset of P) assert.strictEqual(preset.length, 15);
});
test('preset 1 is the default palette', () => assert.deepStrictEqual(P[0], D));
test('sample preset values', () => {
  assert.deepStrictEqual(P[13][2], { rgb: [200, 200, 200], pos: { h: 0, v: 0, b: 12 } });
  assert.deepStrictEqual(P[1][14], { rgb: [0, 0, 0], pos: null });
});
test('every preset slot with a position matches the slider table', () => {
  for (const preset of P) for (const c of preset) if (c.pos) assert.deepStrictEqual(c.rgb, hexToRgb(at(c.pos.h, c.pos.v, c.pos.b)));
});
