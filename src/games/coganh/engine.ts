'worklet';
// Cờ gánh: luật (đi quân, gánh, vây, hòa) + AI. Xem docs/luat-co-ganh.md.
// Code thuần, không phụ thuộc React. File có chỉ thị 'worklet' (chạy được ở luồng AI): hàm/hằng cấp
// module phải khai báo trước khi dùng (tests/worklet-order.test.ts).

/** A (Đỏ) đi trước, ở dưới; B (Xanh) ở trên. */
export type Side = 'a' | 'b';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Rng = () => number;

/** Giá trị một giao điểm: 0 trống, 1 quân A, 2 quân B. Màu đối phương của `c` là `3 - c`. */
export const EMPTY = 0;
export const A = 1;
export const B = 2;
export const POINTS = 25;
/** Số nước liên tiếp không có quân nào đổi màu thì hòa (mục 5). */
export const QUIET_LIMIT = 60;

/** Giao điểm (x, y), y = 0 là hàng dưới cùng (phía A). */
export const pt = (x: number, y: number) => y * 5 + x;
export const xOf = (i: number) => i % 5;
export const yOf = (i: number) => (i / 5) | 0;
/** Điểm có đường chéo đi qua: (x + y) chẵn (mục 1). */
export const hasDiagonals = (i: number) => (xOf(i) + yOf(i)) % 2 === 0;
const onBoard = (x: number, y: number) => x >= 0 && x < 5 && y >= 0 && y < 5;

/** Nước đi: điểm đi (5 bit cao) và điểm đến (5 bit thấp). */
export const moveFrom = (m: number) => m >> 5;
export const moveTo = (m: number) => m & 31;
export const encodeMove = (from: number, to: number) => (from << 5) | to;

export const sideOf = (color: number): Side => (color === A ? 'a' : 'b');
export const colorOf = (s: Side) => (s === 'a' ? A : B);
export const otherSide = (s: Side): Side => (s === 'a' ? 'b' : 'a');

/** 4 đường qua một điểm: ngang, dọc, 2 chéo (chéo chỉ có ở điểm chẵn). */
const AXES: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];

function buildAdjacency(): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < POINTS; i++) {
    const x = xOf(i);
    const y = yOf(i);
    const list: number[] = [];
    for (const [dx, dy] of AXES) {
      if (dx !== 0 && dy !== 0 && !hasDiagonals(i)) continue;
      if (onBoard(x + dx, y + dy)) list.push(pt(x + dx, y + dy));
      if (onBoard(x - dx, y - dy)) list.push(pt(x - dx, y - dy));
    }
    out.push(list);
  }
  return out;
}
/** Các điểm kề (đi được 1 bước theo đường kẻ) của mỗi điểm. */
export const ADJ: number[][] = buildAdjacency();

function buildPairs(): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < POINTS; i++) {
    const x = xOf(i);
    const y = yOf(i);
    const list: number[] = [];
    for (const [dx, dy] of AXES) {
      if (dx !== 0 && dy !== 0 && !hasDiagonals(i)) continue;
      if (onBoard(x + dx, y + dy) && onBoard(x - dx, y - dy)) list.push(pt(x + dx, y + dy), pt(x - dx, y - dy));
    }
    out.push(list);
  }
  return out;
}
/**
 * Các cặp điểm nằm ở hai phía đối diện của mỗi điểm trên cùng một đường (a1, b1, a2, b2, …), để xét
 * gánh (mục 4.1).
 */
export const PAIRS: number[][] = buildPairs();

// Khóa Zobrist (32 bit) để nhận diện thế cờ lặp lại và đánh chỉ số bảng chuyển vị.
let seed = 0x6d2b79f5;
function rand32() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed >>> 0;
}
const Z_POINT = new Uint32Array(3 * POINTS).map(() => rand32());
const Z_SIDE = rand32();

/** Thế ban đầu (mục 2): mỗi bên 8 quân trên nửa vòng ngoài của mình. */
export function initialBoard(): Int8Array {
  const b = new Int8Array(POINTS);
  for (let x = 0; x < 5; x++) {
    b[pt(x, 0)] = A;
    b[pt(x, 4)] = B;
  }
  b[pt(0, 1)] = A;
  b[pt(4, 1)] = A;
  b[pt(4, 2)] = A;
  b[pt(0, 3)] = B;
  b[pt(4, 3)] = B;
  b[pt(0, 2)] = B;
  return b;
}

function hashOf(b: Int8Array, side: number): number {
  let h = side === B ? Z_SIDE : 0;
  for (let i = 0; i < POINTS; i++) if (b[i]) h ^= Z_POINT[b[i] * POINTS + i];
  return h >>> 0;
}

interface Undo {
  move: number;
  /** Các điểm đổi màu (bit i là điểm i), gồm cả khi vây. */
  flips: number;
  /** Nước này vây đối phương (mục 4.2). */
  blocked: boolean;
  quiet: number;
  hash: number;
}

/** Thế cờ. Thay đổi tại chỗ bằng make / unmake. */
export class Position {
  b: Int8Array;
  /** Màu tới lượt (A hoặc B). */
  side: number;
  /** Số quân mỗi màu: counts[A], counts[B] (counts[0] không dùng). */
  counts: number[];
  /** Số nước liên tiếp gần nhất không có quân đổi màu. */
  quiet: number;
  hash: number;
  /** Khóa của mọi thế cờ từ đầu ván, gồm cả thế hiện tại (để xét lặp). */
  hist: number[];
  stack: Undo[];

  constructor(b: Int8Array = initialBoard(), side: number = A) {
    this.b = b;
    this.side = side;
    this.counts = [0, 0, 0];
    for (let i = 0; i < POINTS; i++) if (b[i]) this.counts[b[i]]++;
    this.quiet = 0;
    this.hash = hashOf(b, side);
    this.hist = [this.hash];
    this.stack = [];
  }

  clone(): Position {
    const p = new Position(this.b.slice(), this.side);
    p.quiet = this.quiet;
    p.hist = this.hist.slice();
    p.stack = this.stack.slice();
    return p;
  }

  /** Bên màu `color` còn nước đi không. */
  hasMoves(color: number): boolean {
    const b = this.b;
    for (let i = 0; i < POINTS; i++) {
      if (b[i] !== color) continue;
      for (const n of ADJ[i]) if (b[n] === EMPTY) return true;
    }
    return false;
  }

  /** Thêm các nước đi của bên `color` (mặc định bên tới lượt) vào `out`. */
  generate(out: number[] = [], color: number = this.side): number[] {
    const b = this.b;
    for (let i = 0; i < POINTS; i++) {
      if (b[i] !== color) continue;
      for (const n of ADJ[i]) if (b[n] === EMPTY) out.push((i << 5) | n);
    }
    return out;
  }

  /**
   * Số quân đối phương bị gánh nếu quân màu `color` đi vào điểm trống `to` (chưa tính vây). Điểm đi
   * là quân của mình nên không ảnh hưởng.
   */
  gainAt(to: number, color: number): number {
    const b = this.b;
    const opp = 3 - color;
    const pr = PAIRS[to];
    let n = 0;
    for (let k = 0; k < pr.length; k += 2) if (b[pr[k]] === opp && b[pr[k + 1]] === opp) n += 2;
    return n;
  }

  /** Đi nước `m` (phải hợp lệ): di chuyển, gánh, rồi xét vây (mục 4). */
  make(m: number): void {
    const b = this.b;
    const from = moveFrom(m);
    const to = moveTo(m);
    const me = this.side;
    const opp = 3 - me;
    let h = this.hash ^ Z_POINT[me * POINTS + from] ^ Z_POINT[me * POINTS + to];
    b[from] = EMPTY;
    b[to] = me;
    let flips = 0;
    let n = 0;
    const pr = PAIRS[to];
    for (let k = 0; k < pr.length; k += 2) {
      const p1 = pr[k];
      const p2 = pr[k + 1];
      if (b[p1] !== opp || b[p2] !== opp) continue;
      b[p1] = me;
      b[p2] = me;
      h ^= Z_POINT[opp * POINTS + p1] ^ Z_POINT[me * POINTS + p1] ^ Z_POINT[opp * POINTS + p2] ^ Z_POINT[me * POINTS + p2];
      flips |= (1 << p1) | (1 << p2);
      n += 2;
    }
    this.counts[me] += n;
    this.counts[opp] -= n;
    let blocked = false;
    if (this.counts[opp] > 0 && !this.hasMoves(opp)) {
      // Vây: đối phương hết nước, toàn bộ quân đối phương đổi màu.
      blocked = true;
      for (let i = 0; i < POINTS; i++) {
        if (b[i] !== opp) continue;
        b[i] = me;
        h ^= Z_POINT[opp * POINTS + i] ^ Z_POINT[me * POINTS + i];
        flips |= 1 << i;
      }
      this.counts[me] += this.counts[opp];
      this.counts[opp] = 0;
    }
    this.stack.push({ move: m, flips, blocked, quiet: this.quiet, hash: this.hash });
    this.quiet = flips ? 0 : this.quiet + 1;
    this.side = opp;
    this.hash = (h ^ Z_SIDE) >>> 0;
    this.hist.push(this.hash);
  }

  unmake(): void {
    const u = this.stack.pop();
    if (!u) return;
    const b = this.b;
    const opp = this.side;
    const me = 3 - opp;
    let n = 0;
    for (let i = 0; i < POINTS; i++) {
      if (u.flips & (1 << i)) {
        b[i] = opp;
        n++;
      }
    }
    b[moveTo(u.move)] = EMPTY;
    b[moveFrom(u.move)] = me;
    this.counts[me] -= n;
    this.counts[opp] += n;
    this.side = me;
    this.quiet = u.quiet;
    this.hash = u.hash;
    this.hist.pop();
  }

  /** Nước vừa đi, hoặc null ở thế ban đầu. */
  lastMove(): number | null {
    return this.stack.length ? this.stack[this.stack.length - 1].move : null;
  }

  /** Các điểm vừa đổi màu ở nước vừa đi. */
  lastFlips(): number[] {
    const out: number[] = [];
    const u = this.stack[this.stack.length - 1];
    if (u) for (let i = 0; i < POINTS; i++) if (u.flips & (1 << i)) out.push(i);
    return out;
  }

  /** Nước vừa đi là nước vây. */
  lastBlocked(): boolean {
    return this.stack.length > 0 && this.stack[this.stack.length - 1].blocked;
  }

  /** Số lần thế hiện tại (cùng bên đi) đã xuất hiện trong ván, kể cả lần này. */
  repetitions(): number {
    let n = 0;
    for (const h of this.hist) if (h === this.hash) n++;
    return n;
  }
}

/** Dựng thế cờ từ thế ban đầu và danh sách nước đi (để truyền sang luồng AI). */
export function positionFromMoves(moves: number[]): Position {
  const p = new Position();
  for (const m of moves) p.make(m);
  return p;
}

export function isLegal(p: Position, m: number): boolean {
  return p.generate().includes(m);
}

export type GanhResult =
  | { kind: 'win'; winner: Side; reason: 'ganh' | 'vay' }
  | { kind: 'draw'; reason: 'repetition' | 'quiet' };

/** Kết quả ván ở thế hiện tại (mục 5), null nếu ván chưa xong. */
export function resultOf(p: Position): GanhResult | null {
  if (p.counts[p.side] === 0) {
    return { kind: 'win', winner: sideOf(3 - p.side), reason: p.lastBlocked() ? 'vay' : 'ganh' };
  }
  // Còn quân mà không đi được: ván thật không gặp (nước đi trước đã xử vây), chỉ để thế dựng tay
  // không bị treo.
  if (!p.hasMoves(p.side)) return { kind: 'win', winner: sideOf(3 - p.side), reason: 'vay' };
  if (p.quiet >= QUIET_LIMIT) return { kind: 'draw', reason: 'quiet' };
  if (p.repetitions() >= 3) return { kind: 'draw', reason: 'repetition' };
  return null;
}

// ───────────────────────────── AI (mục 8) ─────────────────────────────

const WIN = 100_000;
const INF = 1_000_000;
const MAX_PLY = 64;
/** Độ sâu tối đa của phần tìm thêm các nước gánh ở cuối nhánh. */
const Q_MAX = 6;
/** Bảng chuyển vị (chỉ để sắp thứ tự nước đi): 2^14 ô, đánh chỉ số bằng khóa Zobrist. */
const TT_BITS = 14;
const TT_MASK = (1 << TT_BITS) - 1;

/**
 * Điểm thế cờ theo góc nhìn bên tới lượt: chênh lệch số quân × 100 + chênh lệch số nước đi được × 5
 * − số quân của mình đối phương có thể gánh ngay ở lượt sau × 30.
 */
export function evaluate(p: Position): number {
  const b = p.b;
  const me = p.side;
  const opp = 3 - me;
  let mobMe = 0;
  let mobOpp = 0;
  let threat = 0;
  for (let i = 0; i < POINTS; i++) {
    if (b[i] !== EMPTY) continue;
    let meIn = 0;
    let oppIn = 0;
    for (const n of ADJ[i]) {
      if (b[n] === me) meIn++;
      else if (b[n] === opp) oppIn++;
    }
    mobMe += meIn;
    mobOpp += oppIn;
    if (oppIn > 0) {
      const pr = PAIRS[i];
      let g = 0;
      for (let k = 0; k < pr.length; k += 2) if (b[pr[k]] === me && b[pr[k + 1]] === me) g += 2;
      if (g > threat) threat = g;
    }
  }
  return (p.counts[me] - p.counts[opp]) * 100 + (mobMe - mobOpp) * 5 - threat * 30;
}

class Searcher {
  nodes = 0;
  stopped = false;
  deadline = 0;
  ttKey = new Uint32Array(1 << TT_BITS);
  ttMove = new Int32Array(1 << TT_BITS);
  killers = new Int32Array(MAX_PLY * 2);
  history = new Int32Array(1024);
  p: Position;
  /** Các thế đã gặp trong ván trước thế gốc của lần tìm. */
  seen: Set<number>;
  /** Vị trí của thế gốc trong `p.hist`. */
  rootIdx: number;

  constructor(p: Position) {
    this.p = p;
    this.seen = new Set(p.hist.slice(0, -1));
    this.rootIdx = p.hist.length - 1;
  }

  timeUp(): boolean {
    if ((++this.nodes & 1023) === 0 && Date.now() > this.deadline) this.stopped = true;
    return this.stopped;
  }

  /**
   * Thế hiện tại đã gặp (cùng bên đi, vì khóa có tính bên đi): trong lúc tìm tính là hòa. Quân đổi màu
   * rồi có thể đổi lại, nên thế cờ lặp được qua cả nước gánh: phải xét toàn bộ đường tìm và cả ván, không
   * dừng ở lần đổi màu gần nhất như cờ vua.
   */
  repeated(): boolean {
    const p = this.p;
    const h = p.hist;
    for (let i = h.length - 3; i >= this.rootIdx; i -= 2) if (h[i] === p.hash) return true;
    return this.seen.has(p.hash);
  }

  /** Xếp nước: nước trong bảng chuyển vị, nước gánh nhiều quân, killer, history. */
  order(moves: number[], ply: number, first: number): void {
    const p = this.p;
    const scored = moves.map((m) => {
      let s: number;
      if (m === first) s = 1e9;
      else {
        const g = p.gainAt(moveTo(m), p.side);
        if (g) s = 1e8 + g * 1e6;
        else if (this.killers[ply * 2] === m) s = 9e7;
        else if (this.killers[ply * 2 + 1] === m) s = 8e7;
        else s = this.history[m];
      }
      return [s, m];
    });
    scored.sort((x, y) => y[0] - x[0]);
    for (let i = 0; i < moves.length; i++) moves[i] = scored[i][1];
  }

  /** Cuối nhánh: chỉ xét tiếp các nước gánh, để không đánh giá giữa lúc đang đổi quân. */
  quiesce(alpha: number, beta: number, ply: number, qd: number): number {
    if (this.timeUp()) return 0;
    const p = this.p;
    if (p.counts[p.side] === 0) return -WIN + ply;
    const stand = evaluate(p);
    if (stand >= beta || qd >= Q_MAX || ply >= MAX_PLY - 1) return stand;
    if (stand > alpha) alpha = stand;
    const caps = p.generate().filter((m) => p.gainAt(moveTo(m), p.side) > 0);
    if (!caps.length) return stand;
    this.order(caps, ply, 0);
    let best = stand;
    for (const m of caps) {
      p.make(m);
      const v = -this.quiesce(-beta, -alpha, ply + 1, qd + 1);
      p.unmake();
      if (this.stopped) return 0;
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }

  search(depth: number, alpha: number, beta: number, ply: number): number {
    if (this.timeUp()) return 0;
    const p = this.p;
    if (p.counts[p.side] === 0) return -WIN + ply;
    if (p.quiet >= QUIET_LIMIT || this.repeated()) return 0;
    if (depth <= 0 || ply >= MAX_PLY - 1) return this.quiesce(alpha, beta, ply, 0);
    const moves = p.generate();
    // Không xảy ra (hết nước thì đã bị vây ở nước trước), để phòng.
    if (!moves.length) return -WIN + ply;
    const slot = p.hash & TT_MASK;
    this.order(moves, ply, this.ttKey[slot] === p.hash ? this.ttMove[slot] : -1);
    let best = -INF;
    let bestMove = moves[0];
    for (const m of moves) {
      p.make(m);
      const v = -this.search(depth - 1, -beta, -alpha, ply + 1);
      p.unmake();
      if (this.stopped) return 0;
      if (v > best) {
        best = v;
        bestMove = m;
      }
      if (v > alpha) alpha = v;
      if (alpha >= beta) {
        if (!p.gainAt(moveTo(m), p.side)) {
          if (this.killers[ply * 2] !== m) {
            this.killers[ply * 2 + 1] = this.killers[ply * 2];
            this.killers[ply * 2] = m;
          }
          this.history[m] += depth * depth;
        }
        break;
      }
    }
    this.ttKey[slot] = p.hash;
    this.ttMove[slot] = bestMove;
    return best;
  }

  /** Tìm sâu dần đến khi hết giờ. `noise`: nhiễu cộng vào điểm từng nước gốc (độ khó thấp). */
  root(maxDepth: number, timeMs: number, noise: number, rng: Rng): { move: number; score: number; depth: number } {
    const p = this.p;
    this.deadline = Date.now() + timeMs;
    const moves = p.generate();
    if (!moves.length || resultOf(p)) return { move: -1, score: 0, depth: 0 };
    const jitter = new Map(moves.map((m) => [m, noise ? (rng() * 2 - 1) * noise : 0]));
    let best = moves[0];
    let bestScore = -INF;
    let reached = 0;
    for (let depth = 1; depth <= maxDepth; depth++) {
      this.order(moves, 0, best);
      let alpha = -INF;
      let iterBest = best;
      let iterScore = -INF;
      let complete = true;
      for (const m of moves) {
        p.make(m);
        const a = noise ? -INF : alpha;
        const v = -this.search(depth - 1, -INF, -a, 1) + jitter.get(m)!;
        p.unmake();
        if (this.stopped) {
          complete = false;
          break;
        }
        if (v > iterScore) {
          iterScore = v;
          iterBest = m;
        }
        if (v > alpha) alpha = v;
      }
      // Bị ngắt giữa chừng: nước tốt nhất cũ được xét đầu tiên, có nước khác vượt nó thì nước đó tốt hơn.
      if (complete || (iterScore > -INF && iterBest !== best)) {
        best = iterBest;
        bestScore = iterScore;
      }
      if (complete) reached = depth;
      if (!complete || Math.abs(bestScore) > WIN - 100) break;
    }
    return { move: best, score: bestScore, depth: reached };
  }
}

const LEVELS: Record<Difficulty, { depth: number; timeMs: number; noise: number }> = {
  easy: { depth: 1, timeMs: 300, noise: 150 },
  medium: { depth: 3, timeMs: 800, noise: 20 },
  hard: { depth: MAX_PLY / 2, timeMs: 1500, noise: 0 },
};

/** Thời gian nghĩ tối đa (ms) ở mỗi độ khó; khi bấm giờ, máy nghĩ không lâu hơn mức này. */
export function thinkTimeLimit(difficulty: Difficulty): number {
  return LEVELS[difficulty].timeMs;
}

/** Chọn nước cho bên tới lượt. Trả về -1 nếu ván đã xong. Không làm thay đổi `p`. */
export function chooseMove(p: Position, difficulty: Difficulty, rng: Rng = Math.random, timeMs?: number): number {
  const level = LEVELS[difficulty];
  return new Searcher(p.clone()).root(level.depth, timeMs ?? level.timeMs, level.noise, rng).move;
}

/** Điểm thế cờ theo góc nhìn bên tới lượt (tìm nông), để máy quyết định nhận hòa. */
export function evaluateForSideToMove(p: Position): number {
  return new Searcher(p.clone()).root(3, 400, 0, Math.random).score;
}

/** Phân tích để đo/kiểm tra (test, benchmark): nước tốt nhất, điểm, độ sâu đạt được, số nút đã duyệt. */
export function analyse(p: Position, timeMs: number, maxDepth = MAX_PLY / 2) {
  const s = new Searcher(p.clone());
  const r = s.root(maxDepth, timeMs, 0, Math.random);
  return { move: r.move, score: r.score, depth: r.depth, nodes: s.nodes };
}
