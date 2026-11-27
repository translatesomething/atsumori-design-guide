const test = require('node:test'), assert = require('node:assert');
const Color = require('../color.js');
const lab = rgb => Color.rgb2lab(...rgb);

test('rgbAt reads the measured slider table', () => assert.deepStrictEqual(Color.rgbAt(0, 14, 14), [230, 6, 6]));

test('candidates are de-duplicated but keep every slider position', () => {
  assert.strictEqual(Color.CANDIDATES.length, 5837);
  const gray = Color.CANDIDATES.find(c => c.rgb.join() === '230,230,230');
  assert.strictEqual(gray.positions.length, 30);
  assert.deepStrictEqual(gray.positions[0], { h: 0, v: 0, b: 14 });
});

test('pickColors snaps to a preset colour within the threshold', () => {
  const r = Color.pickColors([{ lab: lab([230, 40, 40]), n: 10 }], { preferPreset: true });
  assert.strictEqual(r[0].presetSlot, 0);
});

test('pickColors uses the nearest slider colour outside the threshold (E60606 is 12.8 from default red)', () => {
  const r = Color.pickColors([{ lab: lab([230, 6, 6]), n: 10 }], { preferPreset: true });
  assert.strictEqual(r[0].presetSlot, -1);
  assert.deepStrictEqual(r[0].rgb, [230, 6, 6]);
});

test('pure black: preference on → slot 15; off → slider colour 01060A', () => {
  assert.strictEqual(Color.pickColors([{ lab: lab([0, 0, 0]), n: 5 }], { preferPreset: true })[0].presetSlot, 14);
  const r = Color.pickColors([{ lab: lab([0, 0, 0]), n: 5 }], { preferPreset: false });
  assert.strictEqual(r[0].presetSlot, -1);
  assert.deepStrictEqual(r[0].rgb, [1, 6, 10]);
});

test('each preset colour is used at most once, bigger clusters pick first, duplicates are dropped', () => {
  const r = Color.pickColors([{ lab: lab([231, 41, 41]), n: 1 }, { lab: lab([230, 40, 40]), n: 9 }], { preferPreset: true });
  assert.strictEqual(r.filter(c => c.presetSlot === 0).length, 1);
  const r2 = Color.pickColors([{ lab: lab([230, 6, 6]), n: 3 }, { lab: lab([230, 6, 6]), n: 2 }], { preferPreset: false });
  assert.strictEqual(r2.length, 1);
});

// ---- assigning colours to the 15 slots ----
const col = (rgb, positions, presetSlot = -1) => ({ rgb, lab: Color.rgb2lab(...rgb), positions, presetSlot });

test('preset colours and colours equal to a preset colour land in their own slot, unedited', () => {
  const gray = Color.CANDIDATES.find(c => c.rgb.join() === '230,230,230');
  const r = Color.assignSlots([col([230, 40, 40], [{ h: 0, v: 12, b: 14 }], 0), col(gray.rgb, gray.positions)]);
  assert.deepStrictEqual(r.slotOfColor, [0, 12]);
  assert.ok(r.slots.every(s => s.custom === false));
});

test('a colour that needs editing goes to the slot needing the fewest slider steps', () => {
  const r = Color.assignSlots([col([230, 6, 6], [{ h: 0, v: 14, b: 14 }])]);
  assert.deepStrictEqual(r.slotOfColor, [0]);
  assert.deepStrictEqual(r.slots[0], { custom: true, pos: { h: 0, v: 14, b: 14 } });
});

test('a gray placed in slot 8 shows a Hue near the slot base Hue', () => {
  const dark = Color.CANDIDATES.find(c => c.rgb.join() === '13,13,13');
  assert.deepStrictEqual(Color.nearestPosition(dark.positions, { h: 20, v: 11, b: 14 }), { h: 20, v: 0, b: 0 });
});

test('slot 15 is not used while other slots are free', () => {
  const cs = Color.CANDIDATES.filter((_, i) => i % 400 === 7).slice(0, 14).map(c => col(c.rgb, c.positions));
  assert.strictEqual(cs.length, 14);
  assert.ok(!Color.assignSlots(cs).slotOfColor.includes(14));
});

test('assignment is optimal: total steps equal brute force for 1–4 colours', () => {
  const X = Color.DEFAULT, presetKeys = new Set(X.map(d => d.rgb.join()));
  const cost = (c, s) => X[s].pos === null ? 1000 : Color.stepDistance(Color.nearestPosition(c.positions, X[s].pos), X[s].pos);
  const best = (cs, used) => {
    if (!cs.length) return 0;
    let b = Infinity;
    for (let s = 0; s < 15; s++) if (!used.has(s)) { used.add(s); b = Math.min(b, cost(cs[0], s) + best(cs.slice(1), used)); used.delete(s); }
    return b;
  };
  let checked = 0;
  for (let j = 0; j < 20; j++) {
    const cs = [];
    for (let t = 0; t <= j % 4; t++) cs.push(Color.CANDIDATES[(j * 977 + t * 131) % Color.CANDIDATES.length]);
    if (cs.some(c => presetKeys.has(c.rgb.join()))) continue;
    const ms = cs.map(c => col(c.rgb, c.positions));
    const r = Color.assignSlots(ms);
    const got = r.slotOfColor.reduce((sum, s, i) => sum + cost(ms[i], s), 0);
    assert.strictEqual(got, best(ms, new Set()), `set ${j}`);
    checked++;
  }
  assert.ok(checked >= 15);
});

test('slotStatus', () => {
  assert.strictEqual(Color.slotStatus({ custom: true, pos: null }, 0), 'unused');
  assert.strictEqual(Color.slotStatus({ custom: true, pos: { h: 0, v: 0, b: 0 } }, 3), 'needs-edit');
  assert.strictEqual(Color.slotStatus({ custom: false, pos: null }, 3), 'ready');
});

test('slotColor', () => {
  assert.deepStrictEqual(Color.slotColor({ custom: false, pos: null }, 14), [0, 0, 0]);
  assert.deepStrictEqual(Color.slotColor({ custom: true, pos: { h: 0, v: 14, b: 14 } }, 3), [230, 6, 6]);
});

// ---- manual slider edits ----
test('setStep: clicking the current step changes nothing', () => {
  const s = { custom: false, pos: { h: 0, v: 0, b: 14 } };
  assert.strictEqual(Color.setStep(s, 12, 'b', 14), s);
});
test('setStep: moving away and back to the base position clears "needs edit"', () => {
  const s1 = Color.setStep({ custom: false, pos: { h: 0, v: 0, b: 14 } }, 12, 'b', 10);
  assert.deepStrictEqual(s1, { custom: true, pos: { h: 0, v: 0, b: 10 } });
  assert.deepStrictEqual(Color.setStep(s1, 12, 'b', 14), { custom: false, pos: { h: 0, v: 0, b: 14 } });
});
test('baseSlot returns a copy of the base colour; slot 15 has pos null', () => {
  const s = Color.baseSlot(0);
  assert.deepStrictEqual(s, { custom: false, pos: { h: 0, v: 12, b: 14 } });
  s.pos.h = 9; assert.strictEqual(Color.DEFAULT[0].pos.h, 0);
  assert.deepStrictEqual(Color.baseSlot(14), { custom: false, pos: null });
});

// ---- palette row follows in-game progress ----
test('displayColor: needs edit, not done in game → base fill + target dot', () => {
  assert.deepStrictEqual(Color.displayColor({ custom: true, pos: { h: 0, v: 14, b: 14 } }, 0, 5), { fill: [230, 40, 40], target: [230, 6, 6] });
});
test('displayColor: done in game → target fill, no dot', () => {
  assert.deepStrictEqual(Color.displayColor({ custom: true, pos: { h: 0, v: 14, b: 14 }, doneInGame: true }, 0, 5), { fill: [230, 6, 6], target: null });
});
test('displayColor: an unused slot shows the base colour even if edited', () => {
  assert.deepStrictEqual(Color.displayColor({ custom: true, pos: { h: 0, v: 14, b: 14 } }, 0, 0), { fill: [230, 40, 40], target: null });
});
test('displayColor: black slot 15 that needs editing', () => {
  assert.deepStrictEqual(Color.displayColor({ custom: true, pos: { h: 0, v: 0, b: 0 } }, 14, 3), { fill: [0, 0, 0], target: [13, 13, 13] });
});
test('setStep: changing a step clears the done-in-game mark', () => {
  const s = Color.setStep({ custom: true, pos: { h: 0, v: 14, b: 14 }, doneInGame: true }, 0, 'h', 3);
  assert.strictEqual(s.doneInGame, undefined);
  assert.deepStrictEqual(s, { custom: true, pos: { h: 3, v: 14, b: 14 } });
});

// ---- 14 presets ----
test('PRESETS: 14 presets, preset 1 is DEFAULT', () => {
  assert.strictEqual(Color.PRESETS.length, 14);
  assert.strictEqual(Color.PRESETS[0], Color.DEFAULT);
  assert.ok(Color.PRESETS[13][2].lab);
});

test('displayColor: a slot marked done in game keeps the target fill even if it has no cells any more', () => {
  assert.deepStrictEqual(Color.displayColor({ custom: true, pos: { h: 0, v: 14, b: 14 }, doneInGame: true }, 0, 0), { fill: [230, 6, 6], target: null });
});
