// Test luật và AI cờ tướng (docs/luat-co-tuong.md mục 9). Chạy: yarn test
/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  Position,
  positionFromFen,
  START_FEN,
  boardResult,
  chooseMove,
  evaluate,
  fileOf,
  moveFrom,
  moveTo,
  notation,
  perft,
  rankOf,
  sq,
  analyse,
} from '../libs/engines/xiangqi/engine.ts';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Dựng thế cờ từ danh sách [ký hiệu FEN, x, y]. Chữ hoa là quân Đỏ. */
function position(pieces: Array<[string, number, number]>, side: 'w' | 'b' = 'w', half = 0): Position {
  const grid: string[][] = Array.from({ length: 10 }, () => new Array(9).fill(''));
  for (const [ch, x, y] of pieces) grid[y][x] = ch;
  const rows: string[] = [];
  for (let y = 9; y >= 0; y--) {
    let row = '';
    let empty = 0;
    for (let x = 0; x < 9; x++) {
      if (!grid[y][x]) empty++;
      else {
        if (empty) row += empty;
        empty = 0;
        row += grid[y][x];
      }
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return positionFromFen(`${rows.join('/')} ${side} - - ${half} 1`);
}

/** Các ô đích (dạng "x,y") của quân ở (x, y). */
function targets(p: Position, x: number, y: number): string[] {
  return p
    .legalMoves()
    .filter((m) => moveFrom(m) === sq(x, y))
    .map((m) => `${fileOf(moveTo(m))},${rankOf(moveTo(m))}`)
    .sort();
}

function play(p: Position, ...moves: Array<[number, number, number, number]>) {
  for (const [fx, fy, tx, ty] of moves) {
    const m = p.legalMoves().find((mm) => moveFrom(mm) === sq(fx, fy) && moveTo(mm) === sq(tx, ty));
    assert.ok(m !== undefined, `nước (${fx},${fy})→(${tx},${ty}) không hợp lệ`);
    p.make(m);
  }
  return p;
}

// Hai Tướng đặt lệch cột để không lộ mặt.
const KINGS: Array<[string, number, number]> = [
  ['K', 3, 0],
  ['k', 5, 9],
];

// ───────────── Bộ sinh nước ─────────────

test('perft từ thế ban đầu: 44, 1 920, 79 666, 3 290 240', () => {
  const p = positionFromFen(START_FEN);
  assert.deepEqual([1, 2, 3, 4].map((d) => perft(p, d)), [44, 1920, 79666, 3290240]);
  assert.equal(p.hash, p.computeHash());
  assert.equal(p.toFen(), START_FEN);
});

test('cản mắt Tượng và Tượng không qua sông', () => {
  const free = position([...KINGS, ['B', 2, 0]]);
  assert.deepEqual(targets(free, 2, 0), ['0,2', '4,2']);
  const blocked = position([...KINGS, ['B', 2, 0], ['n', 3, 1]]);
  assert.deepEqual(targets(blocked, 2, 0), ['0,2']);
  const atRiver = position([...KINGS, ['B', 2, 4]]);
  assert.deepEqual(targets(atRiver, 2, 4), ['0,2', '4,2']);
});

test('cản chân Mã khi đi', () => {
  const free = position([...KINGS, ['N', 4, 4]]);
  assert.equal(targets(free, 4, 4).length, 8);
  const blocked = position([...KINGS, ['N', 4, 4], ['p', 4, 5]]);
  assert.deepEqual(
    targets(blocked, 4, 4).filter((t) => t === '3,6' || t === '5,6'),
    [],
    'chân Mã phía trên bị cản thì không nhảy lên được',
  );
  assert.equal(targets(blocked, 4, 4).length, 6);
});

test('cản chân Mã khi kiểm tra chiếu (tính ngược)', () => {
  // Mã đỏ ở (3,7) nhảy tới Tướng đen ở (4,9) qua chân (3,8).
  const k = (extra: Array<[string, number, number]>) =>
    position([['K', 3, 0], ['k', 4, 9], ['N', 3, 7], ...extra], 'b');
  assert.equal(k([]).inCheck(), true);
  assert.equal(k([['p', 3, 8]]).inCheck(), false, 'chân Mã (3,8) bị cản');
  assert.equal(k([['a', 4, 8]]).inCheck(), true, 'ô thẳng kề Tướng không phải chân Mã');
});

test('Pháo ăn qua đúng 1 ngòi', () => {
  const base: Array<[string, number, number]> = [...KINGS, ['C', 4, 2], ['r', 4, 7]];
  const canCapture = (extra: Array<[string, number, number]>) =>
    targets(position([...base, ...extra]), 4, 2).includes('4,7');
  assert.equal(canCapture([]), false, '0 ngòi: không ăn');
  assert.equal(canCapture([['P', 4, 5]]), true, '1 ngòi');
  assert.equal(canCapture([['P', 4, 4], ['p', 4, 5]]), false, '2 ngòi: không ăn');
  // Pháo không đi qua quân khi không ăn.
  assert.ok(!targets(position([...base, ['P', 4, 4]]), 4, 2).includes('4,5'));
});

test('lộ mặt Tướng: quân che giữa không được rời cột', () => {
  const p = position([['K', 4, 0], ['k', 4, 9], ['R', 4, 5]]);
  const t = targets(p, 4, 5);
  assert.ok(t.every((s) => s.startsWith('4,')), 'Xe chỉ được đi dọc cột 4');
  assert.ok(t.length > 0);
  // Tướng không được bước vào cột có Tướng đối phương mà không có quân che.
  const q = position([['K', 3, 0], ['k', 4, 9]]);
  assert.ok(!targets(q, 3, 0).includes('4,0'));
});

test('Tốt trước và sau khi qua sông, tốt lụt', () => {
  assert.deepEqual(targets(position([...KINGS, ['P', 0, 3]]), 0, 3), ['0,4']);
  assert.deepEqual(targets(position([...KINGS, ['P', 2, 5]]), 2, 5), ['1,5', '2,6', '3,5']);
  assert.deepEqual(targets(position([['K', 3, 0], ['k', 5, 8], ['P', 1, 9]]), 1, 9), ['0,9', '2,9']);
  // Tốt đen tiến xuống dưới.
  assert.deepEqual(targets(position([...KINGS, ['p', 0, 6]], 'b'), 0, 6), ['0,5']);
});

// ───────────── Kết thúc ván ─────────────

test('bí nước (không bị chiếu, không còn nước đi) bị xử thua', () => {
  const p = position([['K', 3, 0], ['k', 4, 9], ['P', 3, 8], ['P', 5, 8]], 'b');
  assert.equal(p.inCheck(), false);
  assert.deepEqual(boardResult(p), { kind: 'stalemate', winner: 'r' });
});

test('chiếu hết', () => {
  // Xe đỏ chiếu theo hàng 9, hàng 8 bị Xe thứ hai khống chế.
  const p = position([['K', 3, 0], ['k', 4, 9], ['R', 0, 9], ['R', 1, 8]], 'b');
  assert.deepEqual(boardResult(p), { kind: 'checkmate', winner: 'r' });
});

test('chiếu mãi bị xử thua', () => {
  const p = position([['K', 3, 0], ['k', 4, 9], ['R', 0, 8]]);
  const cycle: Array<[number, number, number, number]> = [
    [0, 8, 0, 9], // chiếu
    [4, 9, 4, 8],
    [0, 9, 0, 8], // chiếu
    [4, 8, 4, 9],
  ];
  play(p, ...cycle);
  assert.equal(boardResult(p), null, 'thế ban đầu mới lặp 2 lần');
  play(p, ...cycle);
  // Thế ban đầu xuất hiện lần 3; trong đoạn lặp, mọi nước của Đỏ đều là nước chiếu.
  assert.deepEqual(boardResult(p), { kind: 'perpetual', winner: 'b' });
});

test('lặp nước không có chiếu là hòa', () => {
  const p = position([['K', 3, 0], ['k', 5, 9], ['R', 0, 0], ['r', 8, 9]]);
  const cycle: Array<[number, number, number, number]> = [
    [0, 0, 0, 1],
    [8, 9, 8, 8],
    [0, 1, 0, 0],
    [8, 8, 8, 9],
  ];
  play(p, ...cycle);
  assert.equal(boardResult(p), null);
  play(p, ...cycle);
  assert.deepEqual(boardResult(p), { kind: 'draw', reason: 'repetition' });
});

test('cả hai bên hết quân tấn công thì hòa', () => {
  const p = position([['K', 4, 0], ['k', 3, 9], ['A', 4, 1], ['b', 2, 9]]);
  assert.deepEqual(boardResult(p), { kind: 'draw', reason: 'no-attackers' });
});

test('100 ply không ăn quân thì hòa', () => {
  const p = position([['K', 3, 0], ['k', 5, 9], ['R', 0, 0], ['r', 8, 9]], 'w', 99);
  play(p, [0, 0, 0, 1]);
  assert.deepEqual(boardResult(p), { kind: 'draw', reason: 'fifty' });
});

// ───────────── Ký hiệu ─────────────

test('ký hiệu nước đi: P2-5, M8.7, X1.1, Pt/1', () => {
  const p = positionFromFen(START_FEN);
  const find = (fx: number, fy: number, tx: number, ty: number) =>
    p.legalMoves().find((m) => moveFrom(m) === sq(fx, fy) && moveTo(m) === sq(tx, ty))!;
  let m = find(7, 2, 4, 2);
  assert.equal(notation(p, m), 'P2-5');
  p.make(m);
  m = find(7, 9, 6, 7);
  assert.equal(notation(p, m), 'M8.7');
  p.make(m);
  assert.equal(notation(p, find(8, 0, 8, 1)), 'X1.1');
  // Hai Pháo đỏ cùng cột 5: Pháo đứng trước lùi 1.
  const q = position([...KINGS, ['C', 4, 2], ['C', 4, 5]]);
  const qm = q.legalMoves().find((mm) => moveFrom(mm) === sq(4, 5) && moveTo(mm) === sq(4, 4))!;
  assert.equal(notation(q, qm), 'Pt/1');
});

// ───────────── AI ─────────────

test('AI: hàm đánh giá đối xứng (thế ban đầu = 0)', () => {
  assert.equal(evaluate(positionFromFen(START_FEN)), 0);
});

test('AI: chiếu hết 1 nước (Trung bình, Khó)', () => {
  // Xe đỏ (1,8) khống chế hàng 8; Xe (0,0) lên (0,9) là chiếu hết.
  for (const d of ['medium', 'hard'] as const) {
    const p = position([['K', 3, 0], ['k', 4, 9], ['R', 0, 0], ['R', 1, 8]]);
    const m = chooseMove(p, d, seeded(1), 300);
    assert.deepEqual([moveFrom(m), moveTo(m)], [sq(0, 0), sq(0, 9)], `mức ${d}`);
  }
});

test('AI: ăn Xe không được bảo vệ', () => {
  const p = position([...KINGS, ['R', 0, 0], ['r', 0, 6], ['p', 4, 6]]);
  const m = chooseMove(p, 'medium', seeded(2), 300);
  assert.deepEqual([moveFrom(m), moveTo(m)], [sq(0, 0), sq(0, 6)]);
});

test('AI: không chọn nước chiếu mãi khi có nước khác', () => {
  // Đỏ đã chiếu 1 vòng; chiếu tiếp là lặp lại thế cờ trong khi chỉ mình Đỏ chiếu: AI coi đó là nước thua.
  const p = position([['K', 3, 0], ['k', 4, 9], ['R', 0, 8], ['P', 8, 3]]);
  const cycle: Array<[number, number, number, number]> = [
    [0, 8, 0, 9],
    [4, 9, 4, 8],
    [0, 9, 0, 8],
    [4, 8, 4, 9],
  ];
  play(p, ...cycle);
  const m = chooseMove(p, 'hard', seeded(3), 300);
  assert.notDeepEqual([moveFrom(m), moveTo(m)], [sq(0, 8), sq(0, 9)]);
});

test('AI: mức Khó thắng mức Dễ', () => {
  const t0 = performance.now();
  perft(positionFromFen(START_FEN), 3);
  console.log(`  perft(3): ${(performance.now() - t0).toFixed(0)} ms`);
  const rng = seeded(11);
  for (const hardSide of [0, 8]) {
    const p = positionFromFen(START_FEN);
    let result = boardResult(p);
    let plies = 0;
    while (!result && plies < 300) {
      const d = p.side === hardSide ? 'hard' : 'easy';
      p.make(chooseMove(p, d, rng, d === 'hard' ? 150 : 50));
      plies++;
      result = boardResult(p);
    }
    console.log(`  Khó cầm ${hardSide ? 'Đen' : 'Đỏ'}: ${plies} ply, ${JSON.stringify(result)}`);
    assert.ok(result && 'winner' in result && result.winner === (hardSide ? 'b' : 'r'));
  }
});

test('analyse: trả về nước hợp lệ, tìm được ít nhất 3 lớp trong 300 ms', () => {
  const p = positionFromFen(START_FEN);
  const r = analyse(p, 300);
  assert.ok(p.legalMoves().includes(r.move));
  assert.ok(r.depth >= 3, `độ sâu ${r.depth}`);
});
