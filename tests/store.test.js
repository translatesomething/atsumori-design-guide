const test = require('node:test'), assert = require('node:assert');
const Color = require('../color.js');
const Store = require('../store.js');

// A valid in-memory state shared by the tests
const grid = new Int16Array(1024).fill(3); grid.fill(-1, 0, 5); grid.fill(14, 5, 9);
const done = new Uint8Array(1024); done[7] = 1; done[300] = 1;
const src = new Uint8ClampedArray(4096); src[11] = 200;
const sample = {
  src, grid, done,
  slots: Color.DEFAULT.map((d, i) => i === 3 ? { custom: true, pos: { h: 2, v: 3, b: 4 }, doneInGame: true } : { custom: false, pos: d.pos ? { ...d.pos } : null }),
  settings: { k: 12, fit: 'contain', dither: true, alpha: false, preferPreset: false, preset: 5 }, presetUsed: 5,
  nums: false, guides: true, drawerOpen: false, edited: true,
};

test('the storage key is named after the project', () => assert.strictEqual(Store.KEY, 'atsumori-design-guide-v1'));

test('serialize then parse returns the same state', () => assert.deepStrictEqual(Store.parse(Store.serialize(sample)), sample));

test('the saved JSON uses the English in-memory field names', () => {
  const d = JSON.parse(Store.serialize(sample));
  assert.strictEqual(d.v, 1);
  assert.deepStrictEqual(d.slots[3], { custom: true, pos: { h: 2, v: 3, b: 4 }, doneInGame: true });
  assert.deepStrictEqual(d.slots[0], { custom: false, pos: { h: 0, v: 12, b: 14 } });
  assert.strictEqual(d.presetUsed, 5); assert.strictEqual(d.drawerOpen, false); assert.strictEqual(d.edited, true);
  assert.strictEqual(d.settings.preferPreset, false); assert.strictEqual(d.settings.preset, 5);
});

test('corrupt data → null', () => {
  for (const raw of [null, '', '{', '{"v":1}', JSON.stringify({ v: 1, grid: [1, 2], slots: [] }),
    Store.serialize(sample).replace('"grid":[', '"grid":[99,'), Store.serialize(sample).replace('"v":1', '"v":2')]) assert.strictEqual(Store.parse(raw), null);
});

test('a non-boolean done-in-game flag is treated as not done (state still loads)', () => {
  const s = Store.parse(Store.serialize(sample).replace('"doneInGame":true', '"doneInGame":"x"'));
  assert.ok(s);
  assert.strictEqual('doneInGame' in s.slots[3], false);
});

test('missing or invalid preset fields → preset 1, auto', () => {
  const d = JSON.parse(Store.serialize(sample)); delete d.presetUsed; delete d.settings.preset;
  const s = Store.parse(JSON.stringify(d));
  assert.strictEqual(s.presetUsed, 0);
  assert.strictEqual(s.settings.preset, 'auto');
  d.presetUsed = 99; d.settings.preset = 'x';
  const s2 = Store.parse(JSON.stringify(d));
  assert.strictEqual(s2.presetUsed, 0);
  assert.strictEqual(s2.settings.preset, 'auto');
});

test('no v1 migration any more', () => assert.strictEqual(Store.migrateV1, undefined));
