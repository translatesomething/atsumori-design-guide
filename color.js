// ACNH colour model: the measured slider colours, picking colours, assigning colours to the 15 palette slots.
// Slider positions are 0-based: {h: 0..29, v: 0..14, b: 0..14}.
const Color = (() => {
  const D = (typeof require === 'function') ? require('./palette-data.js') : { ACNH_SLIDER_COLORS, ACNH_PRESETS, ACNH_DEFAULT_PALETTE };
  const T = D.ACNH_SLIDER_COLORS, NV = 15, NB = 15;

  const rgbAt = (h, v, b) => {
    const s = T.substr(((h * NV + v) * NB + b) * 6, 6);
    return [parseInt(s.substr(0, 2), 16), parseInt(s.substr(2, 2), 16), parseInt(s.substr(4, 2), 16)];
  };

  const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  function rgb2lab(r, g, b) {
    r = lin(r); g = lin(g); b = lin(b);
    let x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047, y = r * 0.2126 + g * 0.7152 + b * 0.0722, z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
    const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    x = f(x); y = f(y); z = f(z);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  const labDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const copyPos = p => p ? { h: p.h, v: p.v, b: p.b } : null;

  // The 14 in-game presets; preset 1 (index 0) is the default palette of a new blank design.
  const PRESETS = D.ACNH_PRESETS.map(preset => preset.map(d => ({ rgb: d.rgb.slice(), pos: copyPos(d.pos), lab: rgb2lab(...d.rgb) })));
  const DEFAULT = PRESETS[0];

  // Every slider colour once, with every position that produces it (sorted by h, v, b ascending).
  const CANDIDATES = [];
  {
    const byKey = new Map();
    for (let h = 0; h < 30; h++) for (let v = 0; v < NV; v++) for (let b = 0; b < NB; b++) {
      const k = T.substr(((h * NV + v) * NB + b) * 6, 6);
      let c = byKey.get(k);
      if (!c) { const rgb = rgbAt(h, v, b); c = { rgb, lab: rgb2lab(...rgb), positions: [] }; byKey.set(k, c); CANDIDATES.push(c); }
      c.positions.push({ h, v, b });
    }
  }

  // A centroid within this Lab distance of a preset colour uses that preset colour as-is (no slider edit).
  const SNAP_THRESHOLD = 8;

  // Hot path (called for every centroid of every preset): squared distances, plus a small memo because
  // the 14 presets share many identical centroids.
  const nearestMemo = new Map();
  function nearestCandidate(lab) {
    const key = lab[0] + ',' + lab[1] + ',' + lab[2];
    const hit = nearestMemo.get(key);
    if (hit) return hit;
    let best = CANDIDATES[0], bd = Infinity;
    const L = lab[0], A = lab[1], B = lab[2];
    for (let i = 0; i < CANDIDATES.length; i++) {
      const c = CANDIDATES[i].lab, dl = L - c[0], da = A - c[1], db = B - c[2], d = dl * dl + da * da + db * db;
      if (d < bd) { bd = d; best = CANDIDATES[i]; }
    }
    if (nearestMemo.size > 5000) nearestMemo.clear();
    nearestMemo.set(key, best);
    return best;
  }

  // centroids: [{lab, n}] → [{rgb, lab, positions, presetSlot}]
  // presetSlot = slot index when the preset colour is used unchanged, otherwise -1.
  function pickColors(centroids, opts) {
    const base = (opts && opts.base) || DEFAULT, preferPreset = !!(opts && opts.preferPreset);
    const usedSlots = new Set(), result = [], seen = new Set();
    const order = centroids.map((c, i) => i).sort((a, b) => centroids[b].n - centroids[a].n || a - b);
    for (const i of order) {
      const lab = centroids[i].lab;
      let pick = null;
      if (preferPreset) {
        let bi = -1, bd = Infinity;
        base.forEach((d, j) => { if (usedSlots.has(j)) return; const dd = labDist(lab, d.lab); if (dd <= SNAP_THRESHOLD && dd < bd) { bd = dd; bi = j; } });
        if (bi >= 0) {
          const d = base[bi];
          usedSlots.add(bi);
          pick = { rgb: d.rgb.slice(), lab: d.lab, positions: d.pos ? [copyPos(d.pos)] : [], presetSlot: bi };
        }
      }
      if (!pick) { const c = nearestCandidate(lab); pick = { rgb: c.rgb.slice(), lab: c.lab, positions: c.positions, presetSlot: -1 }; }
      const key = pick.rgb.join();
      if (seen.has(key)) continue;
      seen.add(key); result.push(pick);
    }
    return result;
  }

  // ---- Assigning colours to the 15 slots ----
  const NO_POSITION_COST = 1000; // a slot whose base colour is not on the sliders (pure black) is used last
  const stepDistance = (a, b) => Math.abs(a.h - b.h) + Math.abs(a.v - b.v) + Math.abs(a.b - b.b);
  function nearestPosition(positions, from) {
    if (!from) return copyPos(positions[0]);
    let best = positions[0], bd = Infinity;
    for (const p of positions) { const d = stepDistance(p, from); if (d < bd) { bd = d; best = p; } }
    return copyPos(best);
  }

  // Hungarian algorithm (minimisation) on an n×m matrix with n ≤ m; returns the column assigned to each row.
  function hungarian(a) {
    const n = a.length, m = a[0].length, INF = Infinity;
    const u = new Array(n + 1).fill(0), v = new Array(m + 1).fill(0), p = new Array(m + 1).fill(0), way = new Array(m + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      p[0] = i; let j0 = 0;
      const minv = new Array(m + 1).fill(INF), used = new Array(m + 1).fill(false);
      do {
        used[j0] = true;
        const i0 = p[j0]; let delta = INF, j1 = 0;
        for (let j = 1; j <= m; j++) if (!used[j]) {
          const cur = a[i0 - 1][j - 1] - u[i0] - v[j];
          if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
          if (minv[j] < delta) { delta = minv[j]; j1 = j; }
        }
        for (let j = 0; j <= m; j++) { if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta; }
        j0 = j1;
      } while (p[j0] !== 0);
      do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
    }
    const ans = new Array(n);
    for (let j = 1; j <= m; j++) if (p[j]) ans[p[j] - 1] = j - 1;
    return ans;
  }

  // colors: [{rgb, positions, presetSlot}] → {slots: [{custom, pos}] × 15, slotOfColor: slot index of each colour}
  // 1. preset colours go to their own slot; 2. colours equal to a free base colour go to that slot;
  // 3. the rest go to the free slots needing the fewest slider steps overall (Hungarian).
  function assignSlots(colors, base = DEFAULT) {
    const slots = new Array(15).fill(null), slotOfColor = new Array(colors.length).fill(-1);
    const rest = [];
    colors.forEach((c, i) => {
      if (c.presetSlot >= 0 && !slots[c.presetSlot]) { slots[c.presetSlot] = { custom: false, pos: copyPos(base[c.presetSlot].pos) }; slotOfColor[i] = c.presetSlot; }
      else rest.push(i);
    });
    const toEdit = [];
    for (const i of rest) {
      const key = colors[i].rgb.join();
      const j = base.findIndex((d, k) => !slots[k] && d.rgb.join() === key);
      if (j >= 0) { slots[j] = { custom: false, pos: copyPos(base[j].pos) }; slotOfColor[i] = j; }
      else toEdit.push(i);
    }
    if (toEdit.length) {
      const free = []; for (let k = 0; k < 15; k++) if (!slots[k]) free.push(k);
      const cost = toEdit.map(i => free.map(k => {
        const from = base[k].pos;
        if (!from) return NO_POSITION_COST;
        return stepDistance(nearestPosition(colors[i].positions, from), from);
      }));
      hungarian(cost).forEach((c, r) => {
        const i = toEdit[r], k = free[c];
        slots[k] = { custom: true, pos: nearestPosition(colors[i].positions, base[k].pos) };
        slotOfColor[i] = k;
      });
    }
    for (let k = 0; k < 15; k++) if (!slots[k]) slots[k] = { custom: false, pos: copyPos(base[k].pos) };
    return { slots, slotOfColor };
  }

  const samePos = (a, b) => !!a && !!b && a.h === b.h && a.v === b.v && a.b === b.b;
  // Slot i back to its base colour (a fresh copy).
  const baseSlot = (i, base = DEFAULT) => ({ custom: false, pos: copyPos(base[i].pos) });
  // Set slider k (h/v/b) of slot i to step val. Clicking the current step changes nothing;
  // landing on the base position makes the slot "unedited" again. The done-in-game mark is dropped.
  function setStep(slot, i, k, val, base = DEFAULT) {
    if (slot.pos && slot.pos[k] === val) return slot;
    const pos = { ...(slot.pos || { h: 0, v: 0, b: 0 }), [k]: val };
    return { custom: !samePos(pos, base[i].pos), pos };
  }

  const slotColor = (slot, i, base = DEFAULT) => slot.custom ? rgbAt(slot.pos.h, slot.pos.v, slot.pos.b) : base[i].rgb.slice();
  const slotStatus = (slot, cellCount) => cellCount === 0 ? 'unused' : slot.custom ? 'needs-edit' : 'ready';
  // The colour slot i currently has in the game: a slot that needs editing but isn't done in the game yet
  // still has its base colour, with `target` = the colour to change it to; unused slots keep the base colour.
  // A slot already changed in the game shows its new colour even if no cell uses it any more.
  function displayColor(slot, i, cellCount, base = DEFAULT) {
    if (slot.custom && slot.doneInGame === true) return { fill: slotColor(slot, i, base), target: null };
    if (slotStatus(slot, cellCount) !== 'needs-edit') return { fill: base[i].rgb.slice(), target: null };
    const target = slotColor(slot, i, base);
    return slot.doneInGame === true ? { fill: target, target: null } : { fill: base[i].rgb.slice(), target };
  }

  return {
    rgbAt, rgb2lab, labDist, PRESETS, DEFAULT, CANDIDATES, SNAP_THRESHOLD, NO_POSITION_COST,
    pickColors, stepDistance, nearestPosition, assignSlots, slotColor, slotStatus, baseSlot, setStep, displayColor,
  };
})();
if (typeof module !== 'undefined') module.exports = Color;
