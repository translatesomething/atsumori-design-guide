const test = require('node:test'), assert = require('node:assert');
const Mau = require('../mau.js');
const lab = rgb => Mau.rgb2lab(...rgb);

test('rgbAt', () => assert.deepStrictEqual(Mau.rgbAt(0, 14, 14), [230, 6, 6]));

test('ứng viên bỏ trùng, giữ đủ vị trí', () => {
  assert.strictEqual(Mau.UNG_VIEN.length, 5837);
  const xam = Mau.UNG_VIEN.find(c => c.rgb.join() === '230,230,230');
  assert.strictEqual(xam.positions.length, 30);
  assert.deepStrictEqual(xam.positions[0], { h: 0, v: 0, b: 14 });
});

test('ưu tiên mặc định trong ngưỡng', () => {
  const r = Mau.chonMau([{ lab: lab([230, 40, 40]), n: 10 }], { uuTien: true });
  assert.strictEqual(r[0].macDinh, 0);
});

test('ngoài ngưỡng thì lấy màu thanh trượt gần nhất (E60606 cách đỏ mặc định 12.8)', () => {
  const r = Mau.chonMau([{ lab: lab([230, 6, 6]), n: 10 }], { uuTien: true });
  assert.strictEqual(r[0].macDinh, -1);
  assert.deepStrictEqual(r[0].rgb, [230, 6, 6]);
});

test('đen: bật ưu tiên → ô 15; tắt → màu thanh trượt 01060A', () => {
  assert.strictEqual(Mau.chonMau([{ lab: lab([0, 0, 0]), n: 5 }], { uuTien: true })[0].macDinh, 14);
  const r = Mau.chonMau([{ lab: lab([0, 0, 0]), n: 5 }], { uuTien: false });
  assert.strictEqual(r[0].macDinh, -1);
  assert.deepStrictEqual(r[0].rgb, [1, 6, 10]);
});

test('mỗi màu mặc định dùng tối đa một lần; nhóm lớn được chọn trước; bỏ màu trùng', () => {
  const r = Mau.chonMau([{ lab: lab([231, 41, 41]), n: 1 }, { lab: lab([230, 40, 40]), n: 9 }], { uuTien: true });
  assert.strictEqual(r.filter(c => c.macDinh === 0).length, 1);
  const r2 = Mau.chonMau([{ lab: lab([230, 6, 6]), n: 3 }, { lab: lab([230, 6, 6]), n: 2 }], { uuTien: false });
  assert.strictEqual(r2.length, 1);
});

// ---- Task 3: xếp màu vào 15 ô ----
const m = (rgb, positions, macDinh = -1) => ({ rgb, lab: Mau.rgb2lab(...rgb), positions, macDinh });

test('màu mặc định và màu trùng màu mặc định nằm đúng ô, không cần chỉnh', () => {
  const xam = Mau.UNG_VIEN.find(c => c.rgb.join() === '230,230,230');
  const r = Mau.xepO([m([230, 40, 40], [{ h: 0, v: 12, b: 14 }], 0), m(xam.rgb, xam.positions)]);
  assert.deepStrictEqual(r.oCuaMau, [0, 12]);
  assert.ok(r.o.every(o => o.chinh === false));
});

test('màu cần chỉnh vào ô gần nhất về số nấc', () => {
  const r = Mau.xepO([m([230, 6, 6], [{ h: 0, v: 14, b: 14 }])]);
  assert.deepStrictEqual(r.oCuaMau, [0]);
  assert.deepStrictEqual(r.o[0], { chinh: true, pos: { h: 0, v: 14, b: 14 } });
});

test('xám ở ô 8 hiện Hue gần Hue mặc định của ô (Review Focus 5)', () => {
  const den = Mau.UNG_VIEN.find(c => c.rgb.join() === '13,13,13');
  assert.deepStrictEqual(Mau.viTriGanNhat(den.positions, { h: 20, v: 11, b: 14 }), { h: 20, v: 0, b: 0 });
});

test('không dùng ô 15 khi còn ô khác trống', () => {
  const ung = Mau.UNG_VIEN.filter((_, i) => i % 400 === 7).slice(0, 14).map(c => m(c.rgb, c.positions));
  assert.strictEqual(ung.length, 14);
  assert.ok(!Mau.xepO(ung).oCuaMau.includes(14));
});

test('xếp tối ưu: tổng số nấc bằng vét cạn với 1–4 màu', () => {
  const X = Mau.MAC_DINH, defKeys = new Set(X.map(d => d.rgb.join()));
  const cost = (c, o) => X[o].pos === null ? 1000 : Mau.soNac(Mau.viTriGanNhat(c.positions, X[o].pos), X[o].pos);
  const best = (cs, used) => {
    if (!cs.length) return 0;
    let b = Infinity;
    for (let o = 0; o < 15; o++) if (!used.has(o)) { used.add(o); b = Math.min(b, cost(cs[0], o) + best(cs.slice(1), used)); used.delete(o); }
    return b;
  };
  let checked = 0;
  for (let j = 0; j < 20; j++) {
    const cs = [];
    for (let t = 0; t <= 1 + j % 4 - 1; t++) cs.push(Mau.UNG_VIEN[(j * 977 + t * 131) % Mau.UNG_VIEN.length]);
    if (cs.some(c => defKeys.has(c.rgb.join()))) continue;
    const ms = cs.map(c => m(c.rgb, c.positions));
    const r = Mau.xepO(ms);
    const got = r.oCuaMau.reduce((s, o, i) => s + cost(ms[i], o), 0);
    assert.strictEqual(got, best(ms, new Set()), `bộ ${j}`);
    checked++;
  }
  assert.ok(checked >= 15);
});

test('trangThaiO', () => {
  assert.strictEqual(Mau.trangThaiO({ chinh: true, pos: null }, 0), 'khong-dung');
  assert.strictEqual(Mau.trangThaiO({ chinh: true, pos: { h: 0, v: 0, b: 0 } }, 3), 'can-chinh');
  assert.strictEqual(Mau.trangThaiO({ chinh: false, pos: null }, 3), 'dung-ngay');
});

test('mauCuaO', () => {
  assert.deepStrictEqual(Mau.mauCuaO({ chinh: false, pos: null }, 14), [0, 0, 0]);
  assert.deepStrictEqual(Mau.mauCuaO({ chinh: true, pos: { h: 0, v: 14, b: 14 } }, 3), [230, 6, 6]);
});

// ---- Final review: chỉnh nấc ----
test('datNac: bấm đúng nấc đang chọn không đổi gì', () => {
  const o = { chinh: false, pos: { h: 0, v: 0, b: 14 } };
  assert.strictEqual(Mau.datNac(o, 12, 'b', 14), o);
});
test('datNac: kéo đi rồi kéo về đúng vị trí mặc định thì hết "cần chỉnh"', () => {
  const o1 = Mau.datNac({ chinh: false, pos: { h: 0, v: 0, b: 14 } }, 12, 'b', 10);
  assert.deepStrictEqual(o1, { chinh: true, pos: { h: 0, v: 0, b: 10 } });
  assert.deepStrictEqual(Mau.datNac(o1, 12, 'b', 14), { chinh: false, pos: { h: 0, v: 0, b: 14 } });
});
test('oMacDinh: trả về bản sao màu mặc định, ô 15 có pos null', () => {
  const o = Mau.oMacDinh(0);
  assert.deepStrictEqual(o, { chinh: false, pos: { h: 0, v: 12, b: 14 } });
  o.pos.h = 9; assert.strictEqual(Mau.MAC_DINH[0].pos.h, 0);
  assert.deepStrictEqual(Mau.oMacDinh(14), { chinh: false, pos: null });
});

// ---- Hàng ô màu theo tiến trình chỉnh trong game ----
test('mauHienThiO: cần chỉnh chưa đánh dấu → nền mặc định + chấm màu đích', () => {
  assert.deepStrictEqual(Mau.mauHienThiO({ chinh: true, pos: { h: 0, v: 14, b: 14 } }, 0, 5), { nen: [230, 40, 40], dich: [230, 6, 6] });
});
test('mauHienThiO: đã chỉnh trong game → nền màu đích, không chấm', () => {
  assert.deepStrictEqual(Mau.mauHienThiO({ chinh: true, pos: { h: 0, v: 14, b: 14 }, daChinhGame: true }, 0, 5), { nen: [230, 6, 6], dich: null });
});
test('mauHienThiO: ô không dùng dù đã sửa vẫn hiện màu mặc định', () => {
  assert.deepStrictEqual(Mau.mauHienThiO({ chinh: true, pos: { h: 0, v: 14, b: 14 } }, 0, 0), { nen: [230, 40, 40], dich: null });
});
test('mauHienThiO: ô 15 đen cần chỉnh', () => {
  assert.deepStrictEqual(Mau.mauHienThiO({ chinh: true, pos: { h: 0, v: 0, b: 0 } }, 14, 3), { nen: [0, 0, 0], dich: [13, 13, 13] });
});
test('datNac: đổi nấc thì bỏ đánh dấu đã chỉnh trong game', () => {
  const o = Mau.datNac({ chinh: true, pos: { h: 0, v: 14, b: 14 }, daChinhGame: true }, 0, 'h', 3);
  assert.strictEqual(o.daChinhGame, undefined);
  assert.deepStrictEqual(o, { chinh: true, pos: { h: 3, v: 14, b: 14 } });
});

// ---- 14 bộ màu ----
test('BO_MAU: 14 bộ, bộ 1 là MAC_DINH', () => {
  assert.strictEqual(Mau.BO_MAU.length, 14);
  assert.strictEqual(Mau.BO_MAU[0], Mau.MAC_DINH);
  assert.ok(Mau.BO_MAU[13][2].lab);
});
