// Test thử thách hằng ngày (docs/giai-do.md mục 3): ngày, chuỗi ngày, và đề giống nhau trên mọi máy.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { DAILY_GAMES, dailySeed, dayKey, dayLabel, streakOf } from '../libs/daily.ts';
import { CONFIGS, findHint, newOpenedGame, numbersOf, openCell, parseState, tapCell } from '../libs/engines/domin/engine.ts';
import { countSolutions } from '../libs/engines/sudoku/logic.ts';
import { generate } from '../libs/engines/sudoku/generate.ts';

const DAY = '2026-12-29';

test('ngày: theo giờ của máy, nhãn có thứ', () => {
  assert.equal(dayKey(new Date(2026, 11, 29, 0, 0, 0)), DAY);
  assert.equal(dayKey(new Date(2026, 11, 29, 23, 59, 59)), DAY);
  assert.equal(dayKey(new Date(2027, 0, 5)), '2027-01-05');
  assert.equal(dayLabel(DAY), '29/12');
  const names = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  for (let k = 0; k < 800; k++) {
    const d = new Date(2026, 0, 1 + k);
    assert.equal(dayLabel(dayKey(d), true), `${names[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`);
  }
});

test('chuỗi ngày: hôm nay chưa chơi thì chưa đứt, bỏ trọn một ngày thì đứt', () => {
  assert.deepEqual(streakOf([], DAY), { current: 0, longest: 0, total: 0 });
  assert.deepEqual(streakOf([DAY], DAY), { current: 1, longest: 1, total: 1 });
  assert.deepEqual(streakOf(['2026-12-28', '2026-12-27'], DAY), { current: 2, longest: 2, total: 2 });
  assert.deepEqual(streakOf(['2026-12-27', '2026-12-26'], DAY), { current: 0, longest: 2, total: 2 });
  // Hai đề cùng ngày tính một ngày; thứ tự không quan trọng.
  assert.deepEqual(streakOf([DAY, '2026-12-28', DAY, '2026-12-20', '2026-12-19', '2026-12-18', '2026-12-18'], DAY), { current: 2, longest: 3, total: 5 });
  // Qua năm, qua tháng 2 năm thường và năm nhuận.
  assert.equal(streakOf(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01').current, 3);
  assert.equal(streakOf(['2027-02-28', '2027-03-01'], '2027-03-01').current, 2);
  assert.equal(streakOf(['2028-02-28', '2028-03-01'], '2028-03-01').current, 1);
  assert.equal(streakOf(['2028-02-28', '2028-02-29', '2028-03-01'], '2028-03-01').current, 3);
  // Từng chỉnh ngày sang tương lai rồi chỉnh lại: không làm sai chuỗi hiện tại.
  assert.equal(streakOf(['2027-05-01', DAY], DAY).current, 1);
});

test('hạt của đề: khác nhau giữa các ngày và giữa hai game', () => {
  const seeds = new Set<number>();
  for (let k = 0; k < 1000; k++) for (const g of DAILY_GAMES) seeds.add(dailySeed(g, dayKey(new Date(2026, 0, 1 + k))));
  assert.equal(seeds.size, 2000);
});

// Đề của một ngày mẫu. Test này sai nghĩa là đề của mọi ngày đã đổi: nếu cố ý sửa cách tạo đề thì tăng DAILY_VERSION
// trong libs/daily.ts rồi ghi lại giá trị mới ở đây.
test('đề của ngày mẫu không đổi', () => {
  assert.equal(generate('medium', dailySeed('sudoku', DAY)).given.join(''), '700080209020603000130007600300100900060090080004008006009800062000409010603010008');
  assert.equal(newOpenedGame('medium', dailySeed('domin', DAY)).mines.join(' '), '10 16 18 22 25 33 48 52 53 59 63 83 92 93 98 113 115 120 121 126 132 136');
});

test('đề của 60 ngày: Sudoku có một lời giải; dò mìn mở sẵn giữa bàn, không trúng mìn, suy luận được tới hết', () => {
  const { cols, rows } = CONFIGS.medium;
  const center = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
  for (let k = 0; k < 60; k++) {
    const day = dayKey(new Date(2026, 11, 29 + k));
    assert.equal(countSolutions(generate('medium', dailySeed('sudoku', day)).given), 1);
    let s = newOpenedGame('medium', dailySeed('domin', day));
    assert.equal(s.status, 'playing');
    assert.equal(s.mayGuess, false);
    assert.equal(numbersOf(CONFIGS.medium, s.mines)[center], 0);
    assert.deepEqual(s, openCell({ ...s, cells: s.cells.map(() => 0), mines: [], status: 'ready' }, center));
    assert.deepEqual(parseState(JSON.parse(JSON.stringify(s))), s);
    while (s.status === 'playing') {
      const h = findHint(s)!;
      assert.notEqual(h.rule, 'guess');
      s = tapCell(s, h.cell, 'open');
    }
    assert.equal(s.status, 'won');
  }
});
