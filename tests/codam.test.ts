// Test luật và AI cờ đam (libs/engines/codam/engine.ts), theo docs/luat-co-dam.md mục 7.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  BLACK,
  B_KING,
  B_MAN,
  EMPTY,
  KING_MOVES_LIMIT,
  type Move,
  Position,
  WHITE,
  W_KING,
  W_MAN,
  analyse,
  chooseMove,
  endgameLimit,
  evaluateForSideToMove,
  notation,
  perft,
  resultOf,
  squareNumber,
  squareOf,
} from '../libs/engines/codam/engine.ts';
import { currentSquare, jumpedSoFar, nextTargets, tapSquare } from '../libs/engines/codam/selection.ts';

const N = 10;
const at = (x: number, y: number, n = N) => y * n + x;

/** Dựng thế cờ: danh sách [x, y, giá trị quân]. */
function pos(pieces: Array<[number, number, number]>, side = WHITE, n = N): Position {
  const b = new Int8Array(n * n);
  for (const [x, y, v] of pieces) {
    assert.equal((x + y) % 2, 0, `(${x},${y}) không phải ô tối`);
    b[at(x, y, n)] = v;
  }
  return new Position(n, b, side);
}

const xy = (s: number, n = N) => [s % n, Math.floor(s / n)];
const dests = (moves: Move[]) => moves.map((m) => xy(m.to).join(',')).sort();

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

test('số hiệu ô FMJD: hai chiều khớp nhau, quân Trắng ở 31–50, quân Đen ở 1–20', () => {
  for (const n of [8, 10]) {
    for (let k = 1; k <= (n * n) / 2; k++) assert.equal(squareNumber(n, squareOf(n, k)), k);
  }
  const p = new Position(10);
  const white: number[] = [];
  const black: number[] = [];
  for (let s = 0; s < 100; s++) {
    if (p.b[s] === W_MAN) white.push(squareNumber(10, s));
    if (p.b[s] === B_MAN) black.push(squareNumber(10, s));
  }
  assert.deepEqual(white.sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => 31 + i));
  assert.deepEqual(black.sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => 1 + i));
});

test('thế đầu 10×10: 20 quân mỗi bên, Trắng có 9 nước', () => {
  const p = new Position(10);
  assert.equal(p.pieces(WHITE), 20);
  assert.equal(p.pieces(BLACK), 20);
  assert.deepEqual(
    p.generate().map((m) => notation(10, m)).sort(),
    ['31-26', '31-27', '32-27', '32-28', '33-28', '33-29', '34-29', '34-30', '35-30'],
  );
});

test('thế đầu 8×8: 12 quân mỗi bên, Trắng có 7 nước', () => {
  const p = new Position(8);
  assert.equal(p.pieces(WHITE), 12);
  assert.equal(p.pieces(BLACK), 12);
  assert.equal(p.generate().length, 7);
});

test('perft 10×10 (số liệu đã công bố cho luật quốc tế): 9, 81, 658, 4265, 27117, 167140', () => {
  const p = new Position(10);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((d) => perft(p, d)), [9, 81, 658, 4265, 27117, 167140]);
});

test('perft 8×8: 7, 49, 302, 1469, 7473, 37628', () => {
  // Không tìm được số liệu công bố cho luật quốc tế trên bàn 8×8; đây là số do chính engine tính (cùng
  // code với bàn 10×10 đã khớp số liệu công bố), giữ làm mốc chống hồi quy. Checkers kiểu Anh cho
  // 7361 ở độ sâu 5 vì quân thường không được ăn lùi.
  const p = new Position(8);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((d) => perft(p, d)), [7, 49, 302, 1469, 7473, 37628]);
});

test('quân thường chỉ đi tiến; ăn được cả tiến lẫn lùi', () => {
  const p = pos([[4, 4, W_MAN], [1, 9, B_MAN]]);
  assert.deepEqual(dests(p.generate()), ['3,5', '5,5']);
  // Quân Đen ở phía sau bên trái: bắt buộc ăn lùi.
  const q = pos([[4, 4, W_MAN], [3, 3, B_MAN], [1, 9, B_MAN]]);
  const moves = q.generate();
  assert.equal(moves.length, 1);
  assert.deepEqual(xy(moves[0].to), [2, 2]);
  assert.deepEqual(moves[0].caps, [at(3, 3)]);
});

test('Vua bay: đi xa nhiều ô, ăn xong đáp được ở mọi ô trống phía sau', () => {
  const p = pos([[0, 0, W_KING], [9, 1, B_MAN]]);
  assert.equal(p.generate().length, 9);
  const q = pos([[0, 0, W_KING], [3, 3, B_MAN]]);
  const moves = q.generate();
  assert.deepEqual(dests(moves), ['4,4', '5,5', '6,6', '7,7', '8,8', '9,9']);
  assert.ok(moves.every((m) => m.caps.length === 1 && m.caps[0] === at(3, 3)));
});

test('bắt buộc ăn, và phải chọn cách ăn được nhiều quân nhất', () => {
  // Quân (1,1) ăn được 3 quân; quân (6,0) chỉ ăn được 1 quân; quân (9,3) đi thường được.
  const p = pos([
    [1, 1, W_MAN],
    [6, 0, W_MAN],
    [9, 3, W_MAN],
    [2, 2, B_MAN],
    [4, 4, B_MAN],
    [6, 6, B_MAN],
    [7, 1, B_MAN],
  ]);
  const moves = p.generate();
  assert.equal(moves.length, 1);
  assert.deepEqual(xy(moves[0].from), [1, 1]);
  assert.deepEqual(xy(moves[0].to), [7, 7]);
  assert.equal(moves[0].caps.length, 3);
  assert.equal(notation(10, moves[0]).includes('x'), true);
});

test('không nhảy qua cùng một quân 2 lần', () => {
  // Ăn (3,3) tới (4,4), ăn (5,3) tới (6,2); không được ăn lại (5,3) để quay về (4,4).
  const p = pos([[2, 2, W_MAN], [3, 3, B_MAN], [5, 3, B_MAN]]);
  const moves = p.generate();
  assert.equal(moves.length, 1);
  assert.equal(moves[0].caps.length, 2);
  assert.deepEqual(xy(moves[0].to), [6, 2]);
});

test('quân bị ăn vẫn chặn đường đến hết chuỗi (luật Thổ Nhĩ Kỳ)', () => {
  // Vua (3,7) ăn (5,5), (6,2), (4,2) rồi tới (3,3). Nếu (5,5) bị nhấc ngay thì Vua còn bay qua
  // (5,5) ăn tiếp (6,6); nhưng quân bị ăn chỉ được nhấc sau khi xong chuỗi nên tối đa là 3 quân.
  const p = pos([[3, 7, W_KING], [5, 5, B_MAN], [6, 2, B_MAN], [4, 2, B_MAN], [6, 6, B_MAN]]);
  const moves = p.generate();
  assert.ok(moves.every((m) => m.caps.length === 3));
  assert.ok(moves.every((m) => !m.caps.includes(at(6, 6))));
  assert.deepEqual(dests(moves), ['0,6', '1,5', '2,4', '3,3']);
  // Sau khi ăn, 3 quân bị ăn được nhấc ra, quân (6,6) còn lại.
  p.make(moves[0]);
  assert.equal(p.pieces(BLACK), 1);
  assert.equal(p.b[at(6, 6)], B_MAN);
});

test('đi qua hàng cuối trong lúc ăn chuỗi thì không phong; dừng ở hàng cuối thì phong', () => {
  const p = pos([[1, 7, W_MAN], [2, 8, B_MAN], [4, 8, B_MAN], [9, 1, B_MAN]]);
  const moves = p.generate();
  assert.equal(moves.length, 1);
  assert.deepEqual(xy(moves[0].to), [5, 7]);
  p.make(moves[0]);
  assert.equal(p.b[at(5, 7)], W_MAN);
  const q = pos([[1, 7, W_MAN], [2, 8, B_MAN], [9, 1, B_MAN]]);
  const m2 = q.generate();
  assert.equal(m2.length, 1);
  q.make(m2[0]);
  assert.equal(q.b[at(3, 9)], W_KING);
  assert.equal(q.counts[1], 1);
  // Đi lại: quân trở lại là quân thường, quân bị ăn trở lại bàn.
  q.unmake();
  assert.equal(q.b[at(1, 7)], W_MAN);
  assert.equal(q.b[at(2, 8)], B_MAN);
  assert.equal(q.counts[0], 1);
  assert.equal(q.counts[1], 0);
});

test('hết nước đi là thua; hết quân là thua', () => {
  // Quân Trắng (1,1) bị chặn: (0,2) và (2,2) có quân Đen, không ăn được.
  const p = pos([[1, 1, W_MAN], [0, 2, B_MAN], [2, 2, B_MAN], [3, 3, B_MAN]]);
  assert.deepEqual(resultOf(p), { kind: 'win', winner: 'black', reason: 'blocked' });
  const q = pos([[4, 4, W_MAN], [5, 5, B_MAN]]);
  q.make(q.generate()[0]);
  assert.deepEqual(resultOf(q), { kind: 'win', winner: 'white', reason: 'no-pieces' });
});

test('lặp thế cờ 3 lần thì hòa', () => {
  const p = pos([[0, 0, W_KING], [0, 6, W_MAN], [9, 1, B_KING], [0, 8, B_MAN]]);
  const find = (fx: number, fy: number, tx: number, ty: number) =>
    p.generate().find((m) => m.from === at(fx, fy) && m.to === at(tx, ty))!;
  for (let k = 0; k < 2; k++) {
    assert.equal(resultOf(p), null);
    p.make(find(0, 0, 1, 1));
    p.make(find(9, 1, 8, 0));
    p.make(find(1, 1, 0, 0));
    p.make(find(8, 0, 9, 1));
  }
  assert.deepEqual(resultOf(p), { kind: 'draw', reason: 'repetition' });
});

test('25 nước mỗi bên chỉ đi Vua, không ăn quân thì hòa', () => {
  const p = pos([[0, 0, W_KING], [0, 6, W_MAN], [9, 1, B_KING], [0, 8, B_MAN]]);
  p.kingQuiet = KING_MOVES_LIMIT - 1;
  p.make(p.generate().find((m) => m.from === at(0, 0))!);
  assert.deepEqual(resultOf(p), { kind: 'draw', reason: 'kings' });
  // Đi quân thường thì đếm lại từ đầu.
  const q = pos([[0, 0, W_KING], [0, 6, W_MAN], [9, 1, B_KING], [0, 8, B_MAN]]);
  q.kingQuiet = KING_MOVES_LIMIT - 1;
  q.make(q.generate().find((m) => m.from === at(0, 6))!);
  assert.equal(q.kingQuiet, 0);
});

test('tàn cuộc 1 Vua đơn độc: 16 nước (3 quân) hoặc 5 nước (2 quân, 1 Vua) mỗi bên thì hòa', () => {
  assert.equal(endgameLimit([0, 3, 0, 1]), 32);
  assert.equal(endgameLimit([1, 2, 0, 1]), 32);
  assert.equal(endgameLimit([2, 1, 0, 1]), 32);
  assert.equal(endgameLimit([0, 2, 0, 1]), 10);
  assert.equal(endgameLimit([1, 1, 0, 1]), 10);
  assert.equal(endgameLimit([0, 1, 0, 1]), 10);
  assert.equal(endgameLimit([0, 1, 0, 2]), 10);
  assert.equal(endgameLimit([3, 0, 0, 1]), 0);
  assert.equal(endgameLimit([0, 4, 0, 1]), 0);
  assert.equal(endgameLimit([0, 2, 1, 1]), 0);
  const p = pos([[0, 0, W_KING], [2, 0, W_KING], [9, 1, B_KING]]);
  p.egCount = 9;
  p.make(p.generate().find((m) => m.from === at(0, 0) && m.to === at(1, 1))!);
  assert.deepEqual(resultOf(p), { kind: 'draw', reason: 'endgame' });
});

test('100 ván ngẫu nhiên 8×8 và 10×10: đi lại khôi phục đúng thế cờ, số quân khớp bàn cờ', () => {
  const r = rng(13);
  for (let g = 0; g < 100; g++) {
    const n = g % 2 ? 8 : 10;
    const p = new Position(n);
    for (let ply = 0; ply < 300 && !resultOf(p); ply++) {
      const moves = p.generate();
      const m = moves[Math.floor(r() * moves.length)];
      const before = { b: p.b.slice(), hash: p.hash, counts: p.counts.slice() };
      p.make(m);
      const counts = [0, 0, 0, 0];
      for (const v of p.b) {
        if (v === W_MAN) counts[0]++;
        if (v === W_KING) counts[1]++;
        if (v === B_MAN) counts[2]++;
        if (v === B_KING) counts[3]++;
      }
      assert.deepEqual(counts, p.counts);
      if (g < 20) {
        p.unmake();
        assert.deepEqual(p.b, before.b);
        assert.equal(p.hash, before.hash);
        assert.deepEqual(p.counts, before.counts);
        p.make(m);
      }
      for (let s = 0; s < n * n; s++) if (((s % n) + Math.floor(s / n)) % 2 === 1) assert.equal(p.b[s], EMPTY);
    }
  }
});

test('AI: thí 1 quân để ăn lại 2 quân', () => {
  // Trắng đi (3,3)-(4,4) [32-28]: Đen (5,5) bắt buộc ăn về (3,3), rồi Trắng (2,2) ăn (3,3) và ăn tiếp
  // (5,3) hoặc (3,5). Các nước khác không được lợi gì.
  const p = pos([[1, 1, W_MAN], [2, 2, W_MAN], [3, 3, W_MAN], [5, 5, B_MAN], [5, 3, B_MAN], [3, 5, B_MAN]]);
  const m = chooseMove(p, 'medium', rng(1), 300)!;
  assert.equal(notation(10, m), '32-28');
  const a = analyse(p, 300);
  assert.equal(notation(10, a.move!), '32-28');
  assert.ok(a.score > 50, `điểm ${a.score}`);
});

test('AI Khó thắng AI Dễ (8×8)', () => {
  const r = rng(3);
  let points = 0;
  for (let g = 0; g < 4; g++) {
    const p = new Position(8);
    const hardColor = g % 2 === 0 ? WHITE : BLACK;
    for (let ply = 0; ply < 400 && !resultOf(p); ply++) {
      const m = p.side === hardColor ? chooseMove(p, 'hard', r, 50) : chooseMove(p, 'easy', r, 20);
      p.make(m!);
    }
    const res = resultOf(p);
    if (res?.kind === 'win') points += res.winner === (hardColor === WHITE ? 'white' : 'black') ? 1 : -1;
  }
  assert.ok(points >= 2, `điểm của AI Khó: ${points}`);
});

test('chọn nước bằng cách chạm: chạm từng ô đáp, chỉ còn một đường thì tự đi hết', () => {
  // Thế của test luật Thổ Nhĩ Kỳ: Vua (3,7) ăn 3 quân qua (7,3), (5,1), rồi đáp ở 1 trong 4 ô.
  const p = pos([[3, 7, W_KING], [5, 5, B_MAN], [6, 2, B_MAN], [4, 2, B_MAN], [6, 6, B_MAN]]);
  const legal = p.generate();
  let r = tapSquare(legal, null, at(3, 7));
  assert.deepEqual(r.sel, { from: at(3, 7), path: [] });
  assert.deepEqual(nextTargets(legal, r.sel), [at(7, 3)]);
  r = tapSquare(legal, r.sel, at(7, 3));
  assert.equal(r.move, null);
  assert.equal(currentSquare(r.sel), at(7, 3));
  assert.deepEqual(jumpedSoFar(legal, r.sel), [at(5, 5)]);
  r = tapSquare(legal, r.sel, at(5, 1));
  assert.deepEqual(nextTargets(legal, r.sel).sort((a, b) => a - b), [at(3, 3), at(2, 4), at(1, 5), at(0, 6)].sort((a, b) => a - b));
  r = tapSquare(legal, r.sel, at(2, 4));
  assert.equal(r.sel, null);
  assert.deepEqual(xy(r.move!.to), [2, 4]);
  assert.equal(r.move!.caps.length, 3);
  // Chạm ô không hợp lệ thì bỏ chọn; chạm lại quân đang chọn cũng bỏ chọn.
  assert.equal(tapSquare(legal, { from: at(3, 7), path: [] }, at(9, 9)).sel, null);
  assert.equal(tapSquare(legal, { from: at(3, 7), path: [] }, at(3, 7)).sel, null);
  // Ăn chuỗi chỉ có một đường: chạm ô đáp đầu tiên là đi hết cả chuỗi.
  const q = pos([[1, 1, W_MAN], [2, 2, B_MAN], [4, 4, B_MAN], [6, 6, B_MAN]]);
  const lq = q.generate();
  const r2 = tapSquare(lq, { from: at(1, 1), path: [] }, at(3, 3));
  assert.deepEqual(xy(r2.move!.to), [7, 7]);
});

test('hết nước đi xét trước luật hòa: nước chặn đúng lúc chạm giới hạn tàn cuộc vẫn là thắng', () => {
  // 2 Vua Trắng (2,2), (0,2) với Vua Đen trơ trọi ở góc (0,0). Trắng (0,2)-(1,1) [36-41] làm Đen hết nước;
  // giới hạn tàn cuộc 2 Vua với 1 Vua là 10 nước, đã đếm 9.
  for (const eg of [0, 9]) {
    const p = pos([[0, 0, B_KING], [2, 2, W_KING], [0, 2, W_KING]]);
    p.egCount = eg;
    const block = p.generate().find((m) => m.from === at(0, 2) && m.to === at(1, 1))!;
    const q = p.clone();
    q.make(block);
    assert.deepEqual(resultOf(q), { kind: 'win', winner: 'white', reason: 'blocked' });
    const a = analyse(p, 500);
    assert.equal(a.move!.to, at(1, 1), `egCount ${eg}`);
    assert.ok(a.score > 90000, `egCount ${eg}: điểm ${a.score}`);
  }
});

test('đánh giá hòa khi chỉ có một nước (bắt buộc ăn) vẫn tìm, không dùng điểm tĩnh', () => {
  // Thế của test "thí 1 quân để ăn lại 2 quân" sau khi Trắng đi 32-28: Đen chỉ có một nước ăn bắt buộc,
  // sau đó Trắng ăn lại 2 quân. Điểm theo góc nhìn Đen phải xấu rõ (máy cầm Trắng không nhận hòa).
  const p = pos([[1, 1, W_MAN], [2, 2, W_MAN], [4, 4, W_MAN], [5, 5, B_MAN], [5, 3, B_MAN], [3, 5, B_MAN]], BLACK);
  assert.equal(p.generate().length, 1);
  assert.ok(evaluateForSideToMove(p) < -50, `điểm ${evaluateForSideToMove(p)}`);
  const a = analyse(p, 300);
  assert.ok(a.depth > 0, 'phân tích vẫn tìm khi chỉ có một nước');
});

test('ký hiệu: nước ăn trùng ô đi và ô đến với nước khác thì ghi đủ các ô đáp', () => {
  // Hai cách ăn giả định từ (4,8) tới (4,4): qua (2,6) hoặc qua (6,6).
  const a: Move = { from: at(4, 8), to: at(4, 4), path: [at(2, 6), at(4, 4)], caps: [at(3, 7), at(3, 5)] };
  const b: Move = { from: at(4, 8), to: at(4, 4), path: [at(6, 6), at(4, 4)], caps: [at(5, 7), at(5, 5)] };
  const plain = `${squareNumber(N, a.from)}x${squareNumber(N, a.to)}`;
  assert.equal(notation(N, a), plain);
  assert.equal(notation(N, a, [a]), plain, 'không trùng thì ghi ngắn');
  assert.equal(notation(N, a, [a, b]), [a.from, ...a.path].map((s) => squareNumber(N, s)).join('x'));
  assert.notEqual(notation(N, a, [a, b]), notation(N, b, [a, b]));
});
