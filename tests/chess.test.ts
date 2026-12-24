// Test luật và AI cờ vua (docs/luat-co-vua.md mục 7–9). Chạy: yarn test
/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';

import { boardResult, START_FEN } from '../libs/engines/chess/rules.ts';
import { Position, analyse, chooseChessMove, evaluate, perft, positionFromFen } from '../libs/engines/chess/search.ts';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

// ───────────── Bộ sinh nước của AI: perft (số liệu chuẩn của chessprogramming.org) ─────────────

const PERFT: Array<{ name: string; fen: string; counts: number[] }> = [
  { name: 'thế ban đầu', fen: START_FEN, counts: [20, 400, 8902, 197281] },
  {
    name: 'Kiwipete (nhập thành, bắt tốt qua đường, phong cấp)',
    fen: 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
    counts: [48, 2039, 97862],
  },
  { name: 'thế 3 (tàn cuộc, ghim ngang khi bắt tốt qua đường)', fen: '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', counts: [14, 191, 2812, 43238] },
  {
    name: 'thế 4 (phong cấp, nhập thành)',
    fen: 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',
    counts: [6, 264, 9467],
  },
  { name: 'thế 5', fen: 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', counts: [44, 1486, 62379] },
];

for (const { name, fen, counts } of PERFT) {
  test(`perft AI: ${name}`, () => {
    const p = positionFromFen(fen);
    counts.forEach((expected, i) => assert.equal(perft(p, i + 1), expected, `độ sâu ${i + 1}`));
    // Đi rồi hoàn tác xong phải trả bàn cờ về như cũ.
    assert.equal(p.hash, p.computeHash());
  });
}

test('perft chess.js: thế ban đầu đến độ sâu 3', () => {
  const c = new Chess();
  const walk = (d: number): number => {
    if (d === 0) return 1;
    let n = 0;
    for (const m of c.moves()) {
      c.move(m);
      n += walk(d - 1);
      c.undo();
    }
    return n;
  };
  assert.deepEqual([1, 2, 3].map(walk), [20, 400, 8902]);
});

test('bộ sinh nước của AI khớp chess.js ở các thế cờ ngẫu nhiên', () => {
  const rng = seeded(7);
  let positions = 0;
  for (let game = 0; game < 60; game++) {
    const c = new Chess();
    for (let ply = 0; ply < 120 && !c.isGameOver(); ply++) {
      const p = positionFromFen(c.fen());
      const mine = p.legalMoves().map((m) => {
        const s = p.toSimple(m);
        return s.from + s.to + (s.promotion ?? '');
      });
      const theirs = c.moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
      assert.deepEqual(mine.sort(), theirs.sort(), c.fen());
      assert.equal(p.hash, p.computeHash());
      positions++;
      const list = c.moves();
      c.move(list[Math.floor(rng() * list.length)]);
    }
  }
  assert.ok(positions > 3000);
});

// ───────────── Kết thúc ván (mục 7) ─────────────

const play = (sans: string[], fen?: string) => {
  const c = new Chess(fen);
  for (const s of sans) c.move(s);
  return c;
};

test('chiếu hết: Đen thắng (thế cờ "nước đi của kẻ ngốc")', () => {
  assert.deepEqual(boardResult(play(['f3', 'e5', 'g4', 'Qh4#'])), { kind: 'checkmate', winner: 'b' });
});

test('hết nước đi (pat) là hòa', () => {
  assert.deepEqual(boardResult(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), { kind: 'draw', reason: 'stalemate' });
});

test('không đủ quân: Vua–Vua, Vua+Tượng, Vua+Mã, các Tượng cùng màu ô', () => {
  for (const fen of [
    '8/8/8/4k3/8/8/8/4K3 w - - 0 1',
    '8/8/8/4k3/8/8/8/2B1K3 w - - 0 1',
    '8/8/8/4k3/8/8/8/1N2K3 w - - 0 1',
    '8/8/8/4k3/8/2b5/8/2B1K3 w - - 0 1',
  ]) {
    assert.deepEqual(boardResult(new Chess(fen)), { kind: 'draw', reason: 'insufficient' }, fen);
  }
  // Tượng khác màu ô: vẫn có thể chiếu hết nên chưa hòa.
  assert.equal(boardResult(new Chess('8/8/8/4k3/8/3b4/8/2B1K3 w - - 0 1')), null);
});

test('lặp lại thế cờ 3 lần thì tự động hòa', () => {
  const sans = ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1'];
  assert.equal(boardResult(play(sans)), null);
  assert.deepEqual(boardResult(play([...sans, 'Ng8'])), { kind: 'draw', reason: 'threefold' });
});

test('luật 50 nước: tự động hòa ở ply thứ 100, nhưng chiếu hết ở nước đó vẫn tính chiếu hết', () => {
  assert.deepEqual(boardResult(play(['Ra3'], '6k1/8/8/8/8/8/R7/4K3 w - - 99 80')), { kind: 'draw', reason: 'fifty' });
  assert.deepEqual(boardResult(play(['Ra8#'], '6k1/5ppp/8/8/8/8/8/R5K1 w - - 99 80')), {
    kind: 'checkmate',
    winner: 'w',
  });
});

test('không được nhập thành qua ô bị tấn công', () => {
  const c = new Chess('r3k3/8/8/8/8/8/5r2/R3K2R w KQq - 0 1');
  const kingTargets = c.moves({ square: 'e1', verbose: true }).map((m) => m.to);
  assert.ok(!kingTargets.includes('g1'), 'O-O bị cấm vì f1 bị Xe f2 tấn công');
  assert.ok(kingTargets.includes('c1'), 'O-O-O vẫn được');
});

// ───────────── AI ─────────────

const input = (fen: string) => ({ startFen: fen, moves: [] });

test('AI: chiếu hết 1 nước (Trung bình, Khó)', () => {
  for (const d of ['medium', 'hard'] as const) {
    assert.deepEqual(chooseChessMove(input('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1'), d, seeded(1), 300), {
      from: 'a1',
      to: 'a8',
    });
  }
});

test('AI: ăn Hậu không được bảo vệ (Trung bình, Khó)', () => {
  for (const d of ['medium', 'hard'] as const) {
    assert.deepEqual(chooseChessMove(input('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1'), d, seeded(2), 300), {
      from: 'd1',
      to: 'd5',
    });
  }
});

test('AI: phong Hậu', () => {
  assert.deepEqual(chooseChessMove(input('8/P7/8/8/8/8/k7/7K w - - 0 1'), 'hard', seeded(3), 300), {
    from: 'a7',
    to: 'a8',
    promotion: 'q',
  });
});

test('AI: hàm đánh giá đối xứng (thế ban đầu = 0)', () => {
  assert.equal(evaluate(positionFromFen(START_FEN)), 0);
});

test('AI: mức Khó thắng mức Dễ', () => {
  const t0 = performance.now();
  const nodesStart = positionFromFen(START_FEN);
  perft(nodesStart, 4);
  const perftMs = performance.now() - t0;
  console.log(`  perft(4) của AI: ${perftMs.toFixed(0)} ms (~${Math.round(197281 / perftMs)}k nút/giây)`);

  const rng = seeded(11);
  for (const hardSide of ['w', 'b'] as const) {
    const c = new Chess();
    const moves: Array<{ from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }> = [];
    let result = boardResult(c);
    while (!result && moves.length < 300) {
      const d = c.turn() === hardSide ? 'hard' : 'easy';
      const m = chooseChessMove({ startFen: START_FEN, moves }, d, rng, d === 'hard' ? 100 : 50);
      assert.ok(m);
      c.move(m);
      moves.push(m);
      result = boardResult(c);
    }
    console.log(`  Khó cầm ${hardSide === 'w' ? 'Trắng' : 'Đen'}: ${moves.length} ply, ${JSON.stringify(result)}`);
    assert.ok(result?.kind === 'checkmate' && result.winner === hardSide);
  }
});

test('analyse: trả về nước hợp lệ, tìm được ít nhất 3 lớp trong 300 ms', () => {
  const r = analyse({ startFen: START_FEN, moves: [] }, 300);
  assert.ok(r.move);
  const legal = new Chess().moves({ verbose: true }).some((m) => m.from === r.move!.from && m.to === r.move!.to);
  assert.ok(legal, `nước không hợp lệ: ${r.move!.from}${r.move!.to}`);
  assert.ok(r.depth >= 3, `độ sâu ${r.depth}`);
});

test('analyse: thế chiếu liên tục tìm sâu tối đa không lỗi (giới hạn ply)', () => {
  // Hậu trắng có thể chiếu mãi; tìm tới độ sâu lớn không được vượt kích thước bảng killers.
  const r = analyse({ startFen: '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', moves: [] }, 400, 60);
  assert.ok(r.move);
});
