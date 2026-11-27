// Saving/loading the drawing state in localStorage. The saved JSON mirrors the in-memory state.
const Store = (() => {
  const KEY = 'atsumori-design-guide-v1';
  const CELLS = 1024;

  const toB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); };
  const fromB64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

  const isPos = p => p && [p.h, p.v, p.b].every(Number.isInteger) && p.h >= 0 && p.h < 30 && p.v >= 0 && p.v < 15 && p.b >= 0 && p.b < 15;
  const isGrid = g => Array.isArray(g) && g.length === CELLS && g.every(x => Number.isInteger(x) && x >= -1 && x <= 14);
  const isSlot = s => s && typeof s.custom === 'boolean' && (s.pos === null || isPos(s.pos)) && !(s.custom && s.pos === null);
  const isPreset = x => Number.isInteger(x) && x >= 0 && x < 14;
  const copyPos = p => p ? { h: p.h, v: p.v, b: p.b } : null;
  const readSettings = s => ({
    k: Number.isInteger(s && s.k) && s.k >= 2 && s.k <= 15 ? s.k : 15,
    fit: s && s.fit === 'contain' ? 'contain' : 'cover',
    dither: !!(s && s.dither),
    alpha: !(s && s.alpha === false),
    preferPreset: s && typeof s.preferPreset === 'boolean' ? s.preferPreset : true,
    preset: s && isPreset(s.preset) ? s.preset : 'auto',
  });
  const readSlot = s => {
    const out = { custom: s.custom, pos: copyPos(s.pos) };
    if (s.doneInGame === true) out.doneInGame = true; // only stored when true
    return out;
  };

  function serialize(st) {
    return JSON.stringify({
      v: 1, src: toB64(new Uint8Array(st.src.buffer, st.src.byteOffset, st.src.byteLength)),
      slots: st.slots.map(readSlot), grid: Array.from(st.grid), done: toB64(st.done),
      settings: readSettings(st.settings),
      nums: st.nums, guides: st.guides, drawerOpen: st.drawerOpen, edited: !!st.edited, presetUsed: st.presetUsed,
    });
  }

  function parse(raw) {
    try {
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || d.v !== 1 || !isGrid(d.grid) || !Array.isArray(d.slots) || d.slots.length !== 15 || !d.slots.every(isSlot)) return null;
      const src = new Uint8ClampedArray(fromB64(d.src)), done = fromB64(d.done);
      if (src.length !== CELLS * 4 || done.length !== CELLS) return null;
      return {
        src, grid: Int16Array.from(d.grid), done, slots: d.slots.map(readSlot), settings: readSettings(d.settings),
        nums: d.nums !== false, guides: d.guides !== false, drawerOpen: d.drawerOpen !== false, edited: d.edited === true,
        presetUsed: isPreset(d.presetUsed) ? d.presetUsed : 0,
      };
    } catch (e) { return null; }
  }

  return { KEY, serialize, parse };
})();
if (typeof module !== 'undefined') module.exports = Store;
