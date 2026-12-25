// Test luật và AI cờ lật, luật chuẩn bàn 8×8 (libs/engines/colat/engine.ts), theo docs/luat-co-lat.md mục 6.
// Bàn 10×10, 12×12 và luật đặt tự do: tests/colat-variants.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  BLACK,
  EMPTY,
  Position,
  STANDARD,
  WHITE,
  analyse,
  chooseMove,
  initialBoard,
  perft,
  positionFromMoves,
  resultOf,
  sq,
  squareName,
  squaresOf,
} from '../libs/engines/colat/engine.ts';

const SQUARES = squaresOf(8);

/** Dựng thế cờ từ 8 hàng (hàng "1" ở trên cùng): 'x' đen, 'o' trắng, '.' trống. */
function board(rows: string[], side = BLACK): Position {
  const b = initialBoard(8);
  rows.forEach((row, r) => {
    for (let c = 0; c < 8; c++) b[sq(r, c)] = row[c] === 'x' ? BLACK : row[c] === 'o' ? WHITE : EMPTY;
  });
  return new Position(STANDARD, b, side);
}

const names = (moves: number[]) => moves.map(squareName).sort();

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

test('thế đầu: d4 trắng, e4 đen, d5 đen, e5 trắng; đen có đúng 4 nước d3, c4, f5, e6', () => {
  const p = new Position();
  assert.equal(p.b[sq(3, 3)], WHITE);
  assert.equal(p.b[sq(3, 4)], BLACK);
  assert.equal(p.b[sq(4, 3)], BLACK);
  assert.equal(p.b[sq(4, 4)], WHITE);
  assert.equal(p.side, BLACK);
  assert.deepEqual(names(p.generate()), ['c4', 'd3', 'e6', 'f5']);
  assert.equal(resultOf(p), null);
});

test('lật nhiều hướng cùng lúc', () => {
  const p = board([
    'x.x.x...',
    '.ooo....',
    'xo.ox...',
    '.ooo....',
    'x.x.x...',
    '........',
    '........',
    '........',
  ]);
  // Đặt ở c3: kẹp được cả 8 hướng.
  p.play(sq(2, 2));
  for (const s of [sq(1, 1), sq(1, 2), sq(1, 3), sq(2, 1), sq(2, 3), sq(3, 1), sq(3, 2), sq(3, 3)]) {
    assert.equal(p.b[s], BLACK, squareName(s));
  }
  assert.equal(p.last()!.flips.length, 8);
  assert.equal(p.counts[WHITE], 0);
});

test('không lật khi dãy kết thúc bằng ô trống hoặc mép bàn', () => {
  // a1, b1 trắng: đen đặt c1 thì dãy trắng chạy tới mép bàn, không kẹp được.
  const p = board(['oo......', '........', '........', '........', '........', '........', '........', '.......x']);
  assert.equal(p.canPlay(sq(0, 2), BLACK), false);
  // d3, e3 trắng: đặt c3 hoặc f3 thì dãy trắng kết thúc bằng ô trống, không kẹp được.
  const q = board(['........', '........', '...oo...', '........', '........', '........', '........', '........']);
  assert.equal(q.canPlay(sq(2, 2), BLACK), false);
  assert.equal(q.canPlay(sq(2, 5), BLACK), false);
});

/** a1, h1 đen; a2, h2 trắng. Đen đặt a3 thì trắng (chỉ còn h2) không có nước, đen còn h3. */
const PASS_ROWS = ['x......x', 'o......o', '........', '........', '........', '........', '........', '........'];

test('bỏ lượt bắt buộc: đối phương không có nước thì lượt quay lại', () => {
  const p = board(PASS_ROWS);
  assert.deepEqual(names(p.generate()), ['a3', 'h3']);
  p.play(sq(2, 0));
  assert.equal(p.b[sq(1, 0)], BLACK);
  assert.equal(p.hasMoves(WHITE), false);
  assert.equal(p.side, BLACK);
  assert.equal(p.last()!.passed, true);
  assert.equal(resultOf(p), null);
  p.play(sq(2, 7));
  // Trắng hết quân: cả hai cùng hết nước.
  assert.deepEqual(resultOf(p), { kind: 'win', winner: 'black', counts: [6, 0] });
});

test('đi lại qua lượt bỏ: khôi phục đúng thế cờ và bên tới lượt', () => {
  const p = board(PASS_ROWS);
  const before = { b: p.b.slice(), side: p.side, hash: p.hash };
  p.play(sq(2, 0));
  p.play(sq(2, 7));
  p.unmake();
  assert.equal(p.side, BLACK);
  p.unmake();
  assert.deepEqual(p.b, before.b);
  assert.equal(p.side, before.side);
  assert.equal(p.hash, before.hash);
});

test('kết thúc khi cả hai cùng hết nước: đếm quân', () => {
  const full = board([
    'xxxxxxxx',
    'xxxxxxxx',
    'xxxxxxxx',
    'xxxxxxxx',
    'oooooooo',
    'oooooooo',
    'oooooooo',
    'ooooooo.',
  ]);
  // Đen đặt h8: lật h5..h7 (cột h) và e5, f6, g7 (đường chéo). Sau đó bàn kín.
  full.play(sq(7, 7));
  const r = resultOf(full)!;
  assert.ok(r);
  assert.equal(r.kind, 'win');
  assert.equal(full.counts[BLACK] + full.counts[WHITE], 64);
  // Hết nước sớm (còn ô trống): ô trống không cộng cho ai.
  const early = board([
    'x.......',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '.......o',
  ]);
  assert.deepEqual(resultOf(early), { kind: 'draw', reason: 'equal', counts: [1, 1] });
});

test('perft từ thế đầu (tính cả nước bỏ lượt): 4, 12, 56, 244, 1396, 8200, 55092', () => {
  const p = new Position();
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7].map((d) => perft(p, d)),
    [4, 12, 56, 244, 1396, 8200, 55092],
  );
});

test('200 ván ngẫu nhiên: mỗi nước tăng đúng 1 quân, đi lại khôi phục thế cờ, ván luôn kết thúc', () => {
  const r = rng(5);
  for (let g = 0; g < 200; g++) {
    const p = new Position();
    let plies = 0;
    while (!resultOf(p)) {
      const moves = p.generate();
      assert.ok(moves.length > 0, 'bên tới lượt phải có nước (bỏ lượt đã được xử lý)');
      const m = moves[Math.floor(r() * moves.length)];
      const before = { b: p.b.slice(), side: p.side, hash: p.hash, total: p.counts[BLACK] + p.counts[WHITE] };
      p.play(m);
      assert.equal(p.counts[BLACK] + p.counts[WHITE], before.total + 1);
      let black = 0;
      let white = 0;
      for (const s of SQUARES) {
        if (p.b[s] === BLACK) black++;
        if (p.b[s] === WHITE) white++;
      }
      assert.equal(black, p.counts[BLACK]);
      assert.equal(white, p.counts[WHITE]);
      if (g < 20) {
        p.unmake();
        assert.deepEqual(p.b, before.b);
        assert.equal(p.side, before.side);
        assert.equal(p.hash, before.hash);
        p.play(m);
      }
      assert.ok(++plies <= 60);
    }
  }
});

test('AI: chiếm góc khi có thể', () => {
  const p = board([
    '.ooooox.',
    '........',
    '........',
    '...xo...',
    '...ox...',
    '........',
    '........',
    '........',
  ]);
  // Đen đặt a1 kẹp b1..f1 (g1 đen): vừa chiếm góc vừa lật 5 quân.
  assert.equal(squareName(chooseMove(p, 'medium', rng(1), 300)), 'a1');
});

test('AI: tàn cuộc tìm đến cuối ván, khớp với tìm vét cạn', () => {
  const r = rng(9);
  for (let g = 0; g < 5; g++) {
    // Đi ngẫu nhiên đến khi còn 8 ô trống.
    const p = new Position();
    while (p.empties() > 8 && !resultOf(p)) {
      const moves = p.generate();
      p.play(moves[Math.floor(r() * moves.length)]);
    }
    if (resultOf(p)) continue;
    const exact = (q: Position): number => {
      const moves = q.generate();
      if (!moves.length) {
        if (!q.hasMoves(3 - q.side)) return q.counts[q.side] - q.counts[3 - q.side];
        q.makePass();
        const v = -exact(q);
        q.unmake();
        return v;
      }
      let best = -100;
      for (const m of moves) {
        q.makeRaw(m);
        best = Math.max(best, -exact(q));
        q.unmake();
      }
      return best;
    };
    const want = exact(p.clone());
    const a = analyse(p, 5000);
    const got = a.score > 50_000 ? a.score - 100_000 : a.score < -50_000 ? a.score + 100_000 : 0;
    assert.equal(got, want);
  }
});

test('AI Khó thắng AI Dễ', () => {
  const r = rng(3);
  let points = 0;
  for (let g = 0; g < 4; g++) {
    const p = new Position();
    const hardColor = g % 2 === 0 ? BLACK : WHITE;
    while (!resultOf(p)) {
      const m = p.side === hardColor ? chooseMove(p, 'hard', r, 60) : chooseMove(p, 'easy', r, 20);
      p.play(m);
    }
    const res = resultOf(p)!;
    if (res.kind === 'win') points += res.winner === (hardColor === BLACK ? 'black' : 'white') ? 1 : -1;
  }
  assert.ok(points >= 2, `điểm của AI Khó: ${points}`);
});

test('play() từ chối ô không đặt được, thế cờ giữ nguyên', () => {
  const p = new Position();
  const before = p.b.slice();
  assert.throws(() => p.play(sq(3, 3)), /không đặt được/);
  assert.deepEqual(p.b, before);
  assert.deepEqual([...p.counts], [...new Position().counts]);
});

test('ván ngẫu nhiên có bỏ lượt: dựng lại từ danh sách nước giống hệt đi từng nước; máy trả -1 khi ván xong', () => {
  let seed = 99;
  const r = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
  let passes = 0;
  for (let g = 0; g < 300; g++) {
    const p = new Position();
    const moves: number[] = [];
    while (!resultOf(p)) {
      const l = p.generate();
      const s = l[Math.floor(r() * l.length)];
      p.play(s);
      moves.push(s);
      if (p.last()!.passed) passes++;
    }
    const q = positionFromMoves(STANDARD, moves);
    assert.deepEqual(q.b, p.b);
    assert.equal(q.side, p.side);
    assert.equal(q.hash, p.hash);
    assert.equal(chooseMove(p, 'hard', r, 5), -1);
  }
  assert.ok(passes > 20, `số lần bỏ lượt ${passes}`);
});
