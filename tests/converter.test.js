const test = require('node:test'), assert = require('node:assert');
const Converter = require('../converter.js');

const image = fn => {
  const a = new Uint8ClampedArray(32 * 32 * 4);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) a.set(fn(x, y), (y * 32 + x) * 4);
  return a;
};
const opts = { k: 15, dither: false, alpha: true, preferPreset: true };
const count = (g, v) => g.filter(x => x === v).length;

test('two-colour image uses only two slots', () => {
  const r = Converter.makePattern(image(x => x < 16 ? [255, 255, 255, 255] : [230, 40, 40, 255]), opts);
  assert.strictEqual(count(r.grid, 12), 512);
  assert.strictEqual(count(r.grid, 0), 512);
  assert.ok(r.slots.every(s => !s.custom));
});

test('fully transparent image', () => {
  const r = Converter.makePattern(image(() => [0, 0, 0, 0]), opts);
  assert.strictEqual(count(r.grid, -1), 1024);
  assert.ok(r.slots.every(s => !s.custom));
});

test('pure black', () => {
  const black = image(() => [0, 0, 0, 255]);
  assert.strictEqual(count(Converter.makePattern(black, opts).grid, 14), 1024);
  const r = Converter.makePattern(black, { ...opts, preferPreset: false });
  assert.strictEqual(count(r.grid, 14), 0);
  assert.ok(r.slots[r.grid[0]].custom);
});

test('vivid red E60606 goes to slot 1 and needs editing', () => {
  const r = Converter.makePattern(image(() => [230, 6, 6, 255]), opts);
  assert.strictEqual(count(r.grid, 0), 1024);
  assert.deepStrictEqual(r.slots[0], { custom: true, pos: { h: 0, v: 14, b: 14 } });
});

test('k = 4 uses at most 4 slots; two runs give the same result', () => {
  const grad = image((x, y) => [x * 8, y * 8, 128, 255]);
  const a = Converter.makePattern(grad, { ...opts, k: 4 }), b = Converter.makePattern(grad, { ...opts, k: 4 });
  assert.ok(new Set(a.grid).size <= 4);
  assert.deepStrictEqual(a, b);
});

// ---- choosing the starting preset ----
const order = (a, b) => a.editCount - b.editCount || a.error - b.error || a.totalSteps - b.totalSteps || a.preset - b.preset;
test('pickPreset: an image in preset-1 colours picks preset 1', () => {
  const r = Converter.pickPreset(image(() => [230, 40, 40, 255]), opts);
  assert.strictEqual(r.results[0].editCount, 0);
  assert.strictEqual(r.best, 0);
});
test('pickPreset: on a tie in edits, the preset with closer colours wins (C8C8C8 → preset 14, not bluish preset 7)', () => {
  const r = Converter.pickPreset(image(() => [200, 200, 200, 255]), opts);
  assert.strictEqual(r.results[13].editCount, 0);
  assert.strictEqual(r.best, 13);
});
test('pickPreset: tries all 14, picks by the documented order, fast enough', () => {
  const t0 = Date.now();
  const r = Converter.pickPreset(image((x, y) => [x * 8, y * 8, 128, 255]), opts);
  assert.ok(Date.now() - t0 < 3000, `took ${Date.now() - t0} ms`);
  assert.strictEqual(r.results.length, 14);
  assert.strictEqual(r.results[r.best], r.results.slice().sort(order)[0]);
  assert.strictEqual(r.results[r.best].pattern.grid.length, 1024);
});

test('pickPreset gives exactly the same pattern as makePattern for each preset', () => {
  const Color = require('../color.js');
  const img = image((x, y) => [(x * 37 + y * 11) % 256, (x * 5 + y * 23) % 256, (x * y) % 256, 255]);
  const r = Converter.pickPreset(img, opts);
  for (const p of [0, 5, 13]) assert.deepStrictEqual(r.results[p].pattern, Converter.makePattern(img, opts, Color.PRESETS[p]));
});
test('pickPreset shares the preset-independent k-means work (well under 14× one makePattern)', () => {
  const img = image((x, y) => [(x * 37 + y * 11) % 256, (x * 5 + y * 23) % 256, (x * y) % 256, 255]);
  Converter.pickPreset(img, opts); // warm up
  let t = Date.now(); for (let i = 0; i < 3; i++) Converter.makePattern(img, opts); const one = (Date.now() - t) / 3;
  t = Date.now(); Converter.pickPreset(img, opts); const all = Date.now() - t;
  assert.ok(all < one * 7, `pickPreset ${all} ms vs makePattern ${one.toFixed(1)} ms`);
});
