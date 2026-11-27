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
