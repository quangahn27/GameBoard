// Test tạo đề, suy luận, gợi ý và thao tác của Sudoku (docs/luat-sudoku.md mục 8).
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  type State,
  canUndo,
  conflictsOf,
  erase,
  explain,
  findHint,
  isClean,
  isFresh,
  isWon,
  missingOf,
  newGame,
  parseState,
  pressDigit,
  progressOf,
  showsError,
  revealWrong,
  undo,
  wrongCells,
} from '../libs/engines/sudoku/game.ts';
import { CLUES, type Difficulty, type Puzzle, generate } from '../libs/engines/sudoku/generate.ts';
import { PEERS, type Step, UNITS, candidatesOf, countSolutions, gradeOf, nextStep, search } from '../libs/engines/sudoku/logic.ts';
import { nextRng, rngValue } from '../libs/rng.ts';

const LEVELS: Difficulty[] = ['easy', 'medium', 'hard'];
const PUZZLES = Object.fromEntries(
  LEVELS.map((d) => [d, Array.from({ length: 200 }, (_, k) => generate(d, k * 7919 + d.length))]),
) as Record<Difficulty, Puzzle[]>;
function random(seed: number) {
  let s = seed | 0;
  return (n: number) => Math.floor(rngValue((s = nextRng(s))) * n);
}
const clues = (p: Puzzle) => p.given.filter((v) => v).length;
const parse = (s: string) => [...s.replace(/\s/g, '')].map((c) => (c === '.' ? 0 : Number(c)));

test('27 đơn vị, mỗi ô thuộc đúng 3 đơn vị và có 20 ô cùng nhóm', () => {
  assert.equal(UNITS.length, 27);
  assert.ok(UNITS.every((u) => u.length === 9));
  for (let i = 0; i < 81; i++) {
    assert.equal(UNITS.filter((u) => u.includes(i)).length, 3);
    assert.equal(PEERS[i].length, 20);
  }
  assert.deepEqual(UNITS[18], [0, 1, 2, 9, 10, 11, 18, 19, 20]);
});

for (const d of LEVELS) {
  test(`tạo đề (${d}): 200 đề đúng một lời giải, đúng bậc, đối xứng, số ô cho sẵn trong khoảng`, () => {
    const seen = new Set<number>();
    for (const p of PUZZLES[d]) {
      const r = search(p.given, 2);
      assert.equal(r.count, 1);
      assert.deepEqual(r.solution, p.solution);
      assert.equal(gradeOf(p.given), d === 'hard' ? 2 : 1);
      assert.ok(clues(p) >= CLUES[d][0] && clues(p) <= CLUES[d][1], `${clues(p)} ô`);
      p.given.forEach((v, i) => assert.equal(v > 0, p.given[80 - i] > 0));
      seen.add(clues(p));
    }
    if (d !== 'hard') for (let n = CLUES[d][0]; n <= CLUES[d][1]; n++) assert.ok(seen.has(n), `không có đề ${n} ô`);
    assert.equal(new Set(PUZZLES[d].map((p) => p.given.join(''))).size, 200);
  });
}

test('cùng hạt ra cùng đề, khác hạt ra đề khác', () => {
  for (const d of LEVELS) {
    assert.deepEqual(generate(d, 12345), generate(d, 12345));
    assert.notDeepEqual(generate(d, 12345), generate(d, 12346));
  }
});

test('hết số lần thử: vẫn trả về đề có đúng một lời giải', () => {
  for (let k = 0; k < 60; k++) {
    const p = generate('hard', k, 1);
    const r = search(p.given, 2);
    assert.equal(r.count, 1);
    assert.deepEqual(r.solution, p.solution);
  }
});

test('đếm lời giải: 0 khi có số trùng, 2 khi có nhiều lời giải', () => {
  const none = new Array<number>(81).fill(0);
  assert.equal(countSolutions(none), 2);
  const dup = none.slice();
  dup[0] = 5;
  dup[8] = 5;
  assert.equal(countSolutions(dup), 0);
  assert.equal(countSolutions(PUZZLES.easy[0].solution), 1);
});

test('suy luận không bao giờ loại nhầm số của lời giải, và mỗi bước đều đúng với mô tả của nó (200 đề Khó)', () => {
  const used = new Map<string, number>();
  let multi = 0;
  for (const p of PUZZLES.hard) {
    const a = p.given.slice();
    while (a.includes(0)) {
      const steps = nextStep(a);
      assert.ok(steps, 'bị kẹt');
      const cand = candidatesOf(a);
      steps.forEach((s, k) => {
        used.set(s.technique, (used.get(s.technique) ?? 0) + 1);
        assert.equal('digit' in s, k === steps.length - 1);
        const has = (i: number, d: number) => (cand[i] & (1 << (d - 1))) !== 0;
        if ('digit' in s) {
          assert.equal(s.digit, p.solution[s.cell]);
          if (s.technique === 'hidden') assert.deepEqual(UNITS[s.unit!].filter((i) => has(i, s.digit)), [s.cell]);
          else assert.equal(cand[s.cell], 1 << (s.digit - 1));
          assert.ok(s.because.every((i) => a[i] === s.digit));
          // Không có bước loại trừ thì các ô được khoanh phải chặn hết những ô trống khác.
          if (s.technique === 'hidden' && steps.length === 1) {
            for (const i of UNITS[s.unit!]) if (i !== s.cell && !a[i]) assert.ok(s.because.some((b) => PEERS[b].includes(i)));
          }
          return;
        }
        assert.ok(s.removed.length > 0);
        assert.ok(s.cells.every((i) => UNITS[s.unit].includes(i)));
        for (const r of s.removed)
          for (const d of r.digits) {
            assert.ok(has(r.cell, d), 'loại số không phải ứng viên');
            assert.notEqual(p.solution[r.cell], d, 'loại nhầm số của lời giải');
          }
        if (s.technique === 'lockedBox' || s.technique === 'lockedLine') {
          assert.deepEqual(UNITS[s.unit].filter((i) => has(i, s.digits[0])), s.cells);
          assert.ok(s.cells.every((i) => UNITS[s.other!].includes(i)));
        } else if (s.technique === 'nakedPair') {
          for (const i of s.cells) assert.equal(cand[i], s.digits.reduce((m, d) => m | (1 << (d - 1)), 0));
        } else {
          for (const d of s.digits) assert.deepEqual(UNITS[s.unit].filter((i) => has(i, d)), s.cells);
        }
        for (const r of s.removed) for (const d of r.digits) cand[r.cell] &= ~(1 << (d - 1));
      });
      if (steps.length > 1) multi++;
      const last = steps[steps.length - 1] as { cell: number; digit: number };
      a[last.cell] = last.digit;
    }
    assert.deepEqual(a, p.solution);
  }
  for (const t of ['hidden', 'naked', 'lockedBox', 'lockedLine', 'nakedPair', 'hiddenPair']) assert.ok(used.get(t), `chưa gặp kỹ thuật ${t}`);
  assert.ok(multi >= 200, `số lần phải loại trừ trước: ${multi}`);
});

test('chuỗi loại trừ không còn bước thừa: bỏ bước nào cũng không điền được ô cuối', () => {
  const drop = (a: number[], steps: Step[], skip: number) => {
    // Áp dụng lại đúng những gì từng bước đã loại, trừ bước bị bỏ và các bước không còn căn cứ vì thiếu nó.
    const cand = candidatesOf(a);
    steps.forEach((s, k) => {
      if (k === skip || !('removed' in s)) return;
      const has = (i: number, d: number) => (cand[i] & (1 << (d - 1))) !== 0;
      const ok =
        s.technique === 'nakedPair'
          ? s.cells.every((i) => cand[i] === s.digits.reduce((m, d) => m | (1 << (d - 1)), 0))
          : s.digits.every((d) => UNITS[s.unit].filter((i) => has(i, d)).length === s.cells.length);
      if (ok) for (const r of s.removed) for (const d of r.digits) cand[r.cell] &= ~(1 << (d - 1));
    });
    return cand;
  };
  let checked = 0;
  for (const p of PUZZLES.hard) {
    const a = p.given.slice();
    while (a.includes(0)) {
      const steps = nextStep(a)!;
      const { cell, digit } = steps[steps.length - 1] as { cell: number; digit: number };
      const bit = 1 << (digit - 1);
      for (let k = 0; k < steps.length - 1; k++) {
        const cand = drop(a, steps, k);
        const open = cand[cell] === bit || UNITS.some((u) => u.includes(cell) && u.every((i) => i === cell || !(cand[i] & bit)));
        assert.ok(!open, `bước ${k + 1}/${steps.length} thừa`);
        checked++;
      }
      a[cell] = digit;
    }
  }
  assert.ok(checked > 200);
});

for (const d of LEVELS) {
  test(`gợi ý (${d}): bấm liên tục từ đầu và làm theo thì luôn giải xong; ghi chú và ô sai không làm gợi ý sai`, () => {
    const rnd = random(d.length * 31);
    for (const p of PUZZLES[d].slice(0, 60)) {
      let s = newGame(d, false, p);
      while (!isWon(s)) {
        // Thỉnh thoảng ghi chú bừa hoặc điền sai.
        const cell = rnd(81);
        if (rnd(6) === 0) s = pressDigit(s, cell, 1 + rnd(9), true);
        if (rnd(12) === 0) s = pressDigit(s, cell, 1 + rnd(9), false);
        if (isWon(s)) break;
        const before = JSON.stringify(s);
        const h = findHint(s, null)!;
        assert.deepEqual(findHint(s, null), h, 'bấm lại phải ra đúng gợi ý cũ');
        assert.equal(JSON.stringify(s), before);
        if (h.kind === 'wrong') {
          assert.notEqual(s.cells[h.cell], s.solution[h.cell]);
          s = erase(s, h.cell);
          continue;
        }
        assert.equal(wrongCells(s).length, 0);
        assert.ok(h.steps.every((x) => explain(x).length > 10 && !/undefined|NaN/.test(explain(x))));
        if (d !== 'hard') assert.equal(h.steps.length, 1);
        const last = h.steps[h.steps.length - 1] as { cell: number; digit: number };
        s = pressDigit(s, last.cell, last.digit, false);
        assert.equal(s.cells[last.cell], s.solution[last.cell]);
      }
    }
  });
}

test('gợi ý: có nhiều ô sai thì ưu tiên ô đang chọn; đã thắng thì không có gợi ý', () => {
  let s = newGame('easy', false, PUZZLES.easy[0]);
  const blank = s.given.flatMap((v, i) => (v ? [] : [i]));
  const wrong = (i: number) => (s.solution[i] % 9) + 1;
  s = pressDigit(s, blank[0], wrong(blank[0]), false);
  s = pressDigit(s, blank[5], wrong(blank[5]), false);
  assert.deepEqual(findHint(s, blank[5]), { kind: 'wrong', cell: blank[5] });
  assert.deepEqual(findHint(s, blank[8]), { kind: 'wrong', cell: blank[0] });
  assert.equal(findHint({ ...s, cells: s.solution }, null), null);
});

test('lời giải thích từng kỹ thuật', () => {
  const base = { unit: 21, other: 3, digits: [5], cells: [], removed: [] };
  assert.equal(explain({ technique: 'hidden', unit: 21, cell: 0, digit: 5, because: [] }), 'Trong khối này, số 5 chỉ còn một chỗ');
  assert.equal(explain({ technique: 'naked', unit: null, cell: 0, digit: 7, because: [] }), 'Ô này chỉ còn điền được số 7');
  assert.equal(
    explain({ ...base, technique: 'lockedBox' }),
    'Trong khối này, số 5 chỉ nằm ở hàng 4, nên các ô khác của hàng 4 không thể là 5',
  );
  assert.equal(
    explain({ ...base, technique: 'lockedLine', unit: 11, other: 18 }),
    'Ở cột 3, số 5 chỉ nằm trong một khối, nên các ô khác của khối đó không thể là 5',
  );
  assert.equal(
    explain({ ...base, technique: 'nakedPair', unit: 2, other: null, digits: [2, 7] }),
    'Hai ô khoanh chỉ có thể là 2 và 7, nên các ô khác của hàng không thể là 2 hoặc 7',
  );
  assert.equal(
    explain({ ...base, technique: 'hiddenPair', unit: 20, other: null, digits: [2, 7] }),
    'Trong khối này, 2 và 7 chỉ nằm ở hai ô khoanh, nên hai ô đó không thể là số khác',
  );
});

// ── Thao tác (mục 5) ──

// Đề nhỏ dễ theo dõi: lời giải mẫu, để trống hàng đầu và ô 40.
const SOLUTION = parse(`
  123456789 456789123 789123456
  214365897 365897214 897214365
  531642978 642978531 978531642`);
const GIVEN = SOLUTION.map((v, i) => (i < 9 || i === 40 ? 0 : v));
const fresh = (instant = false) => newGame('easy', instant, { given: GIVEN, solution: SOLUTION });
const bits = (...ds: number[]) => ds.reduce((m, d) => m | (1 << (d - 1)), 0);
/** Ván với bàn trống hẳn, để thử ghi chú ở nhiều ô. */
const open = (): State => {
  const given = SOLUTION.map((v, i) => (i === 80 ? v : 0));
  return newGame('easy', false, { given, solution: SOLUTION });
};

test('đề mẫu hợp lệ', () => assert.ok(UNITS.every((u) => new Set(u.map((i) => SOLUTION[i])).size === 9)));

test('bấm số: chưa chọn ô hoặc ô cho sẵn thì không làm gì; điền, thay, bấm lại để xóa', () => {
  const s = fresh();
  assert.equal(pressDigit(s, null, 5, false), s);
  assert.equal(pressDigit(s, 20, 5, false), s);
  assert.equal(pressDigit(s, 20, 5, true), s);
  const a = pressDigit(s, 0, 5, false);
  assert.equal(a.cells[0], 5);
  const b = pressDigit(a, 0, 6, false);
  assert.equal(b.cells[0], 6);
  assert.equal(pressDigit(b, 0, 6, false).cells[0], 0);
  assert.deepEqual(s, fresh(), 'không sửa trạng thái cũ');
});

test('ghi chú: thêm, bỏ; ô đã điền thì không làm gì; điền số thì xóa ghi chú của ô và của ô cùng nhóm', () => {
  let s = open();
  s = pressDigit(s, 0, 5, true);
  s = pressDigit(s, 0, 7, true);
  assert.equal(s.notes[0], bits(5, 7));
  s = pressDigit(s, 0, 7, true);
  assert.equal(s.notes[0], bits(5));
  // Ghi chú 5 và 6 ở ô 1 (cùng khối), 72 (cùng cột), 8 (cùng hàng), 40 (không cùng nhóm).
  for (const i of [1, 72, 8, 40]) s = pressDigit(pressDigit(s, i, 5, true), i, 6, true);
  // Số 5 ở ô 0 là sai (lời giải là 1): ghi chú vẫn bị xóa như điền đúng.
  const filled = pressDigit(s, 0, 5, false);
  assert.equal(filled.notes[0], 0);
  for (const i of [1, 72, 8]) assert.equal(filled.notes[i], bits(6));
  assert.equal(filled.notes[40], bits(5, 6));
  assert.equal(pressDigit(filled, 0, 3, true), filled);
  // Xóa số không khôi phục ghi chú; Đi lại thì có, và chỉ mất một bước.
  assert.equal(erase(filled, 0).notes[1], bits(6));
  assert.deepEqual(undo(filled), s);
});

test('nút Xóa: xóa số hoặc ghi chú; ô trống, ô cho sẵn, chưa chọn ô thì không làm gì', () => {
  const s = open();
  assert.equal(erase(s, null), s);
  assert.equal(erase(s, 0), s);
  assert.equal(erase(s, 80), s);
  assert.equal(erase(pressDigit(s, 0, 4, false), 0).cells[0], 0);
  assert.equal(erase(pressDigit(pressDigit(s, 0, 4, true), 0, 2, true), 0).notes[0], 0);
});

test('Đi lại: mỗi lần trọn một thao tác, đi hết thì về đúng đề ban đầu; thao tác vô hiệu không thành bước', () => {
  const rnd = random(4);
  for (let k = 0; k < 30; k++) {
    const p = PUZZLES.medium[k];
    const first = newGame('medium', false, p);
    const trail = [first];
    for (let n = 0; n < 150; n++) {
      const s = trail[trail.length - 1];
      const cell = rnd(20) === 0 ? null : rnd(81);
      const next = rnd(6) === 0 ? erase(s, cell) : pressDigit(s, cell, 1 + rnd(9), rnd(2) === 0);
      if (next === s) continue;
      assert.equal(next.history.length, s.history.length + 1);
      assert.ok(JSON.stringify([next.cells, next.notes]) !== JSON.stringify([s.cells, s.notes]));
      trail.push(next);
    }
    assert.ok(trail.length > 40);
    let s = trail[trail.length - 1];
    for (let n = trail.length - 2; n >= 0; n--) {
      s = undo(s);
      assert.deepEqual(s, trail[n]);
    }
    assert.ok(!canUndo(s) && isFresh(s));
    assert.equal(undo(s), s);
  }
});

test('số trùng: tô mọi ô đang trùng, kể cả ô cho sẵn', () => {
  // Ô 1 điền 1: trùng với ô 1 của cột (ô cho sẵn), không trùng với ô khác.
  const s = pressDigit(fresh(), 1, 1, false);
  const dup = conflictsOf(s.cells);
  assert.ok(dup.has(1));
  const others = PEERS[1].filter((i) => s.cells[i] === 1);
  assert.ok(others.length > 0 && others.every((i) => dup.has(i) && GIVEN[i] === 1));
  assert.equal(dup.size, others.length + 1);
  assert.equal(conflictsOf(SOLUTION).size, 0);
});

test('phím số: còn thiếu bao nhiêu, xuất hiện hơn 9 lần thì là 0', () => {
  assert.deepEqual(missingOf(SOLUTION), new Array(9).fill(0));
  assert.deepEqual(missingOf(new Array(81).fill(0)), new Array(9).fill(9));
  let s = fresh();
  for (const i of [0, 1, 2]) s = pressDigit(s, i, 9, false);
  assert.equal(missingOf(s.cells)[8], 0);
});

test('thắng khi cả 81 ô đúng, rồi khóa bàn: không sửa, không Đi lại, không gợi ý', () => {
  let s = fresh();
  for (let i = 0; i < 81; i++) if (!s.given[i]) s = pressDigit(s, i, s.solution[i], false);
  assert.ok(isWon(s) && isClean(s));
  assert.equal(progressOf(s), 100);
  assert.equal(pressDigit(s, 0, 5, false), s);
  assert.equal(erase(s, 0), s);
  assert.equal(undo(s), s);
  assert.ok(!canUndo(s));
  assert.equal(revealWrong(s), s);
});

test('kín bàn mà còn sai: luôn có số trùng; Xem ô sai đánh dấu đúng ô, sửa ô nào hết ô đó', () => {
  let s = fresh();
  for (let i = 0; i < 81; i++) if (!s.given[i]) s = pressDigit(s, i, s.solution[i === 0 ? 1 : i === 1 ? 0 : i], false);
  assert.ok(!isWon(s));
  assert.ok(conflictsOf(s.cells).size > 0);
  assert.deepEqual(wrongCells(s), [0, 1]);
  const r = revealWrong(s);
  assert.deepEqual(r.marked, [0, 1]);
  assert.ok(r.helped && !isClean(r));
  assert.deepEqual(erase(r, 0).marked, [1]);
  // Chưa kín bàn thì không xem được.
  const notFull = erase(s, 0);
  assert.equal(revealWrong(notFull), notFull);
});

test('mất quyền tính kỷ lục: vẫn mất sau khi Đi lại hết, và sau khi lưu rồi mở lại', () => {
  let s = pressDigit(fresh(), 0, 5, false);
  s = { ...s, helped: true };
  s = undo(s);
  assert.ok(s.helped && !isClean(s) && !isFresh(s));
  assert.ok(!isClean(parseState(JSON.parse(JSON.stringify(s)))!));
  assert.ok(!isClean(fresh(true)));
  assert.ok(isClean(undo(pressDigit(fresh(), 0, 5, false))));
});

test('lưu rồi mở lại giống hệt, Đi lại tiếp được; dữ liệu sai dạng thì bỏ', () => {
  let s = newGame('hard', false, PUZZLES.hard[0]);
  const blank = s.given.flatMap((v, i) => (v ? [] : [i]));
  s = pressDigit(pressDigit(pressDigit(s, blank[0], 3, true), blank[1], 4, true), blank[2], 4, false);
  const ok = JSON.parse(JSON.stringify(s));
  assert.deepEqual(parseState(ok), s);
  assert.deepEqual(undo(parseState(ok)!), undo(s));
  const g = s.given.findIndex((v) => v);
  const bad: unknown[] = [
    null,
    {},
    { ...ok, difficulty: 'x' },
    { ...ok, instant: 1 },
    { ...ok, helped: undefined },
    { ...ok, cells: ok.cells.slice(1) },
    { ...ok, cells: ok.cells.map((v: number, i: number) => (i === g ? 0 : v)) },
    { ...ok, solution: ok.solution.map(() => 5) },
    { ...ok, notes: ok.notes.map(() => 512) },
    { ...ok, given: ok.solution, cells: ok.solution },
    { ...ok, marked: [81] },
    { ...ok, history: [{ cell: 1 }] },
    { ...ok, history: [{ cell: 1, value: 0, notes: [[1]] }] },
  ];
  for (const b of bad) assert.equal(parseState(b), null, JSON.stringify(b)?.slice(0, 60));
});

test('số bị tô đỏ (để rung): kiểu Chỉ báo số trùng không để lộ số khác lời giải', () => {
  const { given, solution } = PUZZLES.easy[0];
  let quiet = 0;
  for (let i = 0; i < 81; i++) {
    if (given[i]) continue;
    for (let d = 1; d <= 9; d++) {
      const conflict = pressDigit(newGame('easy', false, { given, solution }), i, d, false);
      const instant = pressDigit(newGame('easy', true, { given, solution }), i, d, false);
      assert.equal(showsError(conflict, i), conflictsOf(conflict.cells).has(i));
      assert.equal(showsError(instant, i), d !== solution[i]);
      if (d !== solution[i] && !showsError(conflict, i)) quiet++;
    }
    assert.equal(showsError(newGame('easy', true, { given, solution }), i), false);
  }
  assert.ok(quiet > 0);
});
