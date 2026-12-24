'worklet';
// Luật Ô ăn quan: xem docs/luat-o-an-quan.md. Luật và AI dùng chung file này.
// Code thuần (không phụ thuộc React), dùng chung cho giao diện, AI và test.
// File chạy trong worklet (luồng AI): hàm/hằng phải được khai báo TRƯỚC hàm dùng nó (xem shared/aiWorker.ts).

/** 'r' (Đỏ) luôn đi trước và giữ hàng ô 1..5; 'b' (Xanh) giữ hàng ô 7..11. */
export type Side = 'r' | 'b';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Rng = () => number;

// ── Bàn chơi (mục 1) ──
// Mảng vòng 12 ô, ngược chiều kim đồng hồ khi nhìn từ phía Đỏ: 0 = quan trái, 1..5 = hàng Đỏ
// (trái sang phải), 6 = quan phải, 7..11 = hàng Xanh (phải sang trái).
export const CELLS = 12;
export const DAN_START = 5;
export const QUAN_VALUE = 10;
/** Mỗi lượt bốc tối đa 100 lần (mục 6). */
export const MAX_PICKUPS = 100;
/** Ván dài quá số nước này (mỗi bên 100) thì thu quân, tính điểm (mục 6). */
export const MAX_PLIES = 200;
/** Hàng ô dân của bên 0 (Đỏ) và bên 1 (Xanh). */
export const ROWS: ReadonlyArray<ReadonlyArray<number>> = [
  [1, 2, 3, 4, 5],
  [7, 8, 9, 10, 11],
];

export const isQuanCell = (c: number) => c === 0 || c === 6;
/** Bên giữ ô `c` (0 hoặc 1), -1 với ô quan. */
export const ownerOf = (c: number) => (c >= 1 && c <= 5 ? 0 : c >= 7 ? 1 : -1);
export const sideOf = (i: number): Side => (i === 0 ? 'r' : 'b');
export const indexOf = (s: Side) => (s === 'r' ? 0 : 1);
export const otherSide = (s: Side): Side => (s === 'r' ? 'b' : 'r');
/** Ô kế tiếp theo hướng `dir` (+1: tăng chỉ số, -1: giảm chỉ số). */
export const step = (c: number, dir: number) => (c + dir + CELLS) % CELLS;

export interface Pos {
  /** Số dân trong từng ô (12 ô). */
  dan: number[];
  /** Số quan trong từng ô (chỉ ô 0 và 6 có thể khác 0). */
  quan: number[];
  /** Kho của bên 0 và bên 1. */
  storeDan: number[];
  storeQuan: number[];
  /** Số dân bên i đã vay của bên kia để rải lại (mục 4). */
  debt: number[];
  /** Bên tới lượt: 0 (Đỏ) hoặc 1 (Xanh). */
  turn: number;
  /** Số nước đã đi. */
  ply: number;
  /** Ván đã kết thúc (đã thu quân, tính điểm). */
  over: boolean;
  /**
   * Lý do kết thúc: 'quan' hết hai ô quan, 'stuck' không bên nào đủ dân để rải lại,
   * 'long' ván dài quá MAX_PLIES nước; '' khi chưa kết thúc.
   */
  end: '' | 'quan' | 'stuck' | 'long';
}

/** Bốc ô `cell` của mình, rải theo hướng `dir`. */
export interface Move {
  cell: number;
  dir: 1 | -1;
}

/**
 * Một khung hình của lượt đi, để giao diện chạy hoạt ảnh: trạng thái bàn ngay sau sự kiện.
 * `hand`: số quân đang cầm trên tay (khi rải).
 */
export interface Frame {
  kind: 'pick' | 'drop' | 'capture' | 'scatter' | 'collect';
  /** Ô liên quan, -1 nếu không có. */
  cell: number;
  /** capture: số điểm ăn được; scatter: số dân phải vay. */
  amount: number;
  /** capture: bên ăn; scatter: bên rải lại. */
  side: number;
  hand: number;
  dan: number[];
  quan: number[];
  storeDan: number[];
  storeQuan: number[];
  /** Số dân mỗi bên đang nợ (tính đến khung này). */
  debt: number[];
}

export type OResult =
  | { kind: 'win'; winner: Side; scores: [number, number] }
  | { kind: 'draw'; reason: 'equal'; scores: [number, number] };

export function initialPos(): Pos {
  const dan = new Array<number>(CELLS).fill(DAN_START);
  const quan = new Array<number>(CELLS).fill(0);
  dan[0] = 0;
  dan[6] = 0;
  quan[0] = 1;
  quan[6] = 1;
  return { dan, quan, storeDan: [0, 0], storeQuan: [0, 0], debt: [0, 0], turn: 0, ply: 0, over: false, end: '' };
}

export function clonePos(p: Pos): Pos {
  return {
    dan: p.dan.slice(),
    quan: p.quan.slice(),
    storeDan: p.storeDan.slice(),
    storeQuan: p.storeQuan.slice(),
    debt: p.debt.slice(),
    turn: p.turn,
    ply: p.ply,
    over: p.over,
    end: p.end,
  };
}

/** Điểm của bên `side`: 10 × quan + dân trong kho − dân đã vay + dân cho bên kia vay (mục 5). */
export function score(p: Pos, side: number): number {
  return QUAN_VALUE * p.storeQuan[side] + p.storeDan[side] - p.debt[side] + p.debt[1 - side];
}

export function rowDan(p: Pos, side: number): number {
  let n = 0;
  for (const c of ROWS[side]) n += p.dan[c];
  return n;
}

export function legalMoves(p: Pos): Move[] {
  if (p.over) return [];
  const out: Move[] = [];
  for (const c of ROWS[p.turn]) {
    if (p.dan[c] > 0) {
      out.push({ cell: c, dir: -1 });
      out.push({ cell: c, dir: 1 });
    }
  }
  return out;
}

export function isLegal(p: Pos, m: Move): boolean {
  return !p.over && ownerOf(m.cell) === p.turn && p.dan[m.cell] > 0 && (m.dir === 1 || m.dir === -1);
}

function record(frames: Frame[] | undefined, p: Pos, kind: Frame['kind'], cell: number, amount: number, side: number, hand: number) {
  if (!frames) return;
  frames.push({
    kind,
    cell,
    amount,
    side,
    hand,
    dan: p.dan.slice(),
    quan: p.quan.slice(),
    storeDan: p.storeDan.slice(),
    storeQuan: p.storeQuan.slice(),
    debt: p.debt.slice(),
  });
}

/** Thu dân còn trên hàng của mỗi bên về kho bên đó và kết thúc ván (mục 5). */
function collect(p: Pos, end: Pos['end'], frames: Frame[] | undefined) {
  for (let s = 0; s < 2; s++) {
    for (const c of ROWS[s]) {
      p.storeDan[s] += p.dan[c];
      p.dan[c] = 0;
    }
  }
  p.over = true;
  p.end = end;
  record(frames, p, 'collect', -1, 0, -1, 0);
}

/**
 * Cuối lượt: hết hai quan thì kết thúc ván; nếu không, chuyển lượt, và bên tới lượt hết dân thì phải
 * rải lại 5 dân từ kho (thiếu thì vay đối phương, không vay đủ thì kết thúc ván).
 */
function finishTurn(p: Pos, frames: Frame[] | undefined) {
  if (p.dan[0] + p.quan[0] === 0 && p.dan[6] + p.quan[6] === 0) {
    collect(p, 'quan', frames);
    return;
  }
  if (p.ply >= MAX_PLIES) {
    collect(p, 'long', frames);
    return;
  }
  const next = 1 - p.turn;
  if (rowDan(p, next) === 0) {
    const own = p.storeDan[next];
    const lender = 1 - next;
    let borrowed = 0;
    if (own >= ROWS[next].length) {
      p.storeDan[next] -= ROWS[next].length;
    } else if (own + p.storeDan[lender] >= ROWS[next].length) {
      borrowed = ROWS[next].length - own;
      p.storeDan[next] = 0;
      p.storeDan[lender] -= borrowed;
      p.debt[next] += borrowed;
    } else {
      collect(p, 'stuck', frames);
      return;
    }
    for (const c of ROWS[next]) p.dan[c] = 1;
    record(frames, p, 'scatter', -1, borrowed, next, 0);
  }
  p.turn = next;
}

/**
 * Đi một nước (mục 3), trả về thế mới (không sửa `p`). `frames`: nếu có, ghi lại từng bước để làm
 * hoạt ảnh. Không kiểm tra nước hợp lệ (dùng isLegal trước).
 */
export function play(p: Pos, m: Move, frames?: Frame[]): Pos {
  const q = clonePos(p);
  const me = q.turn;
  q.ply++;
  let pos = m.cell;
  let hand = q.dan[pos];
  q.dan[pos] = 0;
  let pickups = 1;
  record(frames, q, 'pick', pos, 0, me, hand);
  for (;;) {
    while (hand > 0) {
      pos = step(pos, m.dir);
      q.dan[pos]++;
      hand--;
      record(frames, q, 'drop', pos, 0, me, hand);
    }
    const next = step(pos, m.dir);
    // Ô kế tiếp là ô quan: hết lượt.
    if (isQuanCell(next)) break;
    // Ô kế tiếp còn dân: bốc lên rải tiếp.
    if (q.dan[next] > 0) {
      if (pickups >= MAX_PICKUPS) break;
      pos = next;
      hand = q.dan[pos];
      q.dan[pos] = 0;
      pickups++;
      record(frames, q, 'pick', pos, 0, me, hand);
      continue;
    }
    // Ô kế tiếp trống: ăn ô sau nó nếu có quân, rồi ăn dây (trống một ô, có quân một ô...).
    let gap = next;
    for (;;) {
      const target = step(gap, m.dir);
      if (q.dan[target] + q.quan[target] === 0) break;
      const points = q.dan[target] + QUAN_VALUE * q.quan[target];
      q.storeDan[me] += q.dan[target];
      q.storeQuan[me] += q.quan[target];
      q.dan[target] = 0;
      q.quan[target] = 0;
      record(frames, q, 'capture', target, points, me, 0);
      gap = step(target, m.dir);
      if (q.dan[gap] + q.quan[gap] > 0) break;
    }
    break;
  }
  finishTurn(q, frames);
  return q;
}

export function resultOf(p: Pos): OResult | null {
  if (!p.over) return null;
  const scores: [number, number] = [score(p, 0), score(p, 1)];
  if (scores[0] === scores[1]) return { kind: 'draw', reason: 'equal', scores };
  return { kind: 'win', winner: scores[0] > scores[1] ? 'r' : 'b', scores };
}

/** Tổng điểm ăn được (capture) và thông tin rải lại trong các khung hình của một nước. */
export function summarize(frames: Frame[]): { captured: number; scatter: { side: number; borrowed: number } | null } {
  let captured = 0;
  let scatter: { side: number; borrowed: number } | null = null;
  for (const f of frames) {
    if (f.kind === 'capture') captured += f.amount;
    if (f.kind === 'scatter') scatter = { side: f.side, borrowed: f.amount };
  }
  return { captured, scatter };
}

// ───────────────────────────── AI (mục 9) ─────────────────────────────

const WIN = 1_000_000;
const INF = 10_000_000;
/** Đơn vị điểm của hàm đánh giá: 10 = 1 điểm (1 dân). */
const UNIT = 10;

/** Điểm thế cờ theo góc nhìn bên `side`. Ván đã xong: thắng/thua rất lớn, thắng sớm hơn được ưu tiên. */
export function evaluate(p: Pos, side: number, ply = 0): number {
  const diff = score(p, side) - score(p, 1 - side);
  if (p.over) {
    if (diff > 0) return WIN - ply + diff;
    if (diff < 0) return -WIN + ply + diff;
    return 0;
  }
  // Dân còn trên hàng mình: cuối ván được thu về, nhưng giữa ván còn có thể bị ăn hoặc rải đi.
  const rows = rowDan(p, side) - rowDan(p, 1 - side);
  let v = diff * UNIT + rows * 3;
  // Sắp phải rải lại (hàng hết dân): tới lượt thì mất 5 dân từ kho, có thể phải vay. Bên tới lượt đã
  // rải lại trước khi đi (finishTurn), nên ở thế đang chơi chỉ bên vừa đi có thể hết dân.
  if (rowDan(p, side) === 0) v -= 2 * UNIT;
  if (rowDan(p, 1 - side) === 0) v += 2 * UNIT;
  return v;
}

const LEVELS: Record<Difficulty, { depth: number; timeMs: number; noise: number; topK: number }> = {
  easy: { depth: 1, timeMs: 300, noise: 0, topK: 3 },
  medium: { depth: 3, timeMs: 800, noise: 10, topK: 1 },
  hard: { depth: 40, timeMs: 1500, noise: 0, topK: 1 },
};

/** Thời gian nghĩ tối đa (ms) ở mỗi độ khó; khi bấm giờ, máy nghĩ không lâu hơn mức này. */
export function thinkTimeLimit(difficulty: Difficulty): number {
  return LEVELS[difficulty].timeMs;
}

/** Các nước kèm thế sau nước đó, nước ăn được nhiều điểm xếp trước. */
function children(p: Pos): Array<{ m: Move; q: Pos; gain: number }> {
  const me = p.turn;
  const before = score(p, me) - score(p, 1 - me);
  const out = legalMoves(p).map((m) => {
    const q = play(p, m);
    return { m, q, gain: score(q, me) - score(q, 1 - me) - before };
  });
  out.sort((a, b) => b.gain - a.gain);
  return out;
}

class Searcher {
  nodes = 0;
  deadline = 0;
  stopped = false;

  /** Negamax alpha-beta. `side`: bên tới lượt ở `p` (theo góc nhìn này). */
  search(p: Pos, side: number, depth: number, alpha: number, beta: number, ply: number): number {
    if ((++this.nodes & 255) === 0 && Date.now() > this.deadline) this.stopped = true;
    if (this.stopped) return 0;
    if (p.over || depth === 0) return evaluate(p, side, ply);
    let best = -INF;
    for (const { q } of children(p)) {
      const v = -this.search(q, 1 - side, depth - 1, -beta, -alpha, ply + 1);
      if (this.stopped) return 0;
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }

  /** Tìm sâu dần đến khi hết giờ. Trả về điểm của từng nước gốc ở độ sâu hoàn chỉnh sâu nhất. */
  root(p: Pos, maxDepth: number, timeMs: number): { scored: Array<{ m: Move; v: number }>; depth: number } {
    this.deadline = Date.now() + timeMs;
    const kids = children(p);
    if (!kids.length) return { scored: [], depth: 0 };
    let scored = kids.map((k) => ({ m: k.m, v: k.gain * UNIT }));
    let reached = 0;
    for (let depth = 1; depth <= maxDepth; depth++) {
      const cur: Array<{ m: Move; v: number; q: Pos }> = [];
      for (const k of kids) {
        const v = -this.search(k.q, 1 - p.turn, depth - 1, -INF, INF, 1);
        if (this.stopped) break;
        cur.push({ m: k.m, v, q: k.q });
      }
      if (this.stopped) break;
      reached = depth;
      cur.sort((a, b) => b.v - a.v);
      scored = cur.map((c) => ({ m: c.m, v: c.v }));
      // Xếp lại nước gốc theo kết quả vừa tìm, để vòng sau cắt tỉa tốt hơn.
      kids.splice(0, kids.length, ...cur.map((c) => ({ m: c.m, q: c.q, gain: 0 })));
      if (Math.abs(scored[0].v) > WIN / 2) break;
    }
    return { scored, depth: reached };
  }
}

/** Chọn nước cho bên tới lượt. Trả về null nếu ván đã kết thúc. */
export function chooseMove(p: Pos, difficulty: Difficulty, rng: Rng = Math.random, timeMs?: number): Move | null {
  if (p.over) return null;
  const level = LEVELS[difficulty];
  const { scored } = new Searcher().root(p, level.depth, timeMs ?? level.timeMs);
  if (!scored.length) return null;
  if (level.topK > 1) {
    const k = Math.min(level.topK, scored.length);
    return scored[Math.floor(rng() * k)].m;
  }
  let best = scored[0];
  let bestV = -INF;
  for (const s of scored) {
    const v = s.v + (level.noise ? (rng() * 2 - 1) * level.noise : 0);
    if (v > bestV) {
      bestV = v;
      best = s;
    }
  }
  return best.m;
}

/**
 * Điểm thế cờ theo góc nhìn bên tới lượt (tìm nông), để máy quyết định nhận hòa. Đổi đơn vị để
 * ngưỡng nhận hòa chung (50) ứng với hơn 3 điểm (mục 9).
 */
export function evaluateForSideToMove(p: Pos): number {
  // Ván đã xong thì không còn bên tới lượt (không đề nghị hòa được).
  if (p.over) return 0;
  const { scored } = new Searcher().root(p, 4, 400);
  const v = scored.length ? scored[0].v : evaluate(p, p.turn);
  return Math.round((v * 50) / (3 * UNIT));
}

/** Phân tích để kiểm tra (test): nước tốt nhất, điểm và độ sâu đạt được. */
export function analyse(p: Pos, timeMs: number, maxDepth = 40) {
  const s = new Searcher();
  const r = s.root(p, maxDepth, timeMs);
  return { move: r.scored.length ? r.scored[0].m : null, score: r.scored.length ? r.scored[0].v : 0, depth: r.depth, nodes: s.nodes };
}
