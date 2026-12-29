// Test luật, bộ suy luận và gợi ý của dò mìn (docs/luat-do-min.md mục 8).
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  CLOSED,
  CONFIGS,
  type Difficulty,
  FLAG,
  OPEN,
  type State,
  type View,
  deduce,
  findHint,
  holdCell,
  minesLeft,
  neighborsOf,
  newGame,
  numbersOf,
  openAround,
  openCell,
  parseState,
  placeMines,
  progressOf,
  solvable,
  tapCell,
  toggleFlag,
} from '../libs/engines/domin/engine.ts';
import { nextRng, rngValue } from '../libs/rng.ts';
import { formatTime } from '../libs/format.ts';

const LEVELS: Difficulty[] = ['easy', 'medium', 'hard'];
/** Dãy số ngẫu nhiên lặp lại được. */
function random(seed: number) {
  let s = seed | 0;
  return (n: number) => Math.floor(rngValue((s = nextRng(s))) * n);
}
/** Ván mức Dễ (9×9) có sẵn mìn ở `mines` (đủ 10 mìn thì thêm ở hàng cuối), đang chơi, chưa mở ô nào. */
function withMines(mines: number[], over: Partial<State> = {}): State {
  const all = [...mines];
  for (let i = 80; all.length < 10; i--) if (!all.includes(i)) all.push(i);
  return { ...newGame('easy', false, 1), mines: all.sort((a, b) => a - b), status: 'playing', ...over };
}

test('ô kề: góc 3, cạnh 5, giữa 8, và luôn hai chiều', () => {
  for (const d of LEVELS) {
    const { cols, rows } = CONFIGS[d];
    const near = neighborsOf(CONFIGS[d]);
    assert.equal(near[0].length, 3);
    assert.equal(near[1].length, 5);
    assert.equal(near[cols * rows - 1].length, 3);
    assert.equal(near[cols + 1].length, 8);
    near.forEach((list, i) => list.forEach((j) => assert.ok(near[j].includes(i))));
  }
});

test('lần chạm đầu ở mọi ô: đủ mìn, không có mìn ở ô đó và quanh nó, mở ra một vùng; số khớp đếm trực tiếp', () => {
  for (const d of LEVELS) {
    const cfg = CONFIGS[d];
    for (let first = 0; first < cfg.cols * cfg.rows; first++) {
      const s = openCell(newGame(d, false, first * 31 + 7), first);
      assert.equal(s.mines.length, cfg.mines);
      assert.equal(new Set(s.mines).size, cfg.mines);
      const near = neighborsOf(cfg);
      for (const i of [first, ...near[first]]) {
        assert.ok(!s.mines.includes(i));
        assert.equal(s.cells[i], OPEN);
      }
      const nums = numbersOf(cfg, s.mines);
      nums.forEach((v, i) => assert.equal(v, s.mines.includes(i) ? -1 : near[i].filter((j) => s.mines.includes(j)).length));
    }
  }
});

test('vùng mở: đúng vùng trống nối liền và viền số; không mở ô có cờ', () => {
  const rnd = random(5);
  for (let k = 0; k < 200; k++) {
    const d = LEVELS[k % 3];
    const cfg = CONFIGS[d];
    const total = cfg.cols * cfg.rows;
    let s = newGame(d, false, k);
    for (let f = 0; f < 6; f++) s = toggleFlag(s, rnd(total));
    const first = rnd(total);
    if (s.cells[first] === FLAG) s = toggleFlag(s, first);
    const after = openCell(s, first);
    const nums = numbersOf(cfg, after.mines);
    // Cách tính thẳng: lặp tới khi không mở thêm được.
    const want = s.cells.slice();
    want[first] = OPEN;
    for (let changed = true; changed; ) {
      changed = false;
      neighborsOf(cfg).forEach((list, i) => {
        if (want[i] === CLOSED && list.some((j) => want[j] === OPEN && nums[j] === 0)) {
          want[i] = OPEN;
          changed = true;
        }
      });
    }
    if (after.status === 'playing') assert.deepEqual(after.cells, want);
  }
});

test('trúng mìn thì thua; ô có cờ và ô đã mở thì chạm không có tác dụng; hết ván thì không đi được nữa', () => {
  // Ô 1 nằm giữa hai mìn 0 và 2 nên không tự mở: ván chưa xong.
  const s = openCell(withMines([0, 2]), 40);
  assert.equal(s.status, 'playing');
  assert.equal(openCell(toggleFlag(s, 0), 0).status, 'playing');
  assert.equal(openCell(s, 40), s);
  const lost = openCell(s, 0);
  assert.equal(lost.status, 'lost');
  assert.equal(lost.hit, 0);
  assert.equal(openCell(lost, 1), lost);
  assert.equal(toggleFlag(lost, 1), lost);
  assert.equal(openAround(lost, 40), lost);
  assert.equal(findHint(lost), null);
});

test('cờ: cắm, bỏ, đếm số mìn còn lại (âm khi cắm thừa); không cắm được lên ô đã mở', () => {
  let s = openCell(newGame('easy', false, 3), 0);
  const closed = s.cells.flatMap((c, i) => (c === CLOSED ? [i] : []));
  for (const i of closed.slice(0, 11)) s = toggleFlag(s, i);
  assert.equal(minesLeft(s), closed.length >= 11 ? -1 : 10 - closed.length);
  s = toggleFlag(s, closed[0]);
  assert.equal(s.cells[closed[0]], CLOSED);
  assert.equal(toggleFlag(s, 0), s);
});

test('mở nhanh: thiếu cờ thì không làm gì, đủ cờ đúng thì mở hết, cờ sai thì thua', () => {
  // Mìn ở ô 0. Mở ô 10 (số 1).
  const s = openCell(withMines([0]), 10);
  assert.equal(numbersOf(CONFIGS.easy, s.mines)[10], 1);
  assert.equal(openAround(s, 10), s);
  const ok = openAround(toggleFlag(s, 0), 10);
  for (const i of [1, 2, 9, 11, 18, 19, 20]) assert.equal(ok.cells[i], OPEN);
  assert.equal(ok.cells[0], FLAG);
  assert.notEqual(ok.status, 'lost');
  const bad = openAround(toggleFlag(s, 1), 10);
  assert.equal(bad.status, 'lost');
  assert.equal(bad.hit, 0);
  assert.equal(bad.cells[2], OPEN);
  // Thừa cờ: không mở.
  const extra = toggleFlag(toggleFlag(s, 0), 1);
  assert.equal(openAround(extra, 10), extra);
});

test('chạm và giữ theo nút "Mở" / "Cắm cờ" (docs/luat-do-min.md mục 4)', () => {
  const s = openCell(withMines([0, 2]), 40);
  // Ô đóng 1.
  assert.equal(tapCell(s, 1, 'open').cells[1], OPEN);
  assert.equal(holdCell(s, 1, 'open').cells[1], FLAG);
  assert.equal(tapCell(s, 1, 'flag').cells[1], FLAG);
  assert.equal(holdCell(s, 1, 'flag').cells[1], OPEN);
  // Ô có cờ: ở nút "Mở" chạm không có tác dụng, giữ thì bỏ cờ; ở nút "Cắm cờ" thì ngược lại.
  const f = toggleFlag(s, 1);
  assert.equal(tapCell(f, 1, 'open'), f);
  assert.equal(holdCell(f, 1, 'open').cells[1], CLOSED);
  assert.equal(tapCell(f, 1, 'flag').cells[1], CLOSED);
  assert.equal(holdCell(f, 1, 'flag'), f);
  // Ô số 10 có 2 mìn (0 và 2): đủ cờ thì chạm mở nốt ô 1, ở cả hai nút.
  const two = toggleFlag(toggleFlag(s, 0), 2);
  for (const mode of ['open', 'flag'] as const) {
    assert.equal(tapCell(s, 10, mode), s);
    assert.equal(tapCell(two, 10, mode).cells[1], OPEN);
    assert.equal(holdCell(two, 10, mode), two);
  }
});

test('thắng khi mở hết ô an toàn, không cần cắm cờ; app tự cắm nốt', () => {
  for (const d of LEVELS) {
    let s = openCell(newGame(d, false, 11), 0);
    for (let i = 0; i < s.cells.length; i++) if (!s.mines.includes(i)) s = openCell(s, i);
    assert.equal(s.status, 'won');
    assert.equal(minesLeft(s), 0);
    assert.equal(progressOf(s), 100);
    assert.ok(s.mines.every((m) => s.cells[m] === FLAG));
  }
});

test('bộ suy luận không bao giờ kết luận sai (1.000 bàn, mở thêm ô ngẫu nhiên khi bí)', () => {
  const rnd = random(99);
  let steps = 0;
  for (let k = 0; k < 1000; k++) {
    const cfg = CONFIGS[LEVELS[k % 3]];
    const total = cfg.cols * cfg.rows;
    const { mines } = placeMines(cfg, rnd(total), k, false);
    const nums = numbersOf(cfg, mines);
    const isMine = new Set(mines);
    const seen = new Array<number>(total).fill(-1);
    const known = new Uint8Array(total);
    const view: View = { ...cfg, nums: seen };
    for (let guard = 0; guard < 2000; guard++) {
      const d = deduce(view, known, rnd(total));
      if (d) {
        steps++;
        assert.ok(d.cells.length > 0);
        for (const c of d.cells) {
          assert.equal(seen[c], -1);
          assert.equal(isMine.has(c), d.mine, `bàn ${k}, luật ${d.rule}`);
          if (d.mine) known[c] = 2;
          else seen[c] = nums[c];
        }
        continue;
      }
      const rest = seen.flatMap((v, i) => (v === -1 && !isMine.has(i) ? [i] : []));
      if (!rest.length) break;
      const c = rest[rnd(rest.length)];
      seen[c] = nums[c];
    }
  }
  assert.ok(steps > 20000, `số bước: ${steps}`);
});

test('từng cách suy luận: một số, so hai số, đếm mìn còn lại', () => {
  const cfg = { cols: 4, rows: 2, mines: 1 };
  const none = new Uint8Array(8);
  // Hàng trên đóng, hàng dưới mở.
  const row = (a: number[]): View => ({ ...cfg, nums: [-1, -1, -1, -1, ...a] });
  // 1 2 2 1 → hai ô giữa là mìn: so hai số.
  const pair = deduce({ ...row([1, 2, 2, 1]), mines: 2 }, none);
  assert.equal(pair?.rule, 'pair');
  // Số 2 ở góc chỉ có 2 ô đóng: cả hai là mìn.
  assert.deepEqual(deduce({ ...row([2, 2, 1, 0]), mines: 2 }, none), { cells: [0, 1], mine: true, from: [4], rule: 'single' });
  // Đã biết ô 0 là mìn: số 1 ở góc đã đủ.
  const known = new Uint8Array(8);
  known[0] = 2;
  assert.deepEqual(deduce(row([1, 1, 0, 0]), known), { cells: [1], mine: false, from: [4], rule: 'single' });
  // Không có số nào quanh các ô còn lại, nhưng đã biết hết mìn.
  const far: View = { cols: 5, rows: 1, mines: 1, nums: [1, -1, -1, -1, -1] };
  const k2 = new Uint8Array(5);
  k2[1] = 2;
  assert.deepEqual(deduce(far, k2), { cells: [2, 3, 4], mine: false, from: [], rule: 'count' });
  // Không suy ra được gì.
  assert.equal(deduce({ cols: 3, rows: 1, mines: 1, nums: [-1, 1, -1] }, new Uint8Array(3)), null);
});

for (const d of LEVELS) {
  test(`Không cần đoán (${d}): 200 bàn, chỉ làm theo gợi ý là thắng, không lần nào phải đoán`, () => {
    const total = CONFIGS[d].cols * CONFIGS[d].rows;
    const rnd = random(d.length);
    for (let k = 0; k < 200; k++) {
      const first = rnd(total);
      let s = newGame(d, true, k * 7 + 1);
      // Cắm cờ trước lần chạm đầu: cờ nằm trong vùng trống nên các ô đó không tự mở.
      if (k % 5 === 0) for (const i of neighborsOf(CONFIGS[d])[first].slice(0, 3)) s = toggleFlag(s, i);
      s = openCell(s, first);
      assert.equal(s.mayGuess, false);
      assert.ok(solvable(CONFIGS[d], s.mines, first));
      while (s.status === 'playing') {
        // Thỉnh thoảng người chơi mở đại trúng ô an toàn: gợi ý sau đó vẫn không phải đoán.
        if (k % 4 === 0 && rnd(5) === 0) {
          const lucky = s.cells.flatMap((c, i) => (c === CLOSED && !s.mines.includes(i) ? [i] : []));
          s = openCell(s, lucky[rnd(lucky.length)]);
          continue;
        }
        // Cắm cờ bừa, kể cả lên ô an toàn: gợi ý không dựa vào cờ nên vẫn suy ra được.
        if (k % 3 === 0 && rnd(4) === 0) s = toggleFlag(s, rnd(total));
        const h = findHint(s);
        assert.ok(h && h.rule !== 'guess', `bàn ${k}: gợi ý ${h?.rule}`);
        assert.ok(h.from.every((i) => s.cells[i] === OPEN));
        assert.ok(h.mines.every((i) => s.mines.includes(i)));
        assert.ok(h.rule !== 'single' || h.mines.length === numbersOf(CONFIGS[d], s.mines)[h.from[0]]);
        if (h.wrongFlag) s = toggleFlag(s, h.cell);
        s = openCell(s, h.cell);
      }
      assert.equal(s.status, 'won');
    }
  });
}

test('gợi ý ở bàn Ngẫu nhiên: luôn là ô an toàn, kể cả khi phải đoán; cờ cắm sai thì báo', () => {
  const rnd = random(77);
  let guesses = 0;
  for (let k = 0; k < 150; k++) {
    let s = openCell(newGame('hard', false, k), rnd(216));
    // Cắm cờ bừa: không được làm gợi ý sai.
    for (let f = 0; f < 5; f++) s = toggleFlag(s, rnd(216));
    while (s.status === 'playing') {
      const h = findHint(s);
      assert.ok(h);
      assert.ok(!s.mines.includes(h.cell) && s.cells[h.cell] !== OPEN);
      assert.equal(h.wrongFlag, s.cells[h.cell] === FLAG);
      if (h.rule === 'guess') guesses++;
      if (h.wrongFlag) s = toggleFlag(s, h.cell);
      s = openCell(s, h.cell);
    }
    assert.equal(s.status, 'won');
  }
  assert.ok(guesses > 20, `số lần phải đoán: ${guesses}`);
});

test('cùng hạt và cùng lần chạm đầu thì ra cùng bàn', () => {
  for (const noGuess of [true, false]) {
    assert.deepEqual(openCell(newGame('hard', noGuess, 5), 100), openCell(newGame('hard', noGuess, 5), 100));
    assert.notDeepEqual(openCell(newGame('hard', noGuess, 5), 100).mines, openCell(newGame('hard', noGuess, 6), 100).mines);
  }
});

test('không sửa trạng thái cũ', () => {
  const s = openCell(newGame('medium', true, 8), 20);
  const before = JSON.stringify(s);
  const h = findHint(s)!;
  openCell(s, h.cell);
  toggleFlag(s, h.cell);
  openAround(s, h.from[0] ?? 20);
  assert.equal(JSON.stringify(s), before);
});

test('lưu rồi mở lại giống hệt; dữ liệu sai dạng thì bỏ', () => {
  const s = toggleFlag(openCell(newGame('medium', true, 4), 33), 0);
  const ok = JSON.parse(JSON.stringify(s));
  assert.deepEqual(parseState(ok), s);
  const bad: unknown[] = [
    null,
    {},
    { ...ok, difficulty: 'x' },
    { ...ok, cells: ok.cells.slice(1) },
    { ...ok, cells: ok.cells.map(() => 9) },
    { ...ok, mines: ok.mines.slice(1) },
    { ...ok, mines: [ok.mines[1], ...ok.mines.slice(1)] },
    { ...ok, mines: [999, ...ok.mines.slice(1)] },
    { ...ok, status: 'ready' },
    { ...ok, status: 'gì đó' },
    { ...ok, hit: -4 },
    { ...ok, helped: undefined },
    { ...ok, cells: ok.cells.map((c: number, i: number) => (i === ok.mines[0] ? OPEN : c)) },
  ];
  for (const b of bad) assert.equal(parseState(b), null, JSON.stringify(b)?.slice(0, 80));
});

test('định dạng thời gian', () => {
  assert.deepEqual([0, 999, 1000, 83999, 600000, 3723000].map(formatTime), ['0:00', '0:00', '0:01', '1:23', '10:00', '1:02:03']);
});
