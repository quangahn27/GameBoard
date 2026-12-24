// Test logic chung của phiên chơi (src/games/shared/session.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { EMPTY_SCORE, addResult, canHintFor, undoCountFor, winnerOf } from '../src/games/shared/session.ts';

const parity = (i: number) => (i % 2 === 0 ? 'X' : 'O');

test('winnerOf: có winner thì trả về, hòa thì null', () => {
  assert.equal(winnerOf({ kind: 'checkmate', winner: 'w' }), 'w');
  assert.equal(winnerOf({ kind: 'resign', winner: 'b' }), 'b');
  assert.equal(winnerOf({ kind: 'draw', reason: 'agreed' }), null);
});

test('addResult: cộng đúng bên thắng theo quân bên A cầm ở ván đó', () => {
  assert.deepEqual(addResult(EMPTY_SCORE, null, 'X'), EMPTY_SCORE);
  assert.deepEqual(addResult(EMPTY_SCORE, { kind: 'win', winner: 'X' }, 'X'), { a: 1, b: 0, draws: 0 });
  assert.deepEqual(addResult(EMPTY_SCORE, { kind: 'win', winner: 'X' }, 'O'), { a: 0, b: 1, draws: 0 });
  assert.deepEqual(addResult({ a: 2, b: 1, draws: 0 }, { kind: 'draw', reason: 'full' }, 'X'), { a: 2, b: 1, draws: 1 });
});

test('addResult: không làm thay đổi điểm cũ', () => {
  const s = { a: 1, b: 1, draws: 1 };
  addResult(s, { kind: 'win', winner: 'X' }, 'X');
  assert.deepEqual(s, { a: 1, b: 1, draws: 1 });
});

const base = { moverOf: parity, vsAI: true, humanSide: 'X', thinking: false, manualResult: false };

test('undoCountFor: chơi với máy lùi về lượt của người', () => {
  // X (người) đi, O (máy) đáp: lùi 2 nước.
  assert.equal(undoCountFor({ ...base, moveCount: 2 }), 2);
  // Người vừa thắng bằng nước của mình (máy chưa đáp): lùi 1 nước.
  assert.equal(undoCountFor({ ...base, moveCount: 3 }), 1);
  // Người cầm O, máy (X) mới đi 1 nước: chưa có nước nào của người để lùi.
  assert.equal(undoCountFor({ ...base, humanSide: 'O', moveCount: 1 }), 0);
  assert.equal(undoCountFor({ ...base, humanSide: 'O', moveCount: 3 }), 2);
  assert.equal(undoCountFor({ ...base, moveCount: 0 }), 0);
});

test('undoCountFor: 2 người lùi 1 nước', () => {
  const h = { ...base, vsAI: false };
  assert.equal(undoCountFor({ ...h, moveCount: 0 }), 0);
  assert.equal(undoCountFor({ ...h, moveCount: 1 }), 1);
  assert.equal(undoCountFor({ ...h, moveCount: 6 }), 1);
});

test('undoCountFor: không lùi khi máy đang nghĩ hoặc ván kết thúc vì xin thua / thỏa thuận hòa', () => {
  assert.equal(undoCountFor({ ...base, moveCount: 4, thinking: true }), 0);
  assert.equal(undoCountFor({ ...base, moveCount: 4, manualResult: true }), 0);
  assert.equal(undoCountFor({ ...base, vsAI: false, moveCount: 4, manualResult: true }), 0);
});

test('canHintFor: chỉ bấm gợi ý khi ván đang diễn ra và tới lượt người', () => {
  const ok = { available: true, hasResult: false, paused: false, thinking: false, hinting: false };
  assert.equal(canHintFor(ok), true);
  assert.equal(canHintFor({ ...ok, available: false }), false, 'game không có gợi ý');
  assert.equal(canHintFor({ ...ok, hasResult: true }), false, 'ván đã kết thúc');
  assert.equal(canHintFor({ ...ok, paused: true }), false, 'đang tạm dừng');
  assert.equal(canHintFor({ ...ok, thinking: true }), false, 'máy đang nghĩ');
  assert.equal(canHintFor({ ...ok, hinting: true }), false, 'đang tính gợi ý');
});
