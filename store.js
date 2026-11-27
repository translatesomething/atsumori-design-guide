// Saving/loading the drawing state (localStorage) and migrating data from the v1 prototype.
//
// The saved JSON keeps the field names used since v2 shipped, so existing users keep their progress:
//   o[i] {chinh, pos, daChinhGame}  ↔  slots[i] {custom, pos, doneInGame}
//   settings.uuTien / settings.bo   ↔  settings.preferPreset / settings.preset
//   nganMo / daSua / boDung         ↔  drawerOpen / edited / presetUsed
const Store = (() => {
  const C = (typeof require === 'function') ? require('./color.js') : Color;
  const KEY = 'acnh-to-theo-o-v2', KEY_V1 = 'acnh-to-theo-o-v1';
  const CELLS = 1024;

  const toB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); };
  const fromB64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

  const isPos = p => p && [p.h, p.v, p.b].every(Number.isInteger) && p.h >= 0 && p.h < 30 && p.v >= 0 && p.v < 15 && p.b >= 0 && p.b < 15;
  const isGrid = (g, max) => Array.isArray(g) && g.length === CELLS && g.every(x => Number.isInteger(x) && x >= -1 && x <= max);
  const isPreset = x => Number.isInteger(x) && x >= 0 && x < 14;
  const copyPos = p => p ? { h: p.h, v: p.v, b: p.b } : null;
  const readSettings = s => ({
    k: Number.isInteger(s && s.k) && s.k >= 2 && s.k <= 15 ? s.k : 15,
    fit: s && s.fit === 'contain' ? 'contain' : 'cover',
    dither: !!(s && s.dither),
    alpha: !(s && s.alpha === false),
    preferPreset: s && typeof s.uuTien === 'boolean' ? s.uuTien : true,
    preset: s && isPreset(s.bo) ? s.bo : 'auto',
  });

  function serialize(st) {
    return JSON.stringify({
      v: 2, src: toB64(new Uint8Array(st.src.buffer, st.src.byteOffset, st.src.byteLength)),
      o: st.slots.map(s => {
        const o = { chinh: s.custom, pos: s.pos };
        if (s.doneInGame === true) o.daChinhGame = true;
        return o;
      }),
      grid: Array.from(st.grid), done: toB64(st.done),
      settings: { k: st.settings.k, fit: st.settings.fit, dither: st.settings.dither, alpha: st.settings.alpha,
        uuTien: st.settings.preferPreset, bo: st.settings.preset },
      nums: st.nums, guides: st.guides, nganMo: st.drawerOpen, daSua: !!st.edited, boDung: st.presetUsed,
    });
  }

  function parse(raw) {
    try {
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || d.v !== 2 || !isGrid(d.grid, 14) || !Array.isArray(d.o) || d.o.length !== 15) return null;
      if (!d.o.every(o => o && typeof o.chinh === 'boolean' && (o.pos === null || isPos(o.pos)) && !(o.chinh && o.pos === null))) return null;
      const src = new Uint8ClampedArray(fromB64(d.src)), done = fromB64(d.done);
      if (src.length !== CELLS * 4 || done.length !== CELLS) return null;
      return {
        src, grid: Int16Array.from(d.grid), done,
        slots: d.o.map(o => {
          const s = { custom: o.chinh, pos: copyPos(o.pos) };
          if (o.daChinhGame === true) s.doneInGame = true;
          return s;
        }),
        settings: readSettings(d.settings),
        nums: d.nums !== false, guides: d.guides !== false, drawerOpen: d.nganMo !== false, edited: d.daSua === true,
        presetUsed: isPreset(d.boDung) ? d.boDung : 0,
      };
    } catch (e) { return null; }
  }

  // v1 stored up to 15 slider positions (palette sorted by cell count); colour i stays in slot i,
  // because v1 told users to set colours 1–15 into slots 1–15 in that order.
  function migrateV1(raw) {
    try {
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || !Array.isArray(d.pal) || !d.pal.length || d.pal.length > 15 || !d.pal.every(isPos)) return null;
      if (!isGrid(d.grid, d.pal.length - 1)) return null;
      const src = new Uint8ClampedArray(fromB64(d.src)), done = fromB64(d.done);
      if (src.length !== CELLS * 4 || done.length !== CELLS) return null;
      const slots = C.DEFAULT.map((base, i) => {
        if (i >= d.pal.length) return { custom: false, pos: copyPos(base.pos) };
        const p = copyPos(d.pal[i]);
        const same = base.pos && base.pos.h === p.h && base.pos.v === p.v && base.pos.b === p.b;
        return { custom: !same, pos: p };
      });
      return {
        src, grid: Int16Array.from(d.grid), done, slots, settings: readSettings(d.settings),
        nums: d.nums !== false, guides: d.guides !== false, drawerOpen: true, edited: false, presetUsed: 0,
      };
    } catch (e) { return null; }
  }

  return { KEY, KEY_V1, serialize, parse, migrateV1 };
})();
if (typeof module !== 'undefined') module.exports = Store;
