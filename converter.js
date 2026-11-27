// From an image to a 32×32 pattern: sampling, k-means in Lab, picking ACNH colours, dithering, assigning the 15 slots.
const Converter = (() => {
  const M = (typeof require === 'function') ? require('./color.js') : Color;
  const N = 32;
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // Browser only (needs canvas).
  function sampleImage(img, fit) {
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, T = 512;
    let c = document.createElement('canvas'); c.width = c.height = T;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    if (fit === 'cover') { const s = Math.min(W, H); x.drawImage(img, (W - s) / 2, (H - s) / 2, s, s, 0, 0, T, T); }
    else { const sc = Math.min(T / W, T / H), dw = W * sc, dh = H * sc; x.drawImage(img, 0, 0, W, H, (T - dw) / 2, (T - dh) / 2, dw, dh); }
    let size = T;
    while (size > N) {
      const ns = Math.max(N, size / 2), n = document.createElement('canvas'); n.width = n.height = ns;
      const nx = n.getContext('2d'); nx.imageSmoothingEnabled = true; nx.imageSmoothingQuality = 'high';
      nx.drawImage(c, 0, 0, ns, ns); c = n; size = ns;
    }
    return new Uint8ClampedArray(c.getContext('2d').getImageData(0, 0, N, N).data);
  }

  function lloyd(labs, assign, cs, iters) {
    for (let it = 0; it < iters; it++) {
      let moved = false;
      for (let j = 0; j < labs.length; j++) {
        let b = 0, bd = Infinity; for (let c = 0; c < cs.length; c++) { const d = d2(labs[j], cs[c]); if (d < bd) { bd = d; b = c; } }
        if (assign[j] !== b) { assign[j] = b; moved = true; }
      }
      const s = cs.map(() => [0, 0, 0, 0]);
      for (let j = 0; j < labs.length; j++) { const a = s[assign[j]]; a[0] += labs[j][0]; a[1] += labs[j][1]; a[2] += labs[j][2]; a[3]++; }
      cs.forEach((c, ci) => { const a = s[ci]; if (a[3]) { c[0] = a[0] / a[3]; c[1] = a[1] / a[3]; c[2] = a[2] / a[3]; } });
      if (!moved) break;
    }
  }

  // The preset-independent part: composite pixels, convert to Lab, k-means++ (fixed seed) and 30 Lloyd iterations.
  // pickPreset computes this once and shares it across all 14 presets.
  function prepare(src, opts) {
    const { k: kMax, alpha: keepAlpha } = opts;
    const rgb = new Float32Array(N * N * 3), opaque = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) {
      const a = src[i * 4 + 3] / 255;
      if (keepAlpha && a < 0.5) continue;
      opaque[i] = 1;
      for (let c = 0; c < 3; c++) rgb[i * 3 + c] = src[i * 4 + c] * a + 255 * (1 - a);
    }
    const idx = []; for (let i = 0; i < N * N; i++) if (opaque[i]) idx.push(i);
    if (!idx.length) return { rgb, opaque, idx, labs: [], cents: [], assign: new Int16Array(0) };

    const labs = idx.map(i => M.rgb2lab(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]));
    const uniq = new Set(idx.map(i => `${rgb[i * 3] | 0},${rgb[i * 3 + 1] | 0},${rgb[i * 3 + 2] | 0}`));
    const k = Math.max(1, Math.min(kMax, uniq.size));

    const R = rng(42), cents = [labs[Math.floor(R() * labs.length)].slice()];
    const dist = new Float64Array(labs.length).fill(Infinity);
    while (cents.length < k) {
      const last = cents[cents.length - 1]; let sum = 0;
      for (let j = 0; j < labs.length; j++) { dist[j] = Math.min(dist[j], d2(labs[j], last)); sum += dist[j]; }
      if (sum === 0) break;
      let r = R() * sum, j = 0; for (; j < labs.length; j++) { r -= dist[j]; if (r <= 0) break; }
      cents.push(labs[Math.min(j, labs.length - 1)].slice());
    }
    const assign = new Int16Array(labs.length).fill(-1);
    lloyd(labs, assign, cents, 30);
    return { rgb, opaque, idx, labs, cents, assign };
  }

  // src: RGBA 32×32 → {slots: 15 slots, grid: Int16Array(1024) of slot index 0..14 or -1, error: mean Lab error}
  // prep (optional) is prepare(src, opts), shared when trying several presets; it is not modified.
  function makePattern(src, opts, base = M.DEFAULT, prep = prepare(src, opts)) {
    const { dither, preferPreset } = opts;
    const { rgb, opaque, idx, labs } = prep;
    let grid = new Int16Array(N * N).fill(-1);
    if (!idx.length) return { slots: M.assignSlots([], base).slots, grid, error: 0 };

    const assign = Int16Array.from(prep.assign);
    const pick = cs => {
      const n = cs.map(() => 0); for (let j = 0; j < labs.length; j++) if (assign[j] >= 0) n[assign[j]]++;
      return M.pickColors(cs.map((lab, i) => ({ lab, n: n[i] })), { preferPreset, base });
    };

    let work = prep.cents.map(c => c.slice());
    let pal;
    for (let round = 0; round < 3; round++) {
      pal = pick(work); work = pal.map(p => p.lab.slice()); assign.fill(-1); lloyd(labs, assign, work, 3);
    }
    pal = pick(work);

    // Assign pixels (optional Floyd–Steinberg dithering at 0.75)
    const err = Float32Array.from(rgb), palLab = pal.map(p => p.lab);
    const nearestPal = lab => { let b = 0, bd = Infinity; for (let c = 0; c < palLab.length; c++) { const d = d2(lab, palLab[c]); if (d < bd) { bd = d; b = c; } } return b; };
    const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x; if (!opaque[i]) continue;
      const r = clamp(err[i * 3]), g = clamp(err[i * 3 + 1]), b = clamp(err[i * 3 + 2]);
      const pi = nearestPal(M.rgb2lab(r, g, b)); grid[i] = pi;
      if (dither) {
        const p = pal[pi].rgb, e = [(r - p[0]) * 0.75, (g - p[1]) * 0.75, (b - p[2]) * 0.75];
        const spread = (dx, dy, w) => { const nx = x + dx, ny = y + dy; if (nx < 0 || nx >= N || ny >= N) return; const j = ny * N + nx; if (!opaque[j]) return; for (let c = 0; c < 3; c++) err[j * 3 + c] += e[c] * w; };
        spread(1, 0, 7 / 16); spread(-1, 1, 3 / 16); spread(0, 1, 5 / 16); spread(1, 1, 1 / 16);
      }
    }

    // Colour error: mean Lab distance between source pixels and their assigned colour (rounded to 0.01 so near-equal presets tie).
    let total = 0; idx.forEach((i, j) => { total += M.labDist(labs[j], palLab[grid[i]]); });
    const error = Math.round(total / idx.length * 100) / 100;

    // Drop unused colours, assign slots, renumber the grid by slot
    const counts = pal.map(() => 0); grid.forEach(g => { if (g >= 0) counts[g]++; });
    const used = pal.map((p, i) => i).filter(i => counts[i] > 0);
    const { slots, slotOfColor } = M.assignSlots(used.map(i => pal[i]), base);
    const remap = new Int16Array(pal.length).fill(-1); used.forEach((pi, n) => { remap[pi] = slotOfColor[n]; });
    grid = grid.map(g => g < 0 ? -1 : remap[g]);
    return { slots, grid, error };
  }

  // Try each in-game preset as the starting palette. Best preset: fewest slots to edit, then closest colours
  // (smallest error), then fewest slider steps, then the lower preset number.
  function pickPreset(src, opts) {
    const prep = prepare(src, opts);
    const results = M.PRESETS.map((base, preset) => {
      const pattern = makePattern(src, opts, base, prep);
      let editCount = 0, totalSteps = 0;
      pattern.slots.forEach((slot, i) => {
        if (!slot.custom) return;
        editCount++;
        totalSteps += base[i].pos ? M.stepDistance(slot.pos, base[i].pos) : M.NO_POSITION_COST;
      });
      return { preset, editCount, totalSteps, error: pattern.error, pattern };
    });
    const order = (a, b) => a.editCount - b.editCount || a.error - b.error || a.totalSteps - b.totalSteps || a.preset - b.preset;
    let best = 0;
    results.forEach((r, i) => { if (order(r, results[best]) < 0) best = i; });
    return { best, results };
  }

  return { N, sampleImage, makePattern, pickPreset };
})();
if (typeof module !== 'undefined') module.exports = Converter;
