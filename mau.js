// Mô hình màu ACNH: bảng màu thanh trượt thật, chọn màu, xếp màu vào 15 ô.
// Vị trí thanh trượt đánh số từ 0: {h:0..29, v:0..14, b:0..14}.
const Mau = (() => {
  const D = (typeof require === 'function') ? require('./bang-mau.js') : { ACNH_BANG_MAU, ACNH_BO_MAU, ACNH_MAC_DINH };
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

  // 14 bộ màu có sẵn trong game; bộ 1 (chỉ số 0) là bảng màu mặc định khi mở design trống mới.
  const BO_MAU = D.ACNH_BO_MAU.map(bo => bo.map(d => ({ rgb: d.rgb.slice(), pos: d.pos ? { ...d.pos } : null, lab: rgb2lab(...d.rgb) })));
  const MAC_DINH = BO_MAU[0];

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

  // ---- Xếp màu vào 15 ô ----
  const CHI_PHI_O_KHONG_VI_TRI = 1000;
  const soNac = (a, b) => Math.abs(a.h - b.h) + Math.abs(a.v - b.v) + Math.abs(a.b - b.b);
  function viTriGanNhat(positions, from) {
    if (!from) return { ...positions[0] };
    let best = positions[0], bd = Infinity;
    for (const p of positions) { const d = soNac(p, from); if (d < bd) { bd = d; best = p; } }
    return { ...best };
  }

  // Hungarian (tối thiểu hóa), a là ma trận n×m với n ≤ m; trả về cột được gán cho mỗi hàng.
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

  // mauBanVe: [{rgb, positions, macDinh}] → {o: [{chinh, pos}] × 15, oCuaMau: chỉ số ô của từng màu}
  function xepO(mauBanVe, xuatPhat = MAC_DINH) {
    const o = new Array(15).fill(null), oCuaMau = new Array(mauBanVe.length).fill(-1);
    const conLai = [];
    mauBanVe.forEach((c, i) => {
      if (c.macDinh >= 0 && !o[c.macDinh]) { o[c.macDinh] = { chinh: false, pos: xuatPhat[c.macDinh].pos }; oCuaMau[i] = c.macDinh; }
      else conLai.push(i);
    });
    const canChinh = [];
    for (const i of conLai) {
      const key = mauBanVe[i].rgb.join();
      const j = xuatPhat.findIndex((d, k) => !o[k] && d.rgb.join() === key);
      if (j >= 0) { o[j] = { chinh: false, pos: xuatPhat[j].pos }; oCuaMau[i] = j; }
      else canChinh.push(i);
    }
    if (canChinh.length) {
      const trong = []; for (let k = 0; k < 15; k++) if (!o[k]) trong.push(k);
      const cost = canChinh.map(i => trong.map(k => {
        const from = xuatPhat[k].pos, ps = mauBanVe[i].positions;
        if (!from) return CHI_PHI_O_KHONG_VI_TRI;
        return soNac(viTriGanNhat(ps, from), from);
      }));
      hungarian(cost).forEach((col, r) => {
        const i = canChinh[r], k = trong[col];
        o[k] = { chinh: true, pos: viTriGanNhat(mauBanVe[i].positions, xuatPhat[k].pos) };
        oCuaMau[i] = k;
      });
    }
    for (let k = 0; k < 15; k++) if (!o[k]) o[k] = { chinh: false, pos: xuatPhat[k].pos };
    return { o, oCuaMau };
  }

  const cungViTri = (a, b) => !!a && !!b && a.h === b.h && a.v === b.v && a.b === b.b;
  // Ô i về đúng màu xuất phát (bản sao, không dùng chung object).
  const oMacDinh = (i, xuatPhat = MAC_DINH) => ({ chinh: false, pos: xuatPhat[i].pos ? { ...xuatPhat[i].pos } : null });
  // Đặt thanh k (h/v/b) của ô i về nấc val. Bấm lại nấc đang chọn thì không đổi;
  // vị trí trùng vị trí xuất phát thì ô trở lại "không cần chỉnh".
  function datNac(o, i, k, val, xuatPhat = MAC_DINH) {
    if (o.pos && o.pos[k] === val) return o;
    const pos = { ...(o.pos || { h: 0, v: 0, b: 0 }), [k]: val };
    return { chinh: !cungViTri(pos, xuatPhat[i].pos), pos };
  }

  const mauCuaO = (o, i, xuatPhat = MAC_DINH) => o.chinh ? rgbAt(o.pos.h, o.pos.v, o.pos.b) : xuatPhat[i].rgb.slice();
  const trangThaiO = (o, soO) => soO === 0 ? 'khong-dung' : o.chinh ? 'can-chinh' : 'dung-ngay';
  // Màu ô i đang có trong game: ô cần chỉnh mà chưa chỉnh trong game vẫn mang màu xuất phát,
  // kèm `dich` là màu cần đổi thành; ô không dùng luôn giữ màu xuất phát.
  function mauHienThiO(o, i, soO, xuatPhat = MAC_DINH) {
    if (trangThaiO(o, soO) !== 'can-chinh') return { nen: xuatPhat[i].rgb.slice(), dich: null };
    const dich = mauCuaO(o, i, xuatPhat);
    return o.daChinhGame === true ? { nen: dich, dich: null } : { nen: xuatPhat[i].rgb.slice(), dich };
  }

  return { rgbAt, rgb2lab, kc, BO_MAU, MAC_DINH, UNG_VIEN, NGUONG_MAC_DINH, chonMau, soNac, viTriGanNhat, xepO, mauCuaO, trangThaiO, oMacDinh, datNac, mauHienThiO };
})();
if (typeof module !== 'undefined') module.exports = Mau;
