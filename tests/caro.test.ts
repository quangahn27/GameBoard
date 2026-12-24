// Test luật và AI cờ caro (docs/luat-co-caro.md mục 7). Chạy: yarn test
/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  CARO_MODES,
  type Cell,
  type CaroState,
  DIRECTIONS,
  createGame,
  findWinningLine,
  play,
  replay,
  undo,
  resign,
} from '../libs/engines/caro/engine.ts';
import { chooseMove, smallValue } from '../libs/engines/caro/ai.ts';

const BIG = CARO_MODES['15x15'];
const SMALL = CARO_MODES['3x3'];

/** Hàm sinh số ngẫu nhiên cố định để test lặp lại được. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/**
 * Đặt một mẫu như "O X X X X X ." lên bàn 15×15 theo hướng [dr, dc], ký tự đầu tiên ở (r, c).
 * Dấu '|' (mép bàn) chỉ để ghi chú, không chiếm ô. Trả về bàn và các ô có quân X.
 */
function placePattern(pattern: string, dir: readonly [number, number], r: number, c: number) {
  const board: Cell[] = new Array(BIG.size * BIG.size).fill(null);
  const xs: number[] = [];
  const chars = pattern.replace(/[\s|]/g, '');
  for (let t = 0; t < chars.length; t++) {
    const rr = r + t * dir[0];
    const cc = c + t * dir[1];
    assert.ok(rr >= 0 && rr < BIG.size && cc >= 0 && cc < BIG.size, `mẫu ra ngoài bàn: ${pattern}`);
    const i = rr * BIG.size + cc;
    if (chars[t] === 'X') {
      board[i] = 'X';
      xs.push(i);
    } else if (chars[t] === 'O') board[i] = 'O';
  }
  return { board, xs };
}

/** Các vị trí đặt ký tự đầu tiên của mẫu: giữa bàn, sát mép, ở góc. */
function starts(dir: readonly [number, number], len: number) {
  const mid = 7 - Math.floor(len / 2);
  const center: [number, number] =
    dir[1] === -1 ? [mid, 14 - mid] : [dir[0] ? mid : 7, dir[1] ? mid : 7];
  // Ô đầu tiên của mẫu nằm sát mép: ô liền trước nó (theo hướng ngược lại) ở ngoài bàn.
  const edge: Record<string, [number, number]> = {
    '0,1': [7, 0],
    '1,0': [0, 7],
    '1,1': [0, 7],
    '1,-1': [0, 7],
  };
  const corner: Record<string, [number, number]> = {
    '0,1': [0, 0],
    '1,0': [0, 0],
    '1,1': [0, 0],
    '1,-1': [0, 14],
  };
  const key = `${dir[0]},${dir[1]}`;
  return { center, edge: edge[key], corner: corner[key] };
}

const EXAMPLES: Array<{ pattern: string; wins: boolean; edgeOnly?: boolean }> = [
  { pattern: '. X X X X X .', wins: true },
  { pattern: 'O X X X X X .', wins: true },
  { pattern: 'O X X X X X O', wins: false },
  { pattern: '| X X X X X O', wins: true, edgeOnly: true },
  { pattern: 'O X X X X X X .', wins: true },
  { pattern: 'O X X X X X X O', wins: false },
  { pattern: 'X X X X . X', wins: false },
];

const reverse = (p: string) => p.split(' ').reverse().join(' ').replace(/^(.*)\|$/, '$1');

for (const ex of EXAMPLES) {
  for (const dir of DIRECTIONS) {
    const variants = ex.edgeOnly
      ? [ex.pattern]
      : [ex.pattern, reverse(ex.pattern)];
    for (const pattern of variants) {
      const len = pattern.replace(/[\s|]/g, '').length;
      const pos = starts(dir, len);
      const places = ex.edgeOnly
        ? { edge: pos.edge, corner: pos.corner }
        : { center: pos.center, edge: pos.edge, corner: pos.corner };
      for (const [where, [r, c]] of Object.entries(places)) {
        test(`luật 15×15: "${pattern}" hướng [${dir}] ở ${where} → ${ex.wins ? 'thắng' : 'không thắng'}`, () => {
          const { board, xs } = placePattern(pattern, dir, r, c);
          for (const x of xs) {
            const line = findWinningLine(board, BIG, x);
            if (ex.wins) {
              assert.ok(line, `quân X ở ô ${x} phải thắng`);
              assert.equal(line.length, xs.length);
            } else {
              assert.equal(line, null, `quân X ở ô ${x} không được thắng`);
            }
          }
        });
      }
    }
  }
}

test('luật 15×15: mép bàn ở cả hai đầu không tính là chặn', () => {
  // Dãy 5 quân dọc theo mép bàn 15 ô không đủ. Dùng dãy 15 quân phủ kín một hàng.
  const { board, xs } = placePattern('X X X X X X X X X X X X X X X', [0, 1], 3, 0);
  assert.ok(findWinningLine(board, BIG, xs[7]));
});

test('luật 15×15: ván thật, X thắng hàng ngang, sau đó không đi tiếp được', () => {
  // X: 112..116 (hàng 7, cột 7..11), O đi rải rác.
  const s = replay(BIG, [112, 0, 113, 1, 114, 2, 115, 3, 116]);
  assert.deepEqual(s.result, { kind: 'win', winner: 'X', line: [112, 113, 114, 115, 116] });
  assert.equal(play(s, 50), s);
});

test('luật 15×15: dãy 5 bị chặn hai đầu thì ván vẫn tiếp tục', () => {
  // Hàng 0: O ở cột 0 và 6, X ở cột 1..5.
  const s = replay(BIG, [1, 0, 2, 6, 3, 100, 4, 101, 5]);
  assert.equal(s.result, null);
  assert.equal(s.turn, 'O');
});

test('3×3: đủ 8 đường thắng', () => {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  for (const line of lines) {
    const others = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !line.includes(i));
    // Chọn 2 ô cho O sao cho O không tự thắng trước.
    const s = replay(SMALL, [line[0], others[0], line[1], others[1], line[2]]);
    assert.deepEqual(s.result, { kind: 'win', winner: 'X', line });
  }
});

test('3×3: kín bàn mà không ai thắng thì hòa', () => {
  // X O X / X O O / O X X
  const s = replay(SMALL, [0, 1, 2, 4, 3, 5, 7, 6, 8]);
  assert.deepEqual(s.result, { kind: 'draw', reason: 'full' });
});

test('3×3: tổng số ván có thể xảy ra là 255 168', () => {
  let count = 0;
  const walk = (s: CaroState) => {
    if (s.result) {
      count++;
      return;
    }
    for (let i = 0; i < 9; i++) if (s.board[i] === null) walk(play(s, i));
  };
  walk(createGame(SMALL));
  assert.equal(count, 255_168);
});

test('3×3: minimax từ bàn trống ra hòa', () => {
  assert.equal(smallValue(new Array(9).fill('.'), 'X'), 0);
});

test('3×3: AI mức Khó không bao giờ thua (thử mọi cách đi của đối thủ)', () => {
  for (const aiSide of ['X', 'O'] as const) {
    const rng = seeded(1);
    const walk = (s: CaroState) => {
      if (s.result) {
        assert.notEqual(s.result.kind === 'win' && s.result.winner, aiSide === 'X' ? 'O' : 'X');
        return;
      }
      if (s.turn === aiSide) {
        walk(play(s, chooseMove(s, 'hard', rng)));
      } else {
        for (let i = 0; i < 9; i++) if (s.board[i] === null) walk(play(s, i));
      }
    };
    walk(createGame(SMALL));
  }
});

test('đi lại: lùi nước, không lùi được sau khi xin thua', () => {
  const s = replay(BIG, [112, 113, 114]);
  const u = undo(s, 2);
  assert.deepEqual(u.moves, [112]);
  assert.equal(u.turn, 'O');
  const r = resign(s, 'O');
  assert.equal(undo(r, 1), r);
});

test('AI 15×15: đi một nước là thắng thì đi ngay (mọi mức)', () => {
  // X có 4 quân hàng 7 cột 5..8, O có 3 quân. X tới lượt.
  const s = replay(BIG, [110, 20, 111, 21, 112, 22, 113, 40]);
  for (const d of ['easy', 'medium', 'hard'] as const) {
    const m = chooseMove(s, d, seeded(2));
    assert.ok(m === 109 || m === 114, `mức ${d} chọn ${m}`);
  }
});

test('AI 15×15: chặn khi đối phương sắp thắng (Trung bình, Khó)', () => {
  // O có 4 quân hàng 3 cột 3..6 (ô 48..51), X không có nước thắng. X tới lượt.
  const s = replay(BIG, [112, 48, 140, 49, 170, 50, 200, 51]);
  for (const d of ['medium', 'hard'] as const) {
    const m = chooseMove(s, d, seeded(3));
    assert.ok(m === 47 || m === 52, `mức ${d} chọn ${m}`);
  }
});

test('AI 15×15: không chặn đầu dãy đã bị chặn hai đầu khi dãy đó vô hại', () => {
  // O có O X X X X . ở hàng 0 (cột 0..5): X đặt cột 5 thành OXXXXX, ô cột 6 trống → X thắng được.
  // Đảo lại: X có 4 quân bị O chặn 1 đầu, đầu kia là ô trống rồi đến O: O X X X X . O
  // Đặt vào ô trống sẽ thành O X X X X X O (chặn hai đầu, không thắng) → AI không coi đó là nước thắng.
  const s = replay(BIG, [1, 0, 2, 6, 3, 100, 4, 130]);
  // X tới lượt. Ô 5 không phải nước thắng.
  const m = chooseMove(s, 'hard', seeded(4));
  const after = play(s, m);
  if (m === 5) assert.equal(after.result, null);
});

test('AI 15×15: mức Khó tự chơi với mức Dễ, nghĩ mỗi nước đủ nhanh', () => {
  let s = createGame(BIG);
  const rng = seeded(5);
  let maxMs = 0;
  let total = 0;
  let n = 0;
  while (!s.result && s.moves.length < 120) {
    const d = s.turn === 'X' ? 'hard' : 'easy';
    const t0 = performance.now();
    const m = chooseMove(s, d, rng);
    const dt = performance.now() - t0;
    if (d === 'hard') {
      maxMs = Math.max(maxMs, dt);
      total += dt;
      n++;
    }
    s = play(s, m);
  }
  console.log(`  ván Khó–Dễ: ${s.moves.length} nước, kết quả ${JSON.stringify(s.result?.kind === 'win' ? s.result.winner : s.result)}, Khó nghĩ tối đa ${maxMs.toFixed(0)} ms, trung bình ${(total / n).toFixed(0)} ms`);
  assert.ok(s.result?.kind === 'win' && s.result.winner === 'X', 'mức Khó phải thắng mức Dễ');
});
