// Test luật và AI cờ úp (docs/luat-co-up.md mục 9). Engine chung với cờ tướng. Chạy: yarn test
/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ADVISOR,
  BLACK,
  CANNON,
  ELEPHANT,
  HIDDEN,
  KING,
  KNIGHT,
  PAWN,
  RED,
  ROOK,
  START_FEN,
  UP_START_FEN,
  Position,
  analyse,
  boardResult,
  chooseMove,
  dealFromSeed,
  fileOf,
  moveCaptureReveal,
  moveFrom,
  moveReveal,
  moveTo,
  notation,
  perft,
  positionFromFen,
  positionFromMoves,
  rankOf,
  revealMove,
  sq,
  upStartPosition,
} from '../libs/engines/xiangqi/engine.ts';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Thế cờ úp từ danh sách [ký hiệu, x, y]. Chữ hoa là quân Đỏ; U/u là quân úp. */
function position(pieces: Array<[string, number, number]>, side: 'w' | 'b' = 'w'): Position {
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
  return positionFromFen(`${rows.join('/')} ${side} - - 0 1`, true);
}

/** Các ô đích (dạng "x,y") của quân ở (x, y), theo thứ tự. */
function targets(p: Position, x: number, y: number): string[] {
  return p
    .legalMoves()
    .filter((m) => moveFrom(m) === sq(x, y))
    .map((m) => `${fileOf(moveTo(m))},${rankOf(moveTo(m))}`)
    .sort();
}

/** Nước từ (x1, y1) tới (x2, y2), đã ghi loại quân lật theo `deal`. */
function mv(p: Position, deal: ArrayLike<number>, x1: number, y1: number, x2: number, y2: number): number {
  const raw = p.legalMoves().find((m) => moveFrom(m) === sq(x1, y1) && moveTo(m) === sq(x2, y2));
  assert.ok(raw !== undefined, `không có nước ${x1},${y1} → ${x2},${y2}`);
  return revealMove(p, raw, deal);
}

/** Xáo quân giống hệt cờ tướng: quân úp lật ra đúng quân ở vị trí xuất phát. */
function standardDeal(): Int8Array {
  const std = positionFromFen(START_FEN);
  const deal = new Int8Array(90);
  for (let s = 0; s < 90; s++) if (std.b[s] && (std.b[s] & 7) !== KING) deal[s] = std.b[s] & 7;
  return deal;
}

/** Perft khi mọi nước đều lật ra đúng quân theo `deal` (như ván thật). */
function perftDeal(p: Position, depth: number, deal: ArrayLike<number>): number {
  if (depth === 0) return 1;
  const list: number[] = [];
  p.generate(list);
  let n = 0;
  for (const raw of list) {
    if (!p.make(revealMove(p, raw, deal))) continue;
    n += perftDeal(p, depth - 1, deal);
    p.unmake();
  }
  return n;
}

const countHidden = (p: Position, color: number) => {
  let n = 0;
  for (let s = 0; s < 90; s++) if (p.b[s] & HIDDEN && (p.b[s] & 8) === color) n++;
  return n;
};

test('thế ban đầu: hai Tướng ngửa, 15 quân úp mỗi bên ở vị trí xuất phát', () => {
  const p = upStartPosition();
  const std = positionFromFen(START_FEN);
  for (let s = 0; s < 90; s++) {
    if (!std.b[s]) assert.equal(p.b[s], 0);
    else if ((std.b[s] & 7) === KING) assert.equal(p.b[s], std.b[s]);
    else assert.equal(p.b[s], std.b[s] | HIDDEN, `ô ${fileOf(s)},${rankOf(s)}`);
  }
  for (const color of [RED, BLACK]) {
    assert.equal(countHidden(p, color), 15);
    assert.equal(p.poolCount[color ? 1 : 0], 15);
    assert.deepEqual(
      [ADVISOR, ELEPHANT, KNIGHT, ROOK, CANNON, PAWN].map((t) => p.pool[color | t]),
      [2, 2, 2, 2, 2, 5],
    );
  }
  assert.equal(p.side, RED);
  assert.equal(p.toFen(), UP_START_FEN);
});

test('quân úp đi theo quân ở vị trí xuất phát (6 loại vị trí, cả hai bên)', () => {
  const red = upStartPosition();
  assert.deepEqual(targets(red, 0, 0), ['0,1', '0,2'], 'Xe');
  assert.deepEqual(targets(red, 1, 0), ['0,2', '2,2'], 'Mã, cản chân ở (2,0)');
  assert.deepEqual(targets(red, 2, 0), ['0,2', '4,2'], 'Tượng');
  assert.deepEqual(targets(red, 3, 0), ['4,1'], 'Sĩ chỉ đi trong cung');
  assert.deepEqual(
    targets(red, 1, 2),
    ['0,2', '1,1', '1,3', '1,4', '1,5', '1,6', '1,9', '2,2', '3,2', '4,2', '5,2', '6,2'],
    'Pháo, ăn quân úp (1,9) qua ngòi (1,7)',
  );
  assert.deepEqual(targets(red, 0, 3), ['0,4'], 'Tốt chưa qua sông chỉ tiến');

  const black = positionFromFen(UP_START_FEN.replace(' w ', ' b '), true);
  assert.deepEqual(targets(black, 8, 9), ['8,7', '8,8']);
  assert.deepEqual(targets(black, 7, 9), ['6,7', '8,7']);
  assert.deepEqual(targets(black, 6, 9), ['4,7', '8,7']);
  assert.deepEqual(targets(black, 5, 9), ['4,8']);
  assert.deepEqual(
    targets(black, 7, 7),
    ['2,7', '3,7', '4,7', '5,7', '6,7', '7,0', '7,3', '7,4', '7,5', '7,6', '7,8', '8,7'],
  );
  assert.deepEqual(targets(black, 8, 6), ['8,5']);
});

test('lật quân theo hạt: cùng hạt cùng kết quả, đủ 15 quân mỗi bên ở đúng vị trí', () => {
  const a = dealFromSeed(12345);
  assert.deepEqual(a, dealFromSeed(12345));
  assert.notDeepEqual(a, dealFromSeed(12346));
  const start = upStartPosition();
  for (const color of [RED, BLACK]) {
    const counts = new Array(8).fill(0);
    for (let s = 0; s < 90; s++) {
      if (a[s] && ((start.b[s] & 8) === color) && start.b[s] & HIDDEN) counts[a[s]]++;
    }
    assert.deepEqual(counts, [0, 0, 2, 2, 2, 2, 2, 5]);
  }
  for (let s = 0; s < 90; s++) assert.equal(a[s] !== 0, (start.b[s] & HIDDEN) !== 0);
});

test('đi lại rồi đi lại cùng nước thì lật ra cùng quân; túi quân và khóa được khôi phục', () => {
  const deal = dealFromSeed(7);
  const p = upStartPosition();
  const before = { b: p.b.slice(), hash: p.hash, pool: p.pool.slice(), value: p.poolValue.slice() };
  const m1 = mv(p, deal, 1, 2, 1, 9); // Pháo úp ăn Mã úp
  assert.equal(moveReveal(m1), deal[sq(1, 2)]);
  assert.equal(moveCaptureReveal(m1), deal[sq(1, 9)]);
  p.make(m1);
  const after = p.b[sq(1, 9)];
  assert.equal(after, RED | deal[sq(1, 2)]);
  assert.equal(p.poolCount[0], 14);
  assert.equal(p.poolCount[1], 14);
  assert.equal(p.hash, p.computeHash());
  p.unmake();
  assert.deepEqual(p.b, before.b);
  assert.equal(p.hash, before.hash);
  assert.deepEqual(p.pool, before.pool);
  assert.deepEqual(p.poolValue, before.value);
  // Đi lại cùng nước: cùng quân lật ra.
  p.make(mv(p, deal, 1, 2, 1, 9));
  assert.equal(p.b[sq(1, 9)], after);
  assert.deepEqual(p.capturedPieces(), [BLACK | deal[sq(1, 9)]], 'khay quân bị ăn hiện quân thật');
});

test('quân đã lật đi theo luật của chính nó', () => {
  // Quân úp ở vị trí Xe lật ra Sĩ: nước sau đi chéo 1 bước.
  const deal = standardDeal();
  deal[sq(0, 0)] = ADVISOR;
  deal[sq(3, 0)] = ROOK;
  const p = upStartPosition();
  p.make(mv(p, deal, 0, 0, 0, 2));
  assert.equal(p.b[sq(0, 2)], RED | ADVISOR);
  p.make(mv(p, deal, 4, 9, 4, 8));
  assert.deepEqual(targets(p, 0, 2), ['1,1', '1,3'], 'Sĩ ngoài cung đi chéo 1 bước');
  // Quân úp ở vị trí Sĩ lật ra Xe: đi thẳng nhiều ô.
  p.make(mv(p, deal, 3, 0, 4, 1));
  p.make(mv(p, deal, 4, 8, 4, 9));
  assert.deepEqual(targets(p, 4, 1), ['0,1', '1,1', '2,1', '3,1', '4,2', '5,1', '6,1', '7,1', '8,1']);
});

test('Sĩ đã lật đi khắp bàn, Tượng đã lật qua được sông (vẫn bị cản mắt)', () => {
  const pieces: Array<[string, number, number]> = [
    ['K', 4, 0],
    ['k', 3, 9],
    ['A', 1, 6],
    ['B', 6, 4],
    ['B', 2, 4],
    ['P', 3, 5],
  ];
  const up = position(pieces);
  assert.deepEqual(targets(up, 1, 6), ['0,5', '0,7', '2,5', '2,7'], 'Sĩ ngoài cung, bên kia sông');
  assert.deepEqual(targets(up, 6, 4), ['4,2', '4,6', '8,2', '8,6'], 'Tượng qua sông');
  assert.deepEqual(targets(up, 2, 4), ['0,2', '0,6', '4,2'], 'mắt (3,5) bị cản');
  // Cờ tướng thường: cùng thế thì Tượng không qua sông.
  const fen = up.toFen();
  const xq = positionFromFen(fen);
  assert.deepEqual(targets(xq, 6, 4), ['4,2', '8,2']);
  // Sĩ, Tượng đã lật chiếu được Tướng.
  assert.equal(position([['K', 4, 0], ['k', 3, 9], ['A', 2, 8]], 'b').inCheck(), true);
  assert.equal(position([['K', 4, 0], ['k', 3, 9], ['B', 1, 7]], 'b').inCheck(), true);
  assert.equal(position([['K', 4, 0], ['k', 3, 9], ['B', 1, 7], ['a', 2, 8]], 'b').inCheck(), false, 'cản mắt');
});

test('quân úp lật ra Pháo chiếu Tướng, quân úp đối phương làm ngòi', () => {
  const deal = standardDeal();
  deal[sq(4, 3)] = CANNON;
  deal[sq(1, 2)] = PAWN;
  const p = upStartPosition();
  p.make(mv(p, deal, 4, 3, 4, 4));
  assert.equal(p.inCheck(), true, 'Pháo (4,4), ngòi là Tốt úp (4,6)');
  assert.equal(p.checks[p.checks.length - 1], true);
  // Đen chỉ còn 6 nước chặn giữa ngòi và Tướng: 2 Sĩ lên (4,8), 2 Tượng và 2 Pháo vào (4,7).
  // (Tốt úp (4,6) tiến thì vẫn là ngòi; Tướng lên (4,8) vẫn bị chiếu.)
  assert.deepEqual(
    p.legalMoves().map((m) => `${fileOf(moveFrom(m))},${rankOf(moveFrom(m))}>${fileOf(moveTo(m))},${rankOf(moveTo(m))}`).sort(),
    ['1,7>4,7', '2,9>4,7', '3,9>4,8', '5,9>4,8', '6,9>4,7', '7,7>4,7'],
  );
  // Cùng nước nhưng lật ra Tốt thì không chiếu.
  const q = upStartPosition();
  q.make(mv(q, standardDeal(), 4, 3, 4, 4));
  assert.equal(q.inCheck(), false);
});

test('quân úp cản chân Mã và chắn đường Xe như quân thường', () => {
  // Mã đen ở (2,0) chiếu Tướng (4,1) qua chân (3,0); quân úp ở (3,0) cản chân.
  const blocked = position([['K', 4, 1], ['U', 3, 0], ['n', 2, 0], ['k', 3, 9]]);
  assert.equal(blocked.inCheck(), false);
  assert.equal(position([['K', 4, 1], ['n', 2, 0], ['k', 3, 9]]).inCheck(), true);
  // Quân úp ở (3,0) che Tướng khỏi Xe (1,0): không được rời chỗ.
  const pinned = position([['K', 4, 0], ['U', 3, 0], ['r', 1, 0], ['k', 3, 9]]);
  assert.deepEqual(targets(pinned, 3, 0), []);
  assert.deepEqual(targets(position([['K', 4, 0], ['U', 3, 0], ['k', 3, 9]]), 3, 0), ['4,1']);
});

test('perft thế đầu: 44 và 1 926 khi chưa biết quân lật (tính tay), xáo như cờ tướng thì bằng cờ tướng', () => {
  const p = upStartPosition();
  assert.equal(perft(p, 1), 44);
  // 1 920 của cờ tướng, cộng 3 nước của Đen sau mỗi nước Pháo úp ăn Mã úp ((1,2)→(1,9), (7,2)→(7,9)):
  // quân lật ra chưa rõ không chiếu được, nên Tượng (2,9)/(6,9) đi 2 nước và Sĩ (3,9)/(5,9) lên (4,8)
  // không còn bị cấm như khi đó là Pháo.
  assert.equal(perft(p, 2), 1926);
  const deal = standardDeal();
  assert.deepEqual([1, 2, 3].map((d) => perftDeal(upStartPosition(), d, deal)), [44, 1920, 79666]);
  // Đổi chỗ Pháo (7,2) và Tốt (0,3): quân ăn ở (7,9) lật ra Tốt nên Đen được thêm 3 nước như trên;
  // Pháo lật ra ở (0,4) không chiếu. 1 920 + 3.
  const swapped = standardDeal();
  swapped[sq(7, 2)] = PAWN;
  swapped[sq(0, 3)] = CANNON;
  assert.equal(perftDeal(upStartPosition(), 2, swapped), 1923);
});

test('ký hiệu: "Úp X1.1 → Pháo", quân đã lật ghi như cờ tướng', () => {
  const deal = standardDeal();
  deal[sq(8, 0)] = CANNON;
  deal[sq(7, 2)] = ROOK;
  const p = upStartPosition();
  const m = mv(p, deal, 8, 0, 8, 1);
  assert.equal(notation(p, m), 'Úp X1.1 → Pháo');
  p.make(m);
  const b = mv(p, deal, 7, 7, 4, 7);
  assert.equal(notation(p, b), 'Úp P8-5 → Pháo', 'cột của Đen đánh số x + 1');
  p.make(b);
  assert.equal(notation(p, mv(p, deal, 8, 1, 4, 1)), 'P1-5');
  // Nước chưa ghi quân lật (AI đang tìm) chỉ có "Úp".
  const raw = p.legalMoves().find((x) => moveFrom(x) === sq(7, 2))!;
  assert.match(notation(p, raw), /^Úp P2/);
});

test('hết quân tấn công (cờ úp): mọi quân trừ Tướng đều tính, chỉ hai Tướng trơ trọi mới hòa', () => {
  // Quân úp tính là có thể tấn công, kể cả khi túi chỉ còn Sĩ / Tượng (lật ra thì đi khắp bàn).
  const p = position([['K', 4, 0], ['U', 3, 0], ['U', 2, 0], ['k', 3, 9], ['a', 4, 8]]);
  p.setPool(RED, [ADVISOR, ELEPHANT]);
  p.setPool(BLACK, []);
  assert.equal(p.hasAttackers(RED), true);
  assert.equal(p.hasAttackers(BLACK), true, 'Sĩ đã lật của Đen');
  assert.equal(boardResult(p), null);
  const bare = position([['K', 4, 0], ['k', 3, 9]]);
  assert.equal(bare.hasAttackers(RED), false);
  assert.deepEqual(boardResult(bare), { kind: 'draw', reason: 'no-attackers' });
});

test('Tướng + 2 Sĩ đã lật chiếu bí được Tướng trơ trọi: không xử hòa', () => {
  // Đỏ: Tướng (4,0), Sĩ đã lật ở (1,7) và (2,7); Đen chỉ còn Tướng (3,9).
  const p = position([['K', 4, 0], ['A', 1, 7], ['A', 2, 7], ['k', 3, 9]]);
  assert.equal(boardResult(p), null);
  assert.equal(p.hasAttackers(RED), true);
  const a = analyse(p, 2000, 3);
  assert.ok(a.score > 90000, `điểm ${a.score}`);
  p.make(a.move);
  assert.equal(boardResult(p)?.kind, 'checkmate');
});

test('200 ván ngẫu nhiên: túi quân khớp quân úp trên bàn, đi lại khôi phục đúng, ván kết thúc hợp lệ', () => {
  const rng = seeded(2024);
  const ends = new Map<string, number>();
  for (let game = 0; game < 200; game++) {
    const deal = dealFromSeed(game * 7919 + 1);
    const p = upStartPosition();
    for (let ply = 0; ply < 300; ply++) {
      const res = boardResult(p);
      if (res) {
        const key = res.kind === 'draw' ? `draw:${res.reason}` : res.kind;
        ends.set(key, (ends.get(key) ?? 0) + 1);
        break;
      }
      const legal = p.legalMoves();
      const m = revealMove(p, legal[Math.floor(rng() * legal.length)], deal);
      const snapshot = { b: p.b.slice(), hash: p.hash, pool: p.pool.slice() };
      p.make(m);
      if (ply % 7 === 0) {
        p.unmake();
        assert.deepEqual(p.b, snapshot.b);
        assert.equal(p.hash, snapshot.hash);
        assert.deepEqual(p.pool, snapshot.pool);
        p.make(m);
      }
      assert.equal(p.hash, p.computeHash());
      for (const color of [RED, BLACK]) assert.equal(p.poolCount[color ? 1 : 0], countHidden(p, color));
      for (let s = 0; s < 90; s++) {
        const pc = p.b[s];
        if (pc & HIDDEN) {
          assert.notEqual(pc & 7, 0, 'ván thật không có quân "chưa rõ"');
          assert.equal(deal[s] !== 0, true, 'quân úp chỉ đứng ở vị trí xuất phát');
        }
      }
    }
  }
  assert.ok((ends.get('checkmate') ?? 0) + (ends.get('stalemate') ?? 0) > 0, JSON.stringify([...ends]));
});

test('máy không đọc được quân úp: cùng thế công khai, hai cách xáo khác nhau thì cùng nước, cùng điểm', () => {
  const a = dealFromSeed(99);
  // b khác a ở các quân úp chưa lật: đổi chỗ loại quân của hai ô cùng bên (khác loại).
  const b = Int8Array.from(a);
  const swap = (s1: number, s2: number) => {
    const t = b[s1];
    b[s1] = b[s2];
    b[s2] = t;
  };
  const redPair = [sq(0, 0), sq(1, 0), sq(2, 0), sq(5, 0), sq(6, 0)].filter((s) => b[s] !== b[sq(8, 0)])[0];
  swap(sq(8, 0), redPair);
  const blackPair = [sq(0, 9), sq(1, 9), sq(2, 9), sq(5, 9)].filter((s) => b[s] !== b[sq(8, 9)])[0];
  swap(sq(8, 9), blackPair);
  assert.notDeepEqual(a, b);

  // Cùng các nước đi, không đụng tới các ô đã đổi: thông tin công khai (các nước kèm quân lật) giống hệt.
  const touched = new Set([sq(8, 0), redPair, sq(8, 9), blackPair]);
  const pa = upStartPosition();
  const pb = upStartPosition();
  const moves: number[] = [];
  for (let i = 0; i < 8; i++) {
    const raw = pa.legalMoves().find((m) => !touched.has(moveFrom(m)) && !touched.has(moveTo(m)))!;
    const ma = revealMove(pa, raw, a);
    assert.equal(ma, revealMove(pb, raw, b));
    pa.make(ma);
    pb.make(ma);
    moves.push(ma);
  }
  assert.equal(pa.hash, pb.hash);
  // Luồng AI dựng lại thế chỉ từ các nước đã đi, rồi tìm nước: hai cách xáo cho cùng kết quả.
  const ra = analyse(positionFromMoves(moves, true), 20_000, 3);
  const rb = analyse(pb, 20_000, 3);
  assert.equal(ra.move, rb.move);
  assert.equal(ra.score, rb.score);
  for (let s = 0; s < 90; s++) assert.equal(positionFromMoves(moves, true).b[s], pb.b[s]);
});

test('AI: không biết quân lật ra vẫn chọn nước hợp lệ; ăn Xe không được bảo vệ', () => {
  const p = upStartPosition();
  const r = analyse(p, 300);
  assert.ok(p.legalMoves().includes(r.move));
  // Xe đỏ đã lật ăn được Xe đen đã lật không được bảo vệ.
  const q = position([['K', 4, 0], ['R', 0, 4], ['r', 6, 4], ['k', 3, 9], ['U', 2, 3], ['u', 0, 9]]);
  const best = chooseMove(q, 'medium', seeded(1));
  assert.equal(moveTo(best), sq(6, 4));
});

test('AI: tìm 3 lớp không nhiễu thắng mức Dễ (cờ úp, không phụ thuộc thời gian)', () => {
  let points = 0;
  const games = 6;
  for (let g = 0; g < games; g++) {
    // Mỗi cách xáo chơi 2 ván, đổi bên.
    const deal = dealFromSeed(1000 + (g >> 1));
    const strong = g % 2 === 0 ? RED : BLACK;
    const rng = seeded(g + 1);
    const p = upStartPosition();
    let res = null;
    for (let ply = 0; ply < 300 && !(res = boardResult(p)); ply++) {
      const raw = p.side === strong ? analyse(p, 60_000, 3).move : chooseMove(p, 'easy', rng, 60_000);
      p.make(revealMove(p, raw, deal));
    }
    if (!res || res.kind === 'draw') points += 0.5;
    else if ((res.winner === 'r') === (strong === RED)) points += 1;
  }
  assert.ok(points >= 5, `được ${points}/${games} điểm`);
});
