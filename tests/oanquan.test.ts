// Test luật và AI Ô ăn quan (libs/engines/oanquan/engine.ts), theo docs/luat-o-an-quan.md mục 10.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  type Frame,
  type Pos,
  MAX_PICKUPS,
  MAX_PLIES,
  analyse,
  chooseMove,
  evaluateForSideToMove,
  initialPos,
  isLegal,
  legalMoves,
  play,
  resultOf,
  score,
  summarize,
} from '../libs/engines/oanquan/engine.ts';

/** Dựng thế cờ: `dan` 12 ô, quan ở các ô trong `quan`, kho và lượt tùy chọn. */
function pos(dan: number[], opts: Partial<Omit<Pos, 'dan'>> & { quanCells?: number[] } = {}): Pos {
  const quan = new Array(12).fill(0);
  for (const c of opts.quanCells ?? [0, 6]) quan[c] = 1;
  return {
    dan: dan.slice(),
    quan,
    storeDan: opts.storeDan ?? [0, 0],
    storeQuan: opts.storeQuan ?? [0, 0],
    debt: opts.debt ?? [0, 0],
    turn: opts.turn ?? 0,
    ply: opts.ply ?? 0,
    over: false,
    end: '',
  };
}

const total = (p: Pos) => ({
  dan: p.dan.reduce((a, b) => a + b, 0) + p.storeDan[0] + p.storeDan[1],
  quan: p.quan.reduce((a, b) => a + b, 0) + p.storeQuan[0] + p.storeQuan[1],
});

test('thế đầu: 50 dân, 2 quan, Đỏ có 10 nước (5 ô × 2 hướng)', () => {
  const p = initialPos();
  assert.deepEqual(total(p), { dan: 50, quan: 2 });
  assert.equal(legalMoves(p).length, 10);
  assert.ok(legalMoves(p).every((m) => m.cell >= 1 && m.cell <= 5));
});

test('rải, bốc ô kế tiếp rải tiếp, gặp ô trống thì ăn ô sau nó (ăn được cả quan)', () => {
  // Ô 5 (5 dân) rải sang phải: 6,7,8,9,10 → ô 11 còn dân, bốc 5 rải 0,1,2,3,4 → ô 5 trống → ăn ô 6.
  const q = play(initialPos(), { cell: 5, dir: 1 });
  assert.equal(q.storeQuan[0], 1);
  assert.equal(q.storeDan[0], 1);
  assert.equal(q.quan[6] + q.dan[6], 0);
  assert.equal(q.turn, 1);
  assert.equal(score(q, 0), 11);
  assert.deepEqual(q.dan, [1, 6, 6, 6, 6, 0, 0, 6, 6, 6, 6, 0]);
});

test('rải xong mà ô kế tiếp là ô quan thì hết lượt', () => {
  // Ô 4 có 1 dân, rải sang phải vào ô 5; ô kế tiếp là quan 6 → hết lượt, không ăn gì.
  const p = pos([0, 2, 0, 0, 1, 0, 3, 2, 2, 2, 2, 2]);
  const q = play(p, { cell: 4, dir: 1 });
  assert.equal(q.dan[5], 1);
  assert.equal(score(q, 0), 0);
  assert.equal(q.turn, 1);
});

test('rải xong mà hai ô kế tiếp đều trống thì hết lượt', () => {
  const p = pos([0, 1, 0, 0, 0, 3, 0, 2, 2, 2, 2, 2]);
  const q = play(p, { cell: 1, dir: 1 });
  assert.deepEqual(q.dan.slice(0, 6), [0, 0, 1, 0, 0, 3]);
  assert.equal(score(q, 0), 0);
});

test('ăn dây: trống một ô, có quân một ô, ăn liên tiếp', () => {
  // Ô 1 (1 dân) rải vào ô 2; ô 3 trống → ăn ô 4 (2); ô 5 trống → ăn ô 6 (quan + 3 dân); ô 7 có quân → dừng.
  const p = pos([0, 1, 0, 0, 2, 0, 3, 2, 2, 2, 2, 2]);
  const q = play(p, { cell: 1, dir: 1 });
  assert.equal(q.storeDan[0], 5);
  assert.equal(q.storeQuan[0], 1);
  assert.equal(score(q, 0), 15);
  assert.equal(q.dan[7], 2, 'ô 7 có quân nên dừng, không ăn');
});

test('rải theo chiều ngược lại (giảm chỉ số) và rải vòng qua cả bàn', () => {
  // Ô 1 có 13 dân rải sang trái: qua 0, 11, 10, ... vòng hết bàn và thêm 1 viên.
  const p = pos([0, 13, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], { quanCells: [] });
  const frames: Frame[] = [];
  const q = play(p, { cell: 1, dir: -1 }, frames);
  assert.equal(frames.filter((f) => f.kind === 'drop').length >= 13, true);
  assert.deepEqual(total(q), { dan: 13, quan: 0 });
});

test('hết dân phải rải lại 5 dân từ kho', () => {
  // Đỏ ăn ô 9 (dân cuối cùng của Xanh) → hàng Xanh trống → Xanh rải lại 5 dân từ kho của mình.
  const p = pos([0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], { storeDan: [0, 7], quanCells: [0] });
  p.dan[5] = 1;
  // Ô 5 (1 dân) rải sang phải vào quan 6 (không có quan, 0 dân); ô 7 trống → ăn ô 8.
  const frames: Frame[] = [];
  const q = play(p, { cell: 5, dir: 1 }, frames);
  assert.equal(q.turn, 1);
  assert.deepEqual(q.dan.slice(7), [1, 1, 1, 1, 1]);
  assert.equal(q.storeDan[1], 2);
  assert.deepEqual(summarize(frames).scatter, { side: 1, borrowed: 0 });
});

test('không đủ 5 dân để rải lại thì vay đối phương, trừ điểm bên vay và trả lại bên cho vay', () => {
  const p = pos([0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0], { storeDan: [9, 2], quanCells: [0] });
  const q = play(p, { cell: 5, dir: 1 });
  // Đỏ ăn 1 dân ở ô 8 → kho Đỏ 10. Xanh có 2, vay 3 của Đỏ.
  assert.equal(q.storeDan[1], 0);
  assert.equal(q.storeDan[0], 7);
  assert.deepEqual(q.debt, [0, 3]);
  // Điểm không đổi vì việc vay: Đỏ 7 + 3 = 10, Xanh 0 − 3 = −3 (5 dân đã ra bàn).
  assert.equal(score(q, 0), 10);
  assert.equal(score(q, 1), -3);
});

test('hết hai quan thì thu dân trên hàng mỗi bên về kho, tính điểm', () => {
  // Chỉ còn quan ở ô 6; Đỏ ăn được ô 6 → hết quan → thu quân.
  const p = pos([0, 0, 0, 0, 1, 0, 0, 0, 2, 0, 3, 0], { quanCells: [6], storeQuan: [0, 1], storeDan: [4, 6] });
  p.dan[1] = 2;
  const q = play(p, { cell: 4, dir: 1 });
  // Ô 4 rải vào ô 5; ô 6 là ô quan → hết lượt (không ăn). Chưa kết thúc.
  assert.equal(q.over, false);
  // Thế khác: ô 3 rải vào ô 4; ô 5 trống → ăn ô 6 (quan); ô 7 có quân nên dừng → hết hai quan.
  const p2 = pos([0, 2, 0, 1, 0, 0, 0, 1, 2, 0, 3, 0], { quanCells: [6], storeQuan: [0, 1], storeDan: [4, 6] });
  const q2 = play(p2, { cell: 3, dir: 1 });
  assert.equal(q2.over, true);
  // Đỏ: kho 4 dân + 1 quan, thu hàng: ô 1 (2) + ô 4 (1) = 3 → 10 + 7 = 17.
  // Xanh: 1 quan + 6 dân, thu hàng: ô 7 (1) + ô 8 (2) + ô 10 (3) = 6 → 10 + 12 = 22.
  assert.equal(score(q2, 0), 17);
  assert.equal(score(q2, 1), 22);
  assert.deepEqual(resultOf(q2), { kind: 'win', winner: 'b', scores: [17, 22] });
  // Không chặn bằng ô 7 thì ăn dây tiếp ô 8 và ô 10: Đỏ ăn 10 + 2 + 3.
  const p3 = pos([0, 2, 0, 1, 0, 0, 0, 0, 2, 0, 3, 0], { quanCells: [6], storeQuan: [0, 1], storeDan: [4, 6] });
  const q3 = play(p3, { cell: 3, dir: 1 });
  assert.equal(score(q3, 0), 22);
  assert.equal(score(q3, 1), 16);
});

test('kết quả hòa khi bằng điểm', () => {
  const p = pos(new Array(12).fill(0), { quanCells: [], storeDan: [20, 20], storeQuan: [1, 1] });
  p.over = true;
  assert.deepEqual(resultOf(p), { kind: 'draw', reason: 'equal', scores: [30, 30] });
});

test('nước không hợp lệ: ô của đối phương, ô trống, ô quan', () => {
  const p = initialPos();
  assert.equal(isLegal(p, { cell: 7, dir: 1 }), false);
  assert.equal(isLegal(p, { cell: 0, dir: 1 }), false);
  assert.equal(isLegal(p, { cell: 3, dir: 1 }), true);
  const empty = pos([0, 0, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5]);
  assert.equal(isLegal(empty, { cell: 1, dir: 1 }), false);
});

test('bảo toàn quân và giới hạn 100 lần bốc sau mọi nước trong 1 000 ván ngẫu nhiên', () => {
  let seed = 12345;
  const rng = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let g = 0; g < 1000; g++) {
    let p = initialPos();
    for (let ply = 0; ply <= MAX_PLIES && !p.over; ply++) {
      const moves = legalMoves(p);
      assert.ok(moves.length > 0, 'ván chưa xong thì bên tới lượt phải có nước');
      const frames: Frame[] = [];
      p = play(p, moves[Math.floor(rng() * moves.length)], frames);
      assert.ok(frames.filter((f) => f.kind === 'pick').length <= MAX_PICKUPS);
      assert.deepEqual(total(p), { dan: 50, quan: 2 });
      assert.ok(p.dan.every((d) => d >= 0) && p.storeDan.every((d) => d >= 0));
    }
    assert.ok(p.over, 'ván nào cũng kết thúc, chậm nhất ở nước thứ 200');
    assert.ok(resultOf(p) !== null);
  }
});

test('ván dài 200 nước thì thu quân, tính điểm', () => {
  const p = pos([0, 1, 0, 0, 0, 0, 3, 0, 0, 2, 0, 0], { ply: MAX_PLIES - 1 });
  const q = play(p, { cell: 1, dir: 1 });
  assert.equal(q.over, true);
  assert.equal(q.end, 'long');
  assert.ok(resultOf(q) !== null);
});

test('AI: đi một nước là thắng thì đi nước đó (mọi mức trừ Dễ)', () => {
  // Còn quan ở ô 6 (kèm 9 dân); Đỏ ăn được quan bằng ô 3 → hết hai quan, Đỏ thắng.
  const p = pos([0, 0, 0, 1, 0, 0, 9, 0, 1, 0, 1, 0], { quanCells: [6], storeQuan: [1, 0], storeDan: [10, 20] });
  for (const d of ['medium', 'hard'] as const) {
    const m = chooseMove(p, d, () => 0.5, 200);
    assert.deepEqual(m, { cell: 3, dir: 1 }, d);
    const q = play(p, m!);
    assert.equal(resultOf(q)?.kind, 'win');
  }
});

test('AI: mức Khó thắng mức Dễ', () => {
  let seed = 7;
  const rng = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  let hardWins = 0;
  let easyWins = 0;
  for (let g = 0; g < 6; g++) {
    let p = initialPos();
    const hardSide = g % 2;
    for (let ply = 0; ply < 200 && !p.over; ply++) {
      const d = p.turn === hardSide ? 'hard' : 'easy';
      const m = chooseMove(p, d, rng, 60)!;
      p = play(p, m);
    }
    const r = resultOf(p);
    if (r?.kind === 'win') {
      if ((r.winner === 'r' ? 0 : 1) === hardSide) hardWins++;
      else easyWins++;
    }
  }
  assert.ok(hardWins > easyWins, `Khó thắng ${hardWins}, Dễ thắng ${easyWins}`);
});

test('AI: tìm sâu được nhiều nước trong thời gian ngắn', () => {
  const r = analyse(initialPos(), 300);
  assert.ok(r.depth >= 4, `độ sâu ${r.depth}`);
  assert.ok(r.move !== null);
});

test('khung hoạt ảnh ghi số nợ đúng lúc: trước khi vay chưa nợ, sau khi vay mới nợ', () => {
  let seed = 5;
  const r = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
  let borrows = 0;
  for (let g = 0; g < 2000 && borrows < 20; g++) {
    let p = initialPos();
    while (!p.over) {
      const l = legalMoves(p);
      const frames: Frame[] = [];
      const before = p.debt.slice();
      const next = play(p, l[Math.floor(r() * l.length)], frames);
      const scatter = frames.findIndex((f) => f.kind === 'scatter' && f.amount > 0);
      for (let i = 0; i < frames.length; i++) {
        assert.deepEqual(frames[i].debt, scatter >= 0 && i >= scatter ? next.debt : before);
      }
      assert.deepEqual(frames[frames.length - 1].debt, next.debt);
      if (scatter >= 0) borrows++;
      p = next;
    }
  }
  assert.ok(borrows >= 5, `số lần vay ${borrows}`);
});

test('ván đã xong: phân tích và đánh giá không lỗi, máy không chọn nước', () => {
  let seed = 11;
  const r = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
  let p = initialPos();
  while (!p.over) {
    const l = legalMoves(p);
    p = play(p, l[Math.floor(r() * l.length)]);
  }
  assert.equal(chooseMove(p, 'hard'), null);
  assert.doesNotThrow(() => analyse(p, 50));
  assert.equal(evaluateForSideToMove(p), 0);
});
