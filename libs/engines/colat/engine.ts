'worklet';
// Cờ lật: luật (đặt quân, lật, bỏ lượt, đếm quân) + AI, cho bàn 8×8 / 10×10 / 12×12, luật chuẩn hoặc đặt
// tự do. Xem docs/luat-co-lat.md.
// Code thuần, không phụ thuộc React. File có chỉ thị 'worklet' (chạy được ở luồng AI): hàm/hằng cấp
// module phải khai báo trước khi dùng (tests/worklet-order.test.ts).

/** Đen đi trước. */
export type Side = 'black' | 'white';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Rng = () => number;
export type BoardSize = 8 | 10 | 12;

/** Kiểu ván: cạnh bàn (mục 1) và luật đặt quân (mục 2). */
export interface LatConfig {
  size: BoardSize;
  /** Đặt tự do: đặt được vào mọi ô trống cạnh một quân bất kỳ, không bắt buộc kẹp được quân. */
  free: boolean;
}
export const STANDARD: LatConfig = { size: 8, free: false };

/** Giá trị một ô của bàn có viền: 0 trống, 1 đen, 2 trắng, 3 viền. Màu đối phương của `c` là `3 - c`. */
export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;
const WALL = 3;

/** Cạnh mảng bàn: bàn lớn nhất 12 ô cộng viền hai bên. Mọi cỡ bàn dùng chung, nên mã ô không phụ thuộc cỡ bàn. */
const STRIDE = 14;
const CELLS = STRIDE * STRIDE;

/** Ô ở hàng `row` (0 là hàng "1" trên cùng) và cột `col` (0 là cột "a"), trong mảng có viền. */
export const sq = (row: number, col: number) => (row + 1) * STRIDE + col + 1;
export const rowOf = (s: number) => ((s / STRIDE) | 0) - 1;
export const colOf = (s: number) => (s % STRIDE) - 1;
/** Tên ô, ví dụ "d3" (mục 1). */
export const squareName = (s: number) => 'abcdefghijkl'[colOf(s)] + (rowOf(s) + 1);

export const sideOf = (color: number): Side => (color === BLACK ? 'black' : 'white');
export const colorOf = (s: Side) => (s === 'black' ? BLACK : WHITE);
export const otherSide = (s: Side): Side => (s === 'black' ? 'white' : 'black');

/** 8 hướng trên mảng bàn. */
const DIRS = [-STRIDE - 1, -STRIDE, -STRIDE + 1, -1, 1, STRIDE - 1, STRIDE, STRIDE + 1];

/**
 * Giá trị vị trí của một ô (AI, mục 5) theo khoảng cách tới hai mép gần nhất, từ 3 trở lên thì như nhau: góc
 * rất tốt, ô C và ô X kề góc trống thì xấu.
 */
const INSET_WEIGHTS = [
  [100, -20, 10, 5],
  [-20, -50, -2, -2],
  [10, -2, 1, 1],
  [5, -2, 1, 0],
];

/** Phần phụ thuộc cỡ bàn, tính sẵn một lần cho mỗi cỡ. */
interface Geometry {
  n: number;
  /** Các ô của bàn, theo hàng từ trên xuống. */
  squares: number[];
  /** Giá trị vị trí của từng ô. */
  weights: Int32Array;
  /** Mỗi góc kèm 3 ô kề (ô C, ô C, ô X): góc đã có quân thì các ô kề không còn bị trừ điểm. */
  corners: number[][];
  /** Từ mỗi góc, 2 hướng dọc theo mép bàn. */
  edgeRuns: number[][];
}

function buildGeometry(n: number): Geometry {
  const m = n - 1;
  const squares: number[] = [];
  const weights = new Int32Array(CELLS);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const s = sq(r, c);
      squares.push(s);
      weights[s] = INSET_WEIGHTS[Math.min(r, m - r, 3)][Math.min(c, m - c, 3)];
    }
  }
  return {
    n,
    squares,
    weights,
    corners: [
      [sq(0, 0), sq(0, 1), sq(1, 0), sq(1, 1)],
      [sq(0, m), sq(0, m - 1), sq(1, m), sq(1, m - 1)],
      [sq(m, 0), sq(m, 1), sq(m - 1, 0), sq(m - 1, 1)],
      [sq(m, m), sq(m, m - 1), sq(m - 1, m), sq(m - 1, m - 1)],
    ],
    edgeRuns: [
      [sq(0, 0), 1, STRIDE],
      [sq(0, m), -1, STRIDE],
      [sq(m, 0), 1, -STRIDE],
      [sq(m, m), -1, -STRIDE],
    ],
  };
}
const GEO_8 = buildGeometry(8);
const GEO_10 = buildGeometry(10);
const GEO_12 = buildGeometry(12);
const geometryOf = (n: BoardSize) => (n === 8 ? GEO_8 : n === 10 ? GEO_10 : GEO_12);

/** Các ô của bàn cạnh `n`, theo hàng từ trên xuống. */
export const squaresOf = (n: BoardSize): number[] => geometryOf(n).squares;

// Khóa Zobrist (32 bit) cho bảng chuyển vị.
let seed = 0x3c6ef372;
function rand32() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed >>> 0;
}
const Z_SQ = new Uint32Array(3 * CELLS).map(() => rand32());
const Z_SIDE = rand32();

/** Thế đầu (mục 1): 4 quân giữa bàn, trái trên và phải dưới trắng, hai ô kia đen. */
export function initialBoard(n: BoardSize): Int8Array {
  const b = new Int8Array(CELLS).fill(WALL);
  for (const s of squaresOf(n)) b[s] = EMPTY;
  const h = n / 2;
  b[sq(h - 1, h - 1)] = WHITE;
  b[sq(h - 1, h)] = BLACK;
  b[sq(h, h - 1)] = BLACK;
  b[sq(h, h)] = WHITE;
  return b;
}

function hashOf(b: Int8Array, side: number): number {
  let h = side === WHITE ? Z_SIDE : 0;
  for (let s = 0; s < CELLS; s++) if (b[s] === BLACK || b[s] === WHITE) h ^= Z_SQ[b[s] * CELLS + s];
  return h >>> 0;
}

/** Nước bỏ lượt (chỉ dùng trong lúc tìm và perft). */
export const PASS = 0;

interface Undo {
  move: number;
  /** Số quân bị lật (nằm ở cuối `flipped`). */
  n: number;
  /** Bên đi nước này, và khóa trước nước này. */
  side: number;
  hash: number;
  /** Sau nước này đối phương không có nước nên bỏ lượt (chỉ khi đi bằng `play`). */
  passed: boolean;
}

/** Vì sao không đặt được vào một ô (mục 4): đã có quân, không kẹp được quân nào, hoặc không cạnh quân nào. */
export type Blocked = 'occupied' | 'noFlip' | 'noNeighbor';

/** Thế cờ. Thay đổi tại chỗ bằng make / unmake. */
export class Position {
  cfg: LatConfig;
  g: Geometry;
  b: Int8Array;
  /** Màu tới lượt. */
  side: number;
  /** Số quân mỗi màu: counts[BLACK], counts[WHITE]. */
  counts: number[];
  hash: number;
  stack: Undo[];
  /** Các ô đã bị lật, theo thứ tự các nước. */
  flipped: number[];

  constructor(cfg: LatConfig = STANDARD, b: Int8Array = initialBoard(cfg.size), side: number = BLACK) {
    this.cfg = cfg;
    this.g = geometryOf(cfg.size);
    this.b = b;
    this.side = side;
    this.counts = [0, 0, 0];
    for (const s of this.g.squares) if (b[s] === BLACK || b[s] === WHITE) this.counts[b[s]]++;
    this.hash = hashOf(b, side);
    this.stack = [];
    this.flipped = [];
  }

  clone(): Position {
    const p = new Position(this.cfg, this.b.slice(), this.side);
    p.stack = this.stack.slice();
    p.flipped = this.flipped.slice();
    return p;
  }

  /** Màu `color` đặt vào ô trống `s` thì có lật được quân không (kẹp được ít nhất một dãy). */
  canFlip(s: number, color: number): boolean {
    const b = this.b;
    if (b[s] !== EMPTY) return false;
    const opp = 3 - color;
    for (const d of DIRS) {
      let t = s + d;
      if (b[t] !== opp) continue;
      t += d;
      while (b[t] === opp) t += d;
      if (b[t] === color) return true;
    }
    return false;
  }

  /** Ô trống `s` có nằm cạnh (cả chéo) một quân bất kỳ không. */
  hasNeighbor(s: number): boolean {
    const b = this.b;
    if (b[s] !== EMPTY) return false;
    for (const d of DIRS) if (b[s + d] === BLACK || b[s + d] === WHITE) return true;
    return false;
  }

  /** Màu `color` đặt được vào ô `s` không, theo luật của ván (mục 2). */
  canPlay(s: number, color: number): boolean {
    return this.cfg.free ? this.hasNeighbor(s) : this.canFlip(s, color);
  }

  /** Lý do bên tới lượt không đặt được vào ô `s`, hoặc null nếu đặt được. */
  blocked(s: number): Blocked | null {
    if (this.b[s] !== EMPTY) return 'occupied';
    if (this.canPlay(s, this.side)) return null;
    return this.cfg.free ? 'noNeighbor' : 'noFlip';
  }

  /** Các ô đặt được của màu `color` (mặc định bên tới lượt). */
  generate(out: number[] = [], color: number = this.side): number[] {
    for (const s of this.g.squares) if (this.canPlay(s, color)) out.push(s);
    return out;
  }

  /** Số ô mà màu `color` đặt vào thì lật được quân (luật chuẩn: cũng là số ô đặt được). */
  mobility(color: number): number {
    let n = 0;
    for (const s of this.g.squares) if (this.canFlip(s, color)) n++;
    return n;
  }

  hasMoves(color: number): boolean {
    for (const s of this.g.squares) if (this.canPlay(s, color)) return true;
    return false;
  }

  /** Đặt quân vào `s` (phải hợp lệ) và lật quân bị kẹp (nếu có) ở mọi hướng; lượt chuyển cho đối phương. */
  makeRaw(s: number): void {
    const b = this.b;
    const me = this.side;
    const opp = 3 - me;
    let h = this.hash ^ Z_SQ[me * CELLS + s];
    let n = 0;
    for (const d of DIRS) {
      let t = s + d;
      while (b[t] === opp) t += d;
      if (b[t] !== me || t === s + d) continue;
      for (let u = s + d; u !== t; u += d) {
        b[u] = me;
        h ^= Z_SQ[opp * CELLS + u] ^ Z_SQ[me * CELLS + u];
        this.flipped.push(u);
        n++;
      }
    }
    b[s] = me;
    this.counts[me] += n + 1;
    this.counts[opp] -= n;
    this.stack.push({ move: s, n, side: me, hash: this.hash, passed: false });
    this.side = opp;
    this.hash = (h ^ Z_SIDE) >>> 0;
  }

  /** Bỏ lượt (trong lúc tìm). */
  makePass(): void {
    this.stack.push({ move: PASS, n: 0, side: this.side, hash: this.hash, passed: false });
    this.side = 3 - this.side;
    this.hash = (this.hash ^ Z_SIDE) >>> 0;
  }

  unmake(): void {
    const u = this.stack.pop();
    if (!u) return;
    const b = this.b;
    const me = u.side;
    const opp = 3 - me;
    if (u.move !== PASS) {
      for (let k = 0; k < u.n; k++) b[this.flipped.pop()!] = opp;
      b[u.move] = EMPTY;
      this.counts[me] -= u.n + 1;
      this.counts[opp] += u.n;
    }
    this.side = me;
    this.hash = u.hash;
  }

  /**
   * Đi một nước trong ván: đặt quân, rồi nếu đối phương không có nước mà mình còn nước thì đối
   * phương bỏ lượt (bắt buộc, mục 2), lượt quay lại mình. Đặt tự do thì không bao giờ phải bỏ lượt: còn ô
   * trống là cả hai bên đều đặt được.
   */
  play(s: number): void {
    // Nước sai làm hỏng thế cờ mà không báo gì (đếm quân lệch bàn), nên chặn ngay.
    if (!this.canPlay(s, this.side)) throw new Error(`Cờ lật: ô ${s} không đặt được`);
    this.makeRaw(s);
    const opp = this.side;
    if (!this.hasMoves(opp) && this.hasMoves(3 - opp)) {
      this.side = 3 - opp;
      this.hash = (this.hash ^ Z_SIDE) >>> 0;
      this.stack[this.stack.length - 1].passed = true;
    }
  }

  /** Nước vừa đặt (đi bằng `play`), hoặc null. */
  last(): { move: number; side: number; flips: number[]; passed: boolean } | null {
    const u = this.stack[this.stack.length - 1];
    if (!u) return null;
    return { move: u.move, side: u.side, flips: this.flipped.slice(this.flipped.length - u.n), passed: u.passed };
  }

  /** Số ô trống. */
  empties(): number {
    return this.g.squares.length - this.counts[BLACK] - this.counts[WHITE];
  }
}

/** Dựng thế cờ từ thế đầu và danh sách ô đã đặt (bỏ lượt tự động, để truyền sang luồng AI). */
export function positionFromMoves(cfg: LatConfig, moves: number[]): Position {
  const p = new Position(cfg);
  for (const m of moves) p.play(m);
  return p;
}

export type LatResult =
  | { kind: 'win'; winner: Side; counts: [number, number] }
  | { kind: 'draw'; reason: 'equal'; counts: [number, number] };

/** Kết quả ván (mục 3): cả hai bên hết nước thì đếm quân. `counts`: [đen, trắng]. */
export function resultOf(p: Position): LatResult | null {
  if (p.hasMoves(p.side) || p.hasMoves(3 - p.side)) return null;
  const counts: [number, number] = [p.counts[BLACK], p.counts[WHITE]];
  if (counts[0] === counts[1]) return { kind: 'draw', reason: 'equal', counts };
  return { kind: 'win', winner: counts[0] > counts[1] ? 'black' : 'white', counts };
}

/** Đếm số thế cờ ở độ sâu `depth` (tính cả nước bỏ lượt), để kiểm tra luật sinh nước. */
export function perft(p: Position, depth: number): number {
  if (depth === 0) return 1;
  const moves = p.generate();
  if (!moves.length) {
    if (!p.hasMoves(3 - p.side)) return 1;
    p.makePass();
    const n = perft(p, depth - 1);
    p.unmake();
    return n;
  }
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) {
    p.makeRaw(m);
    n += perft(p, depth - 1);
    p.unmake();
  }
  return n;
}

// ───────────────────────────── AI (mục 5) ─────────────────────────────

const WIN = 100_000;
const INF = 1_000_000;
/** Bảng chuyển vị (chỉ để sắp thứ tự nước đi): 2^16 ô, đánh chỉ số bằng khóa Zobrist. */
const TT_BITS = 16;
const TT_MASK = (1 << TT_BITS) - 1;

/** Điểm khi ván kết thúc: thắng/thua rất lớn, thắng đậm hơn thì tốt hơn (theo góc nhìn bên tới lượt). */
function finalScore(p: Position): number {
  const diff = p.counts[p.side] - p.counts[3 - p.side];
  if (diff > 0) return WIN + diff;
  if (diff < 0) return -WIN + diff;
  return 0;
}

/**
 * Số quân màu `color` nằm liền nhau dọc mép bàn bắt đầu từ các góc của màu đó (không thể bị lật lại).
 * Mỗi quân chỉ đếm một lần: mép kín cả hàng thì hai góc chia đôi các ô giữa.
 */
function stableEdges(p: Position, color: number): number {
  const b = p.b;
  const m = p.g.n - 1;
  let n = 0;
  for (const [corner, d1, d2] of p.g.edgeRuns) {
    if (b[corner] !== color) continue;
    n++;
    for (const d of [d1, d2]) {
      let k = 0;
      for (let s = corner + d; k < m && b[s] === color; s += d) k++;
      // k = m: chạy tới tận góc bên kia (cũng của màu này và tự đếm), mép kín.
      n += k === m ? (m - 1) / 2 : k;
    }
  }
  return n;
}

/**
 * Điểm thế cờ theo góc nhìn bên tới lượt (mục 5): giá trị vị trí các ô, độ cơ động (số ô lật được quân),
 * quân ổn định ở mép bàn. `simple`: chỉ đếm quân (AI Dễ).
 */
export function evaluate(p: Position, simple = false): number {
  const b = p.b;
  const me = p.side;
  const opp = 3 - me;
  const mobMe = p.mobility(me);
  const mobOpp = p.mobility(opp);
  // Hết ván: luật chuẩn là không bên nào lật được quân nữa, đặt tự do là kín bàn.
  if (p.cfg.free ? p.empties() === 0 : mobMe === 0 && mobOpp === 0) return finalScore(p);
  if (simple) return (p.counts[me] - p.counts[opp]) * 10;
  const w = p.g.weights;
  let pos = 0;
  for (const s of p.g.squares) {
    if (b[s] === me) pos += w[s];
    else if (b[s] === opp) pos -= w[s];
  }
  for (const [corner, c1, c2, x] of p.g.corners) {
    if (b[corner] === EMPTY) continue;
    // Góc đã có quân: bỏ phần bị trừ của các ô kề góc.
    for (const s of [c1, c2, x]) {
      if (b[s] === me) pos -= w[s];
      else if (b[s] === opp) pos += w[s];
    }
  }
  const stable = stableEdges(p, me) - stableEdges(p, opp);
  return pos + (mobMe - mobOpp) * 8 + stable * 12;
}

class Searcher {
  nodes = 0;
  stopped = false;
  deadline = 0;
  simple = false;
  ttKey = new Uint32Array(1 << TT_BITS);
  ttMove = new Int32Array(1 << TT_BITS);
  history = new Int32Array(CELLS);
  p: Position;

  constructor(p: Position) {
    this.p = p;
  }

  timeUp(): boolean {
    if ((++this.nodes & 511) === 0 && Date.now() > this.deadline) this.stopped = true;
    return this.stopped;
  }

  /** Xếp nước: nước trong bảng chuyển vị, rồi theo giá trị ô và lịch sử cắt tỉa. */
  order(moves: number[], first: number): void {
    const w = this.p.g.weights;
    const scored = moves.map((m) => [m === first ? 1e9 : w[m] * 1000 + this.history[m], m]);
    scored.sort((x, y) => y[0] - x[0]);
    for (let i = 0; i < moves.length; i++) moves[i] = scored[i][1];
  }

  search(depth: number, alpha: number, beta: number): number {
    if (this.timeUp()) return 0;
    const p = this.p;
    if (depth <= 0) return evaluate(p, this.simple);
    const moves = p.generate();
    if (!moves.length) {
      if (!p.hasMoves(3 - p.side)) return finalScore(p);
      // Bỏ lượt bắt buộc: không tính vào độ sâu (sau khi bỏ lượt đối phương chắc chắn có nước).
      p.makePass();
      const v = -this.search(depth, -beta, -alpha);
      p.unmake();
      return v;
    }
    const slot = p.hash & TT_MASK;
    this.order(moves, this.ttKey[slot] === p.hash ? this.ttMove[slot] : -1);
    let best = -INF;
    let bestMove = moves[0];
    for (const m of moves) {
      p.makeRaw(m);
      const v = -this.search(depth - 1, -beta, -alpha);
      p.unmake();
      if (this.stopped) return 0;
      if (v > best) {
        best = v;
        bestMove = m;
      }
      if (v > alpha) alpha = v;
      if (alpha >= beta) {
        this.history[m] += depth * depth;
        break;
      }
    }
    this.ttKey[slot] = p.hash;
    this.ttMove[slot] = bestMove;
    return best;
  }

  /** Tìm sâu dần đến khi hết giờ, hoặc đến cuối ván (tàn cuộc). `noise`: nhiễu cộng vào điểm từng nước gốc. */
  root(maxDepth: number, timeMs: number, noise: number, rng: Rng): { move: number; score: number; depth: number } {
    const p = this.p;
    this.deadline = Date.now() + timeMs;
    const moves = p.generate();
    if (!moves.length) return { move: -1, score: 0, depth: 0 };
    const jitter = new Map(moves.map((m) => [m, noise ? (rng() * 2 - 1) * noise : 0]));
    // Còn E ô trống thì tìm sâu E là tới cuối ván: kết quả chính xác, không cần tìm sâu hơn.
    const limit = Math.min(maxDepth, p.empties());
    let best = moves[0];
    let bestScore = -INF;
    let reached = 0;
    for (let depth = 1; depth <= limit; depth++) {
      this.order(moves, best);
      let alpha = -INF;
      let iterBest = best;
      let iterScore = -INF;
      let complete = true;
      for (const m of moves) {
        p.makeRaw(m);
        // `alpha` đã cộng nhiễu của nước tốt nhất: trừ nhiễu của nước này thì vẫn cắt tỉa được mà không sai.
        const j = jitter.get(m)!;
        const v = -this.search(depth - 1, -INF, -(alpha - j)) + j;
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
      if (complete || (iterScore > -INF && iterBest !== best)) {
        best = iterBest;
        bestScore = iterScore;
      }
      if (complete) reached = depth;
      if (!complete) break;
    }
    return { move: best, score: bestScore, depth: reached };
  }
}

/**
 * `freeDepth`: độ sâu khi đặt tự do. Kiểu này mỗi lượt có gấp vài lần số nước, Khó không nghĩ sâu bằng luật
 * chuẩn được, nên Vừa cũng phải nghĩ nông hơn thì hai mức mới khác nhau.
 */
const LEVELS: Record<Difficulty, { depth: number; freeDepth: number; timeMs: number; noise: number; simple: boolean }> = {
  easy: { depth: 1, freeDepth: 1, timeMs: 300, noise: 15, simple: true },
  medium: { depth: 4, freeDepth: 2, timeMs: 800, noise: 6, simple: false },
  hard: { depth: 60, freeDepth: 60, timeMs: 1500, noise: 0, simple: false },
};

/** Thời gian nghĩ tối đa (ms) ở mỗi độ khó; khi bấm giờ, máy nghĩ không lâu hơn mức này. */
export function thinkTimeLimit(difficulty: Difficulty): number {
  return LEVELS[difficulty].timeMs;
}

/** Chọn ô đặt cho bên tới lượt. Trả về -1 nếu bên tới lượt không có nước. Không làm thay đổi `p`. */
export function chooseMove(p: Position, difficulty: Difficulty, rng: Rng = Math.random, timeMs?: number): number {
  const level = LEVELS[difficulty];
  const s = new Searcher(p.clone());
  s.simple = level.simple;
  return s.root(p.cfg.free ? level.freeDepth : level.depth, timeMs ?? level.timeMs, level.noise, rng).move;
}

/**
 * Điểm thế cờ theo góc nhìn bên tới lượt (tìm nông), để máy quyết định nhận hòa. Ngưỡng nhận hòa chung
 * (50) ứng với khoảng nửa giá trị một góc.
 */
export function evaluateForSideToMove(p: Position): number {
  if (!p.hasMoves(p.side)) {
    const q = p.clone();
    if (!q.hasMoves(3 - q.side)) return finalScore(q);
    q.makePass();
    return -new Searcher(q).root(3, 400, 0, Math.random).score;
  }
  return new Searcher(p.clone()).root(3, 400, 0, Math.random).score;
}

/** Phân tích để đo/kiểm tra (test, benchmark): nước tốt nhất, điểm, độ sâu đạt được, số nút đã duyệt. */
export function analyse(p: Position, timeMs: number, maxDepth = 60) {
  const s = new Searcher(p.clone());
  const r = s.root(maxDepth, timeMs, 0, Math.random);
  return { move: r.move, score: r.score, depth: r.depth, nodes: s.nodes };
}
