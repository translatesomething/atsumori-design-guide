// Đọc/ghi trạng thái bản vẽ (localStorage) và chuyển dữ liệu từ prototype v1.
const LuuTru = (() => {
  const M = (typeof require === 'function') ? require('./mau.js') : Mau;
  const KEY = 'acnh-to-theo-o-v2', KEY_V1 = 'acnh-to-theo-o-v1';
  const N2 = 1024;

  const toB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); };
  const fromB64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

  const laViTri = p => p && [p.h, p.v, p.b].every(Number.isInteger) && p.h >= 0 && p.h < 30 && p.v >= 0 && p.v < 15 && p.b >= 0 && p.b < 15;
  const gridHopLe = (g, max) => Array.isArray(g) && g.length === N2 && g.every(x => Number.isInteger(x) && x >= -1 && x <= max);
  const laSoBo = x => Number.isInteger(x) && x >= 0 && x < 14;
  const caiDat = (s, uuTienMacDinh) => ({
    k: Number.isInteger(s && s.k) && s.k >= 2 && s.k <= 15 ? s.k : 15,
    fit: s && s.fit === 'contain' ? 'contain' : 'cover',
    dither: !!(s && s.dither),
    alpha: !(s && s.alpha === false),
    uuTien: s && typeof s.uuTien === 'boolean' ? s.uuTien : uuTienMacDinh,
    bo: s && laSoBo(s.bo) ? s.bo : 'auto',
  });

  function ghi(tt) {
    return JSON.stringify({
      v: 2, src: toB64(new Uint8Array(tt.src.buffer, tt.src.byteOffset, tt.src.byteLength)),
      o: tt.o, grid: Array.from(tt.grid), done: toB64(tt.done),
      settings: tt.settings, nums: tt.nums, guides: tt.guides, nganMo: tt.nganMo, daSua: !!tt.daSua, boDung: tt.boDung,
    });
  }

  function doc(raw) {
    try {
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || d.v !== 2 || !gridHopLe(d.grid, 14) || !Array.isArray(d.o) || d.o.length !== 15) return null;
      if (!d.o.every(o => o && typeof o.chinh === 'boolean' && (o.pos === null || laViTri(o.pos)) && !(o.chinh && o.pos === null))) return null;
      const src = new Uint8ClampedArray(fromB64(d.src)), done = fromB64(d.done);
      if (src.length !== N2 * 4 || done.length !== N2) return null;
      return {
        src, o: d.o.map(o => {
          const r = { chinh: o.chinh, pos: o.pos ? { h: o.pos.h, v: o.pos.v, b: o.pos.b } : null };
          if (o.daChinhGame === true) r.daChinhGame = true;
          return r;
        }),
        grid: Int16Array.from(d.grid), done, settings: caiDat(d.settings, true),
        nums: d.nums !== false, guides: d.guides !== false, nganMo: d.nganMo !== false, daSua: d.daSua === true,
        boDung: laSoBo(d.boDung) ? d.boDung : 0,
      };
    } catch (e) { return null; }
  }

  function chuyenV1(raw) {
    try {
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || !Array.isArray(d.pal) || !d.pal.length || d.pal.length > 15 || !d.pal.every(laViTri)) return null;
      if (!gridHopLe(d.grid, d.pal.length - 1)) return null;
      const src = new Uint8ClampedArray(fromB64(d.src)), done = fromB64(d.done);
      if (src.length !== N2 * 4 || done.length !== N2) return null;
      const X = M.MAC_DINH;
      const o = X.map((x, i) => {
        if (i >= d.pal.length) return { chinh: false, pos: x.pos ? { ...x.pos } : null };
        const p = { h: d.pal[i].h, v: d.pal[i].v, b: d.pal[i].b };
        const giong = x.pos && x.pos.h === p.h && x.pos.v === p.v && x.pos.b === p.b;
        return { chinh: !giong, pos: p };
      });
      return {
        src, o, grid: Int16Array.from(d.grid), done, settings: caiDat(d.settings, true),
        nums: d.nums !== false, guides: d.guides !== false, nganMo: true, daSua: false, boDung: 0,
      };
    } catch (e) { return null; }
  }

  return { KEY, KEY_V1, ghi, doc, chuyenV1 };
})();
if (typeof module !== 'undefined') module.exports = LuuTru;
