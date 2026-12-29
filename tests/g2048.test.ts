// Test luật 2048 (docs/luat-2048.md mục 7).
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  DIRS,
  type Dir,
  MAX_UNDO,
  type State,
  canUndo,
  continueGame,
  hasMoves,
  maxTile,
  move,
  newGame,
  parseState,
  statusOf,
  swipeDir,
  undo,
} from '../libs/engines/g2048/engine.ts';
import { nextRng, rngValue } from '../libs/rng.ts';
import { formatNumber } from '../libs/format.ts';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const withCells = (cells: number[], over: Partial<State> = {}): State => ({
  ...newGame(cells.length === 25 ? 5 : 4, 1),
  cells,
  ...over,
});
/** Bàn sau khi trượt, bỏ ô vừa thêm. */
function slid(s: State, dir: Dir): { cells: number[]; gained: number } | null {
  const r = move(s, dir);
  if (!r) return null;
  const cells = r.state.cells.slice();
  assert.equal(cells[r.spawn.cell], r.spawn.value);
  cells[r.spawn.cell] = 0;
  return { cells, gained: r.gained };
}
/** Đặt `row` lên bàn 4×4 sao cho vuốt `dir` tương đương vuốt hàng đó về đầu dãy. */
function lay(row: number[], dir: Dir): { cells: number[]; read: (c: number[]) => number[] } {
  const at = (p: number) => (dir === 'left' ? 4 + p : dir === 'right' ? 7 - p : dir === 'up' ? p * 4 + 1 : (3 - p) * 4 + 1);
  const cells = new Array<number>(16).fill(0);
  row.forEach((v, p) => (cells[at(p)] = v));
  return { cells, read: (c) => row.map((_, p) => c[at(p)]) };
}

test('ví dụ trong tài liệu luật, cả 4 hướng', () => {
  const examples: Array<[number[], number[], number]> = [
    [[2, 2, 2, 2], [4, 4, 0, 0], 8],
    [[2, 2, 2, 0], [4, 2, 0, 0], 4],
    [[4, 2, 2, 0], [4, 4, 0, 0], 4],
    [[2, 0, 0, 2], [4, 0, 0, 0], 4],
    [[0, 2, 2, 2], [4, 2, 0, 0], 4],
  ];
  for (const dir of DIRS) {
    for (const [before, after, gained] of examples) {
      const { cells, read } = lay(before, dir);
      const r = slid(withCells(cells), dir);
      assert.ok(r, `${dir} ${before}`);
      assert.deepEqual(read(r.cells), after, `${dir} ${before}`);
      assert.equal(r.gained, gained);
    }
  }
});

/** Cách tính thẳng theo luật: dồn, gộp cặp từ mép, dồn lại. */
function naive(row: number[]): { row: number[]; gained: number } {
  const a = row.filter((v) => v);
  let gained = 0;
  for (let i = 0; i + 1 < a.length; i++) {
    if (a[i] === a[i + 1]) {
      a[i] *= 2;
      gained += a[i];
      a.splice(i + 1, 1);
    }
  }
  return { row: [...a, 0, 0, 0, 0].slice(0, 4), gained };
}

test('mọi hàng 4 ô với giá trị trống..16 khớp cách tính thẳng', () => {
  const vals = [0, 2, 4, 8, 16];
  for (const dir of DIRS)
    for (const a of vals) for (const b of vals) for (const c of vals) for (const d of vals) {
      const row = [a, b, c, d];
      const { cells, read } = lay(row, dir);
      const want = naive(row);
      const got = slid(withCells(cells), dir);
      if (want.row.join() === row.join()) assert.equal(got, null, `${dir} ${row}`);
      else {
        assert.ok(got);
        assert.deepEqual(read(got.cells), want.row, `${dir} ${row}`);
        assert.equal(got.gained, want.gained);
      }
    }
});

test('ván mới: 2 ô, mỗi ô 2 hoặc 4; cùng hạt ra cùng ván', () => {
  for (const size of [4, 5] as const)
    for (let seed = 0; seed < 200; seed++) {
      const s = newGame(size, seed);
      assert.equal(s.cells.length, size * size);
      const tiles = s.cells.filter((v) => v);
      assert.equal(tiles.length, 2);
      assert.ok(tiles.every((v) => v === 2 || v === 4));
      assert.deepEqual(newGame(size, seed), s);
    }
});

test('ô mới: khoảng 90% là 2, vị trí rải đều', () => {
  let rng = 7;
  let twos = 0;
  const where = new Array<number>(16).fill(0);
  const N = 16000;
  for (let i = 0; i < N; i++) {
    const s = newGame(4, (rng = nextRng(rng)));
    s.cells.forEach((v, c) => {
      if (v) where[c]++;
      if (v === 2) twos++;
    });
  }
  assert.ok(Math.abs(twos / (2 * N) - 0.9) < 0.01, `tỉ lệ ô 2: ${twos / (2 * N)}`);
  for (const n of where) assert.ok(Math.abs(n / (2 * N) - 1 / 16) < 0.01);
});

test('vuốt không ô nào nhúc nhích: không phải nước đi', () => {
  const s = withCells([2, 4, 8, 16, ...new Array<number>(12).fill(0)]);
  assert.equal(move(s, 'left'), null);
  assert.equal(move(s, 'right'), null);
  assert.equal(move(s, 'up'), null);
  assert.ok(move(s, 'down'));
});

test('ván ngẫu nhiên: tổng ô tăng đúng ô mới, điểm khớp, ô trượt khớp bàn, không sửa trạng thái cũ', () => {
  for (const size of [4, 5] as const)
    for (let seed = 0; seed < 60; seed++) {
      let s = newGame(size, seed);
      let rng = seed ^ 0x5bd1;
      for (let n = 0; n < 2000 && statusOf(s) !== 'over'; n++) {
        if (statusOf(s) === 'won') s = continueGame(s);
        rng = nextRng(rng);
        const dir = DIRS[Math.floor(rngValue(rng) * 4)];
        const before = JSON.stringify(s);
        const r = move(s, dir);
        assert.equal(JSON.stringify(s), before);
        if (!r) continue;
        assert.equal(sum(r.state.cells), sum(s.cells) + r.spawn.value);
        assert.equal(r.state.score, s.score + r.gained);
        assert.equal(r.slides.length, s.cells.filter((v) => v).length);
        // Dựng lại bàn từ danh sách ô trượt và ô mới.
        const built = new Array<number>(size * size).fill(0);
        for (const x of r.slides) {
          assert.equal(s.cells[x.from], x.value);
          built[x.to] += x.value;
        }
        built[r.spawn.cell] = r.spawn.value;
        assert.deepEqual(built, r.state.cells);
        s = r.state;
      }
      assert.equal(statusOf(s), 'over', 'vuốt ngẫu nhiên phải tới lúc hết nước');
      assert.ok(DIRS.every((d) => move(s, d) === null));
    }
});

test('kín bàn nhưng còn cặp cạnh nhau cùng số: chưa kết thúc', () => {
  const full = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2];
  assert.equal(statusOf(withCells(full)), 'over');
  assert.equal(statusOf(withCells([...full.slice(0, 14), 2, 2])), 'playing');
  const pairDown = full.slice();
  pairDown[4] = 2;
  assert.equal(statusOf(withCells(pairDown)), 'playing');
  // Ô cuối hàng trên và ô đầu hàng dưới không cạnh nhau.
  assert.equal(hasMoves([2, 4, 2, 8, 8, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2], 4), false);
});

test('ghép được 2048 thì dừng để báo thắng, chơi tiếp thì không báo lại', () => {
  const s = withCells([1024, 1024, 0, 0, ...new Array<number>(12).fill(0)]);
  const r = move(s, 'left');
  assert.ok(r);
  assert.equal(statusOf(r.state), 'won');
  assert.equal(move(r.state, 'right'), null, 'đang báo thắng thì chưa đi tiếp');
  const go = continueGame(r.state);
  assert.equal(statusOf(go), 'playing');
  const again = move({ ...go, cells: [1024, 1024, 2048, ...new Array<number>(13).fill(0)] }, 'left');
  assert.ok(again);
  assert.equal(statusOf(again.state), 'playing');
});

test('đi lại: đúng 3 lần, lùi cả điểm; đi lại đúng hướng cũ thì ra thế y như cũ', () => {
  let s = newGame(4, 42);
  const trail: State[] = [s];
  const dirs: Dir[] = [];
  for (let i = 0; dirs.length < 6; i++) {
    const r = move(s, DIRS[i % 4]);
    if (!r) continue;
    dirs.push(DIRS[i % 4]);
    s = r.state;
    trail.push(s);
  }
  assert.equal(s.history.length, MAX_UNDO);
  const redo = move(undo(s), dirs[5]);
  assert.ok(redo);
  assert.deepEqual(redo.state.cells, s.cells);
  assert.equal(redo.state.rng, s.rng);
  for (let k = 1; k <= MAX_UNDO; k++) {
    assert.ok(canUndo(s));
    s = undo(s);
    assert.deepEqual(s.cells, trail[6 - k].cells);
    assert.equal(s.score, trail[6 - k].score);
    assert.equal(s.undoLeft, MAX_UNDO - k);
  }
  assert.equal(canUndo(s), false);
  assert.equal(undo(s), s);
  // Hết lượt thì đi thêm cũng không đi lại được, và không giữ thế cũ.
  const after = DIRS.map((d) => move(s, d)).find((r) => r);
  assert.ok(after);
  assert.equal(after.state.history.length, 0);
  assert.equal(canUndo(after.state), false);
});

test('đi lại qua nước thắng: chưa thắng nữa; hết nước vẫn đi lại được', () => {
  const won = move(withCells([1024, 1024, ...new Array<number>(14).fill(0)]), 'left');
  assert.ok(won);
  const back = undo(continueGame(won.state));
  assert.equal(back.reached, false);
  assert.equal(statusOf(back), 'playing');

  let s = newGame(4, 3);
  for (let i = 0; statusOf(s) === 'playing'; i++) s = move(s, DIRS[i % 4])?.state ?? s;
  assert.equal(statusOf(s), 'over');
  assert.ok(canUndo(s));
  assert.equal(statusOf(undo(s)), 'playing');
});

test('lưu rồi mở lại: ván chạy tiếp giống hệt', () => {
  let a = newGame(5, 9);
  for (let i = 0; i < 30; i++) a = move(a, DIRS[i % 4])?.state ?? a;
  a = undo(a);
  const loaded = parseState(JSON.parse(JSON.stringify(a)));
  assert.deepEqual(loaded, a);
  let b = loaded!;
  for (let i = 0; i < 50; i++) {
    a = move(a, DIRS[(i * 3) % 4])?.state ?? a;
    b = move(b, DIRS[(i * 3) % 4])?.state ?? b;
  }
  assert.deepEqual(b, a);
});

test('dữ liệu lưu sai dạng: bỏ, không lỗi', () => {
  const ok = JSON.parse(JSON.stringify(newGame(4, 1)));
  assert.ok(parseState(ok));
  const bad: unknown[] = [
    null,
    'x',
    {},
    { ...ok, size: 6 },
    { ...ok, cells: ok.cells.slice(1) },
    { ...ok, cells: [3, ...ok.cells.slice(1)] },
    { ...ok, cells: [1, ...ok.cells.slice(1)] },
    { ...ok, score: -1 },
    { ...ok, score: null },
    { ...ok, undoLeft: 9 },
    { ...ok, history: [{}] },
    { ...ok, reached: undefined },
  ];
  for (const b of bad) assert.equal(parseState(b), null, JSON.stringify(b));
});

test('hướng vuốt theo trục đi xa hơn, chưa đủ xa thì chưa tính', () => {
  assert.equal(swipeDir(30, 10, 24), 'right');
  assert.equal(swipeDir(-30, 29, 24), 'left');
  assert.equal(swipeDir(5, 40, 24), 'down');
  assert.equal(swipeDir(5, -40, 24), 'up');
  assert.equal(swipeDir(20, -20, 24), null);
});

test('maxTile và định dạng số', () => {
  assert.equal(maxTile([0, 2, 64, 8]), 64);
  assert.deepEqual([0, 12, 999, 1000, 12345, 3932100].map(formatNumber), ['0', '12', '999', '1.000', '12.345', '3.932.100']);
});
