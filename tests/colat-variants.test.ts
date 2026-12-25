// Test cờ lật bàn 10×10, 12×12 và luật đặt tự do (libs/engines/colat/engine.ts), theo docs/luat-co-lat.md mục 6.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  BLACK,
  type BoardSize,
  EMPTY,
  type LatConfig,
  Position,
  WHITE,
  analyse,
  chooseMove,
  colOf,
  colorOf,
  initialBoard,
  perft,
  positionFromMoves,
  resultOf,
  rowOf,
  sq,
  squareName,
  squaresOf,
} from '../libs/engines/colat/engine.ts';

const CONFIGS: LatConfig[] = ([8, 10, 12] as BoardSize[]).flatMap((size) => [
  { size, free: false },
  { size, free: true },
]);
const label = (c: LatConfig) => `${c.size}×${c.size} ${c.free ? 'đặt tự do' : 'luật chuẩn'}`;

const at = (p: Position, name: string) => p.g.squares.find((s) => squareName(s) === name)!;
const names = (moves: number[]) => moves.map(squareName).sort();

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const pick = (l: number[], r: () => number) => l[Math.floor(r() * l.length)];

/** Cách tính thẳng theo luật trên mảng 2 chiều (không viền), để đối chiếu với engine. */
function plainFlips(g: number[][], row: number, col: number, me: number): string[] {
  const out: string[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const line: string[] = [];
      let r = row + dr;
      let c = col + dc;
      while (g[r]?.[c] === 3 - me) {
        line.push(`${r},${c}`);
        r += dr;
        c += dc;
      }
      if (g[r]?.[c] === me) out.push(...line);
    }
  }
  return out;
}
function touchesPiece(g: number[][], row: number, col: number): boolean {
  for (let r = row - 1; r <= row + 1; r++) for (let c = col - 1; c <= col + 1; c++) if (g[r]?.[c]) return true;
  return false;
}

test('bàn 10×10 và 12×12: 4 quân ở giữa bàn, đen có đúng 4 nước, perft 5 nước đầu như bàn 8×8', () => {
  const want: Record<number, string[]> = { 10: ['d5', 'e4', 'f7', 'g6'], 12: ['e6', 'f5', 'g8', 'h7'] };
  for (const size of [10, 12] as BoardSize[]) {
    const p = new Position({ size, free: false });
    const h = size / 2;
    assert.equal(p.g.squares.length, size * size);
    assert.equal(p.empties(), size * size - 4);
    assert.deepEqual([p.b[sq(h - 1, h - 1)], p.b[sq(h - 1, h)], p.b[sq(h, h - 1)], p.b[sq(h, h)]], [WHITE, BLACK, BLACK, WHITE]);
    assert.deepEqual(names(p.generate()), want[size]);
    // Mép bàn chưa ảnh hưởng tới 5 nước đầu.
    assert.deepEqual([1, 2, 3, 4, 5].map((d) => perft(p, d)), [4, 12, 56, 244, 1396]);
  }
});

test('lật dọc cả hàng tới tận mép bàn 12×12', () => {
  const b = initialBoard(12);
  for (const s of squaresOf(12)) b[s] = EMPTY;
  b[sq(0, 0)] = BLACK;
  for (let c = 1; c < 11; c++) b[sq(0, c)] = WHITE;
  const p = new Position({ size: 12, free: false }, b, BLACK);
  assert.deepEqual(names(p.generate()), ['l1']);
  p.play(sq(0, 11));
  assert.equal(p.last()!.flips.length, 10);
  assert.deepEqual(resultOf(p), { kind: 'win', winner: 'black', counts: [12, 0] });
});

test('đặt tự do: thế đầu đặt được cả 12 ô quanh 4 quân; ô không kẹp được thì chỉ thêm quân', () => {
  const p = new Position({ size: 8, free: true });
  assert.deepEqual(
    names(p.generate()),
    ['c3', 'c4', 'c5', 'c6', 'd3', 'd6', 'e3', 'e6', 'f3', 'f4', 'f5', 'f6'],
  );
  const std = new Position();
  for (const name of ['e3', 'f4', 'c5', 'c6', 'd6']) {
    // Luật chuẩn không cho Đen đặt ở đây, đặt tự do thì cho.
    assert.equal(std.blocked(at(std, name)), 'noFlip', name);
    assert.throws(() => std.play(at(std, name)), /không đặt được/);
    const q = new Position({ size: 8, free: true });
    q.play(at(q, name));
    assert.equal(q.last()!.flips.length, 0, name);
    assert.deepEqual([q.counts[BLACK], q.counts[WHITE]], [3, 2], name);
    assert.equal(q.side, WHITE, name);
  }
  // Ô kẹp được thì vẫn lật như luật chuẩn.
  p.play(at(p, 'd3'));
  assert.deepEqual(names(p.last()!.flips), ['d4']);
});

test('lý do không đặt được: đã có quân, không kẹp được quân nào, không cạnh quân nào', () => {
  const std = new Position();
  assert.equal(std.blocked(at(std, 'd4')), 'occupied');
  assert.equal(std.blocked(at(std, 'a1')), 'noFlip');
  assert.equal(std.blocked(at(std, 'd3')), null);
  const free = new Position({ size: 8, free: true });
  assert.equal(free.blocked(at(free, 'e5')), 'occupied');
  assert.equal(free.blocked(at(free, 'a1')), 'noNeighbor');
  assert.equal(free.blocked(at(free, 'c6')), null);
});

test('đặt tự do: hết quân trên bàn vẫn đi tiếp được, ván chỉ kết thúc khi kín bàn', () => {
  const b = initialBoard(8);
  for (const s of squaresOf(8)) b[s] = EMPTY;
  b[sq(0, 0)] = BLACK;
  b[sq(0, 1)] = WHITE;
  const p = new Position({ size: 8, free: true }, b, BLACK);
  p.play(sq(0, 2));
  assert.equal(p.counts[WHITE], 0);
  assert.equal(p.side, WHITE);
  assert.equal(resultOf(p), null);
  assert.ok(p.generate().includes(sq(1, 1)));
});

for (const cfg of CONFIGS) {
  test(`${label(cfg)}: ván ngẫu nhiên khớp cách tính thẳng theo luật; đi lại và dựng lại đúng thế cờ`, () => {
    const r = rng(cfg.size * 10 + (cfg.free ? 1 : 0));
    const n = cfg.size;
    for (let k = 0; k < 25; k++) {
      const p = new Position(cfg);
      const g = Array.from({ length: n }, (_, row) => Array.from({ length: n }, (_, col) => p.b[sq(row, col)]));
      const moves: number[] = [];
      while (!resultOf(p)) {
        const me = p.side;
        const want: string[] = [];
        for (let row = 0; row < n; row++) {
          for (let col = 0; col < n; col++) {
            if (g[row][col]) continue;
            if (cfg.free ? touchesPiece(g, row, col) : plainFlips(g, row, col, me).length) want.push(squareName(sq(row, col)));
          }
        }
        const legal = p.generate();
        assert.deepEqual(names(legal), want.sort());
        const m = pick(legal, r);
        const flips = plainFlips(g, rowOf(m), colOf(m), me);

        const before = { b: p.b.slice(), side: p.side, hash: p.hash, counts: [...p.counts] };
        p.play(m);
        p.unmake();
        assert.deepEqual({ b: p.b, side: p.side, hash: p.hash, counts: [...p.counts] }, before);
        p.play(m);
        moves.push(m);

        g[rowOf(m)][colOf(m)] = me;
        for (const f of flips) g[Number(f.split(',')[0])][Number(f.split(',')[1])] = me;
        assert.deepEqual(names(p.last()!.flips), flips.map((f) => squareName(sq(Number(f.split(',')[0]), Number(f.split(',')[1])))).sort());
        for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) assert.equal(p.b[sq(row, col)], g[row][col]);
        assert.equal(p.counts[BLACK] + p.counts[WHITE], 4 + moves.length);
        if (cfg.free) {
          assert.equal(p.last()!.passed, false);
          assert.equal(p.side, 3 - me);
        }
      }
      if (cfg.free) assert.equal(moves.length, n * n - 4);
      const q = positionFromMoves(cfg, moves);
      assert.deepEqual(q.b, p.b);
      assert.equal(q.hash, p.hash);
      assert.equal(chooseMove(p, 'hard', r, 5), -1);
    }
  });

  test(`${label(cfg)}: AI tìm đúng kết quả tàn cuộc, và không làm đổi thế cờ`, () => {
    const r = rng(cfg.size + (cfg.free ? 100 : 0));
    const exact = (q: Position): number => {
      const moves = q.generate();
      if (!moves.length) {
        if (!q.hasMoves(3 - q.side)) return q.counts[q.side] - q.counts[3 - q.side];
        q.makePass();
        const v = -exact(q);
        q.unmake();
        return v;
      }
      let best = -1000;
      for (const m of moves) {
        q.makeRaw(m);
        best = Math.max(best, -exact(q));
        q.unmake();
      }
      return best;
    };
    for (let k = 0; k < 4; k++) {
      const p = new Position(cfg);
      while (p.empties() > 6 && !resultOf(p)) p.play(pick(p.generate(), r));
      if (resultOf(p)) continue;
      const before = p.b.slice();
      const a = analyse(p, 5000);
      const got = a.score > 50_000 ? a.score - 100_000 : a.score < -50_000 ? a.score + 100_000 : a.score;
      assert.equal(got, exact(p.clone()));
      assert.deepEqual(p.b, before);
    }
  });

  test(`${label(cfg)}: AI Vừa thắng AI Dễ`, () => {
    const r = rng(7 + cfg.size);
    let points = 0;
    for (let k = 0; k < 4; k++) {
      const p = new Position(cfg);
      const strong = colorOf(k % 2 === 0 ? 'black' : 'white');
      // Giới hạn 10 ms: gần với số thế cờ mà điện thoại xét được trong thời gian nghĩ thật.
      while (!resultOf(p)) p.play(chooseMove(p, p.side === strong ? 'medium' : 'easy', r, 10));
      const res = resultOf(p)!;
      if (res.kind === 'win') points += colorOf(res.winner) === strong ? 1 : -1;
    }
    assert.ok(points >= 2, `điểm của AI Vừa: ${points}`);
  });
}
