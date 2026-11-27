const test = require('node:test'), assert = require('node:assert');
const Color = require('../color.js');
const Store = require('../store.js');

const b64 = (n, on) => { const u = new Uint8Array(n); if (on !== undefined) u[on] = 1; return Buffer.from(u).toString('base64'); };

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

test('serialize then parse returns the same state', () => assert.deepStrictEqual(Store.parse(Store.serialize(sample)), sample));

test('the saved JSON keeps the original field names (existing users keep their progress)', () => {
  const d = JSON.parse(Store.serialize(sample));
  assert.strictEqual(d.v, 2);
  assert.ok(Array.isArray(d.o));
  assert.deepStrictEqual(d.o[3], { chinh: true, pos: { h: 2, v: 3, b: 4 }, daChinhGame: true });
  assert.strictEqual(d.boDung, 5); assert.strictEqual(d.nganMo, false); assert.strictEqual(d.daSua, true);
  assert.strictEqual(d.settings.uuTien, false); assert.strictEqual(d.settings.bo, 5);
});

test('parses data written by the previous (Vietnamese-named) version', () => {
  const o = Color.DEFAULT.map((d, i) => i === 1 ? { chinh: true, pos: { h: 7, v: 7, b: 7 }, daChinhGame: true } : { chinh: false, pos: d.pos });
  const raw = JSON.stringify({ v: 2, src: b64(4096), o, grid: Array(1024).fill(1), done: b64(1024, 9),
    settings: { k: 10, fit: 'cover', dither: false, alpha: true, uuTien: false, bo: 'auto' }, nums: true, guides: true, nganMo: false, daSua: true, boDung: 2 });
  const s = Store.parse(raw);
  assert.deepStrictEqual(s.slots[1], { custom: true, pos: { h: 7, v: 7, b: 7 }, doneInGame: true });
  assert.strictEqual(s.settings.preferPreset, false);
  assert.strictEqual(s.settings.preset, 'auto');
  assert.strictEqual(s.presetUsed, 2); assert.strictEqual(s.drawerOpen, false); assert.strictEqual(s.edited, true);
  assert.strictEqual(s.done[9], 1);
});

test('corrupt data → null', () => {
  for (const raw of [null, '', '{', '{"v":2}', JSON.stringify({ v: 2, grid: [1, 2], o: [] }),
    Store.serialize(sample).replace('"grid":[', '"grid":[99,')]) assert.strictEqual(Store.parse(raw), null);
});

test('migrates v1 data', () => {
  const v1 = {
    src: b64(4096), pal: [{ h: 0, v: 12, b: 14 }, { h: 5, v: 5, b: 5 }], grid: Array(1024).fill(1).fill(0, 0, 10).fill(-1, 1000),
    done: b64(1024, 7), settings: { k: 15, fit: 'cover', dither: false, alpha: true }, nums: true, guides: false,
  };
  const s = Store.migrateV1(JSON.stringify(v1));
  assert.deepStrictEqual(s.slots[0], { custom: false, pos: { h: 0, v: 12, b: 14 } });
  assert.deepStrictEqual(s.slots[1], { custom: true, pos: { h: 5, v: 5, b: 5 } });
  assert.deepStrictEqual(s.slots[2], { custom: false, pos: { h: 5, v: 13, b: 14 } });
  assert.deepStrictEqual(s.slots[14], { custom: false, pos: null });
  assert.deepStrictEqual(Array.from(s.grid), v1.grid);
  assert.strictEqual(s.done[7], 1);
  assert.strictEqual(s.settings.preferPreset, true);
  assert.strictEqual(s.guides, false);
  assert.strictEqual(s.drawerOpen, true);
  assert.strictEqual(s.edited, false);
  assert.strictEqual(s.presetUsed, 0);
  assert.strictEqual(s.settings.preset, 'auto');
  assert.strictEqual(Store.migrateV1('{"pal":[]}'), null);
  assert.strictEqual(Store.migrateV1(null), null);
});

test('a non-boolean done-in-game flag is treated as not done (state still loads)', () => {
  const s = Store.parse(Store.serialize(sample).replace('"daChinhGame":true', '"daChinhGame":"x"'));
  assert.ok(s);
  assert.strictEqual('doneInGame' in s.slots[3], false);
});

test('missing or invalid preset fields → preset 1, auto', () => {
  const d = JSON.parse(Store.serialize(sample)); delete d.boDung; delete d.settings.bo;
  const s = Store.parse(JSON.stringify(d));
  assert.strictEqual(s.presetUsed, 0);
  assert.strictEqual(s.settings.preset, 'auto');
  d.boDung = 99; d.settings.bo = 'x';
  const s2 = Store.parse(JSON.stringify(d));
  assert.strictEqual(s2.presetUsed, 0);
  assert.strictEqual(s2.settings.preset, 'auto');
});
