// Mô hình màu ACNH: bảng màu thanh trượt thật, chọn màu, xếp màu vào 15 ô.
// Vị trí thanh trượt đánh số từ 0: {h:0..29, v:0..14, b:0..14}.
const Mau = (() => {
  const D = (typeof require === 'function') ? require('./bang-mau.js') : { ACNH_BANG_MAU, ACNH_MAC_DINH };
  const T = D.ACNH_BANG_MAU, NV = 15, NB = 15;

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
  const kc = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  const MAC_DINH = D.ACNH_MAC_DINH.map(d => ({ rgb: d.rgb.slice(), pos: d.pos ? { ...d.pos } : null, lab: rgb2lab(...d.rgb) }));

  // Mỗi màu thanh trượt một lần, kèm mọi vị trí cho ra nó (đã sắp theo h, v, b tăng dần).
  const UNG_VIEN = [];
  {
    const byKey = new Map();
    for (let h = 0; h < 30; h++) for (let v = 0; v < NV; v++) for (let b = 0; b < NB; b++) {
      const k = T.substr(((h * NV + v) * NB + b) * 6, 6);
      let c = byKey.get(k);
      if (!c) { const rgb = rgbAt(h, v, b); c = { rgb, lab: rgb2lab(...rgb), positions: [] }; byKey.set(k, c); UNG_VIEN.push(c); }
      c.positions.push({ h, v, b });
    }
  }

  const NGUONG_MAC_DINH = 8;

  function ganNhat(lab) {
    let best = UNG_VIEN[0], bd = Infinity;
    for (const c of UNG_VIEN) { const d = kc(lab, c.lab); if (d < bd) { bd = d; best = c; } }
    return best;
  }

  // centroids: [{lab, n}] → [{rgb, lab, positions, macDinh}] (macDinh = chỉ số ô nếu dùng nguyên màu mặc định, -1 nếu không).
  function chonMau(centroids, opts) {
    const xuatPhat = (opts && opts.xuatPhat) || MAC_DINH, uuTien = !!(opts && opts.uuTien);
    const daDung = new Set(), ketQua = [], daCo = new Set();
    const order = centroids.map((c, i) => i).sort((a, b) => centroids[b].n - centroids[a].n || a - b);
    for (const i of order) {
      const lab = centroids[i].lab;
      let chon = null;
      if (uuTien) {
        let bi = -1, bd = Infinity;
        xuatPhat.forEach((d, j) => { if (daDung.has(j)) return; const dd = kc(lab, d.lab); if (dd <= NGUONG_MAC_DINH && dd < bd) { bd = dd; bi = j; } });
        if (bi >= 0) {
          const d = xuatPhat[bi];
          daDung.add(bi);
          chon = { rgb: d.rgb.slice(), lab: d.lab, positions: d.pos ? [{ ...d.pos }] : [], macDinh: bi };
        }
      }
      if (!chon) { const c = ganNhat(lab); chon = { rgb: c.rgb.slice(), lab: c.lab, positions: c.positions, macDinh: -1 }; }
      const key = chon.rgb.join();
      if (daCo.has(key)) continue;
      daCo.add(key); ketQua.push(chon);
    }
    return ketQua;
  }

  return { rgbAt, rgb2lab, kc, MAC_DINH, UNG_VIEN, NGUONG_MAC_DINH, chonMau };
})();
if (typeof module !== 'undefined') module.exports = Mau;
