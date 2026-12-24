// Test luật và AI cờ gánh (libs/engines/coganh/engine.ts), theo docs/luat-co-ganh.md mục 9.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  A,
  ADJ,
  B,
  EMPTY,
  POINTS,
  Position,
  QUIET_LIMIT,
  analyse,
  chooseMove,
  encodeMove,
  hasDiagonals,
  isLegal,
  pt,
  resultOf,
} from '../libs/engines/coganh/engine.ts';

/** Dựng thế cờ từ 5 hàng, hàng đầu là y = 4 (phía B): 'a', 'b' hoặc '.'. */
function board(rows: string[], side: number = A): Position {
  const b = new Int8Array(POINTS);
  rows.forEach((row, r) => {
    for (let x = 0; x < 5; x++) b[pt(x, 4 - r)] = row[x] === 'a' ? A : row[x] === 'b' ? B : EMPTY;
  });
  return new Position(b, side);
}

const mv = (fx: number, fy: number, tx: number, ty: number) => encodeMove(pt(fx, fy), pt(tx, ty));

/** Bộ sinh số ngẫu nhiên cố định để test lặp lại được. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

test('thế ban đầu: mỗi bên 8 quân trên nửa vòng ngoài, 9 điểm giữa trống', () => {
  const p = new Position();
  assert.equal(p.counts[A], 8);
  assert.equal(p.counts[B], 8);
  assert.equal(p.side, A);
  for (const [x, y] of [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [4, 1], [4, 2]]) assert.equal(p.b[pt(x, y)], A);
  for (const [x, y] of [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [0, 3], [4, 3], [0, 2]]) assert.equal(p.b[pt(x, y)], B);
  for (let x = 1; x <= 3; x++) for (let y = 1; y <= 3; y++) assert.equal(p.b[pt(x, y)], EMPTY);
  assert.equal(resultOf(p), null);
});

test('đường đi: điểm chẵn 8 hướng, điểm lẻ 4 hướng, góc và mép đúng số hướng', () => {
  const deg = (x: number, y: number) => ADJ[pt(x, y)].length;
  assert.equal(deg(2, 2), 8);
  assert.equal(deg(1, 1), 8);
  assert.equal(deg(1, 2), 4);
  assert.equal(deg(0, 0), 3); // góc, có chéo
  assert.equal(deg(4, 0), 3);
  assert.equal(deg(1, 0), 3); // mép, điểm lẻ
  assert.equal(deg(2, 0), 5); // mép, điểm chẵn
  assert.equal(deg(0, 1), 3);
  assert.ok(hasDiagonals(pt(2, 2)) && !hasDiagonals(pt(1, 2)));
  assert.ok(ADJ[pt(1, 1)].includes(pt(2, 2)));
  assert.ok(!ADJ[pt(1, 2)].includes(pt(2, 3)));
  // Kề là quan hệ hai chiều.
  for (let i = 0; i < POINTS; i++) for (const n of ADJ[i]) assert.ok(ADJ[n].includes(i));
});

test('gánh 1 đường ngang: hai quân đối phương hai bên đổi màu', () => {
  const p = board(['b....', '.....', '.b.b.', '..a..', '.....']);
  p.make(mv(2, 1, 2, 2));
  assert.equal(p.b[pt(1, 2)], A);
  assert.equal(p.b[pt(3, 2)], A);
  assert.equal(p.b[pt(2, 2)], A);
  assert.equal(p.counts[A], 3);
  assert.equal(p.counts[B], 1);
  assert.deepEqual(p.lastFlips(), [pt(1, 2), pt(3, 2)]);
  assert.equal(p.quiet, 0);
});

test('gánh 2 đường cùng lúc', () => {
  const p = board(['....b', '..b..', '.b.b.', '.ab..', '.....']);
  p.make(mv(1, 1, 2, 2));
  assert.equal(p.counts[A], 5);
  assert.equal(p.counts[B], 1);
  for (const [x, y] of [[1, 2], [3, 2], [2, 3], [2, 1]]) assert.equal(p.b[pt(x, y)], A);
});

test('gánh chéo chỉ ở điểm chẵn', () => {
  // (2,2) chẵn: hai quân B ở (1,1) và (3,3) bị gánh.
  const p = board(['b....', '...b.', '.....', '.ba..', '.....']);
  p.make(mv(2, 1, 2, 2));
  assert.equal(p.b[pt(1, 1)], A);
  assert.equal(p.b[pt(3, 3)], A);
  // (1,2) lẻ: không có đường chéo, quân B ở (0,1) và (2,3) không bị gánh.
  const q = board(['b....', '..b..', 'a....', 'b....', '.....']);
  q.make(mv(0, 2, 1, 2));
  assert.equal(q.b[pt(0, 1)], B);
  assert.equal(q.b[pt(2, 3)], B);
  assert.equal(q.counts[B], 3);
});

test('không gánh khi chỉ có 1 quân đối phương kề bên', () => {
  const p = board(['b....', '.....', '.b...', '..a..', '.....']);
  p.make(mv(2, 1, 2, 2));
  assert.equal(p.b[pt(1, 2)], B);
  assert.equal(p.counts[B], 2);
  assert.equal(p.quiet, 1);
});

test('đi vào giữa hai quân đối phương: mình gánh họ, không bị kẹp', () => {
  // B đi vào (2,2) giữa hai quân A: hai quân A đổi sang B, quân B vẫn là B.
  const p = board(['..b..', '..b..', '.a.a.', '.....', 'a....'], B);
  p.make(mv(2, 3, 2, 2));
  assert.equal(p.b[pt(2, 2)], B);
  assert.equal(p.b[pt(1, 2)], B);
  assert.equal(p.b[pt(3, 2)], B);
  assert.equal(p.counts[A], 1);
});

test('vây: đối phương hết nước thì đổi hết màu và kết thúc ván', () => {
  const p = board(['ba...', 'a....', '.a...', '.....', '.....']);
  p.make(mv(1, 2, 1, 3));
  assert.equal(p.counts[B], 0);
  assert.equal(p.counts[A], 4);
  assert.ok(p.lastBlocked());
  assert.deepEqual(resultOf(p), { kind: 'win', winner: 'a', reason: 'vay' });
  // Đi lại: khôi phục cả quân bị đổi màu.
  p.unmake();
  assert.equal(p.b[pt(0, 4)], B);
  assert.equal(p.b[pt(1, 2)], A);
  assert.equal(p.counts[B], 1);
});

test('gánh hết quân đối phương: thắng', () => {
  const p = board(['.....', '.....', '.b.b.', '..a..', 'a....']);
  p.make(mv(2, 1, 2, 2));
  assert.deepEqual(resultOf(p), { kind: 'win', winner: 'a', reason: 'ganh' });
});

test('lặp thế cờ 3 lần thì hòa', () => {
  const p = new Position();
  const loop = [mv(1, 0, 1, 1), mv(2, 4, 2, 3), mv(1, 1, 1, 0), mv(2, 3, 2, 4)];
  for (let k = 0; k < 2; k++) {
    for (const m of loop) {
      assert.equal(resultOf(p), null);
      assert.ok(isLegal(p, m));
      p.make(m);
    }
  }
  assert.equal(p.repetitions(), 3);
  assert.deepEqual(resultOf(p), { kind: 'draw', reason: 'repetition' });
});

test('60 nước liên tiếp không đổi màu thì hòa', () => {
  const p = board(['b....', '.....', '.....', '.....', '....a']);
  p.quiet = QUIET_LIMIT - 1;
  p.make(mv(4, 0, 3, 0));
  assert.equal(p.quiet, QUIET_LIMIT);
  assert.deepEqual(resultOf(p), { kind: 'draw', reason: 'quiet' });
});

test('1000 ván ngẫu nhiên (400 nước đầu): luôn 16 quân, đi lại khôi phục đúng thế cờ', () => {
  const r = rng(7);
  for (let g = 0; g < 1000; g++) {
    const p = new Position();
    for (let ply = 0; ply < 400 && !resultOf(p); ply++) {
      const moves = p.generate();
      assert.ok(moves.length > 0);
      const m = moves[Math.floor(r() * moves.length)];
      const before = { b: p.b.slice(), hash: p.hash, quiet: p.quiet, counts: p.counts.slice() };
      p.make(m);
      let n = 0;
      for (let i = 0; i < POINTS; i++) if (p.b[i] !== EMPTY) n++;
      assert.equal(n, 16);
      assert.equal(p.counts[A] + p.counts[B], 16);
      if (g < 50) {
        p.unmake();
        assert.deepEqual(p.b, before.b);
        assert.equal(p.hash, before.hash);
        assert.equal(p.quiet, before.quiet);
        assert.deepEqual(p.counts, before.counts);
        p.make(m);
      }
    }
  }
});

test('100 ván ngẫu nhiên đều kết thúc (thắng, lặp 3 lần hoặc 60 nước không đổi màu)', () => {
  // Đi ngẫu nhiên thì quân đổi màu qua lại liên tục nên ván rất dài (trung vị khoảng 1 250 nước).
  const r = rng(11);
  const kinds = new Set<string>();
  for (let g = 0; g < 100; g++) {
    const p = new Position();
    let plies = 0;
    while (!resultOf(p)) {
      const moves = p.generate();
      p.make(moves[Math.floor(r() * moves.length)]);
      assert.ok(++plies < 100_000, 'ván quá dài');
    }
    const res = resultOf(p)!;
    kinds.add(`${res.kind}:${res.reason}`);
  }
  assert.ok(kinds.has('win:vay') && kinds.has('win:ganh') && kinds.has('draw:quiet'), [...kinds].join(', '));
});

test('AI: gánh hết quân đối phương khi có thể', () => {
  const p = board(['.....', '.....', '.b.b.', '..a..', 'a....']);
  const m = chooseMove(p, 'medium', rng(1));
  assert.equal(m, mv(2, 1, 2, 2));
});

test('AI: vây khi có thể', () => {
  const p = board(['ba...', 'a....', '.a...', '.....', '....a']);
  const r = analyse(p, 300);
  assert.equal(r.move, mv(1, 2, 1, 3));
  assert.ok(r.score > 50_000);
});

test('AI: ở thế ban đầu tìm được ít nhất 4 nước trong 300 ms', () => {
  const p = new Position();
  const r = analyse(p, 300);
  assert.ok(r.move >= 0);
  assert.ok(r.depth >= 4, `độ sâu ${r.depth}`);
});

test('AI Khó thắng AI Dễ', () => {
  const r = rng(3);
  let hardPoints = 0;
  for (let g = 0; g < 4; g++) {
    const p = new Position();
    // Ván chẵn: Khó cầm A (đi trước); ván lẻ: Khó cầm B.
    const hardColor = g % 2 === 0 ? A : B;
    while (!resultOf(p)) {
      const m = p.side === hardColor ? chooseMove(p, 'hard', r, 50) : chooseMove(p, 'easy', r, 20);
      p.make(m);
    }
    const res = resultOf(p)!;
    if (res.kind === 'win') hardPoints += res.winner === (hardColor === A ? 'a' : 'b') ? 2 : -2;
  }
  assert.ok(hardPoints > 0, `điểm của AI Khó: ${hardPoints}`);
});

test('AI thấy thế lặp qua nước gánh: không chọn nước gánh lại thành hòa khi đang hơn quân', () => {
  // Vòng 8 nước: A gánh (1,2),(3,2) rồi B gánh lại. Sau 15 nước B tới lượt, hơn 8–5; nước gánh lại
  // (2,3)-(2,2) lặp thế lần 3 (hòa) nên AI và gợi ý phải đi nước khác.
  const p = board(['bbbbb', '....b', 'bbbb.', '..a..', 'a...a']);
  const cycle = [
    mv(4, 0, 4, 1), mv(2, 2, 2, 3), mv(4, 1, 4, 0), mv(0, 2, 0, 3),
    mv(2, 1, 2, 2), mv(0, 3, 0, 2), mv(2, 2, 2, 1), mv(2, 3, 2, 2),
  ];
  for (let i = 0; i < 15; i++) {
    assert.ok(p.generate().includes(cycle[i % 8]), `nước ${i}`);
    p.make(cycle[i % 8]);
    assert.equal(resultOf(p), null, `nước ${i}`);
  }
  const recapture = cycle[7];
  p.make(recapture);
  assert.deepEqual(resultOf(p), { kind: 'draw', reason: 'repetition' });
  p.unmake();
  const a = analyse(p, 300);
  assert.notEqual(a.move, recapture);
  assert.ok(a.score > 100, `điểm ${a.score}`);
  assert.notEqual(chooseMove(p, 'hard', rng(1), 300), recapture);
});

test('còn quân mà không đi được (thế dựng tay) thì thua vì bị vây', () => {
  // A tới lượt, quân A duy nhất ở góc (0,0) bị quân B chặn kín cả 3 điểm kề.
  const p = board(['bbbbb', 'bbbbb', 'bbbbb', 'bb...', 'ab...'], A);
  assert.equal(p.hasMoves(A), false);
  assert.deepEqual(resultOf(p), { kind: 'win', winner: 'b', reason: 'vay' });
});
