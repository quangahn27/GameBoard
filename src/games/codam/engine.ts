'worklet';
// Cờ đam (luật quốc tế FMJD, bàn 10×10 hoặc 8×8): luật (sinh nước, bắt buộc ăn nhiều nhất, Vua bay,
// phong Vua, hòa) + AI. Xem docs/luat-co-dam.md.
// Code thuần, không phụ thuộc React. File có chỉ thị 'worklet' (chạy được ở luồng AI): hàm/hằng cấp
// module phải khai báo trước khi dùng (tests/worklet-order.test.ts).

/** Trắng đi trước, ở dưới (y = 0 là hàng đáy của Trắng). */
export type Side = 'white' | 'black';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Rng = () => number;
export type BoardSize = 8 | 10;

/** Giá trị một ô: 0 trống; bit 1 quân thường, bit 2 Vua; bit 4 là quân đen. */
export const EMPTY = 0;
export const W_MAN = 1;
export const W_KING = 2;
export const B_MAN = 5;
export const B_KING = 6;
/** Màu: 0 trắng, 1 đen. */
export const WHITE = 0;
export const BLACK = 1;

export const colorOfPiece = (v: number) => (v & 4 ? BLACK : WHITE);
export const isKing = (v: number) => (v & 3) === 2;
export const sideOf = (color: number): Side => (color === WHITE ? 'white' : 'black');
export const colorOf = (s: Side) => (s === 'white' ? WHITE : BLACK);
export const otherSide = (s: Side): Side => (s === 'white' ? 'black' : 'white');

/** 4 hướng chéo: 0, 1 tiến của Trắng (y tăng); 2, 3 tiến của Đen (y giảm). */
const DX = [1, -1, 1, -1];
const DY = [1, 1, -1, -1];

interface Geometry {
  n: number;
  /** Các ô tối ((x + y) chẵn), theo thứ tự chỉ số. */
  squares: number[];
  /** next[d * n * n + s]: ô kế tiếp theo hướng d, hoặc -1 nếu ra ngoài bàn. */
  next: Int16Array;
  /** Số hàng quân mỗi bên lúc đầu ván. */
  rows: number;
}

function buildGeometry(n: number): Geometry {
  const squares: number[] = [];
  const next = new Int16Array(4 * n * n).fill(-1);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if ((x + y) % 2 !== 0) continue;
      const s = y * n + x;
      squares.push(s);
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d];
        const ny = y + DY[d];
        if (nx >= 0 && nx < n && ny >= 0 && ny < n) next[d * n * n + s] = ny * n + nx;
      }
    }
  }
  return { n, squares, next, rows: n === 10 ? 4 : 3 };
}
const GEO_8 = buildGeometry(8);
const GEO_10 = buildGeometry(10);
const geometryOf = (n: number) => (n === 8 ? GEO_8 : GEO_10);

/** Số hiệu ô theo ký hiệu FMJD: ô tối đánh số từ 1, bắt đầu từ góc trên bên trái (phía Đen). */
export function squareNumber(n: number, s: number): number {
  const x = s % n;
  const y = (s / n) | 0;
  return (n - 1 - y) * (n / 2) + ((x / 2) | 0) + 1;
}

/** Ô có số hiệu FMJD `num`. */
export function squareOf(n: number, num: number): number {
  const r = ((num - 1) / (n / 2)) | 0;
  const y = n - 1 - r;
  const k = (num - 1) % (n / 2);
  const x = 2 * k + (y % 2 === 0 ? 0 : 1);
  return y * n + x;
}

// Khóa Zobrist (32 bit) để nhận diện thế cờ lặp lại và đánh chỉ số bảng chuyển vị.
let seed = 0x5bd1e995;
function rand32() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed >>> 0;
}
/** Khóa theo (giá trị quân 0..7, ô 0..99). */
const Z_PIECE = new Uint32Array(8 * 100).map(() => rand32());
const Z_SIDE = rand32();

/** Nước đi. Nước thường: `path = [to]`, `caps = []`. Nước ăn: các ô đáp lần lượt và các ô quân bị ăn. */
export interface Move {
  from: number;
  to: number;
  path: number[];
  caps: number[];
}

export function initialBoard(n: number): Int8Array {
  const g = geometryOf(n);
  const b = new Int8Array(n * n);
  for (const s of g.squares) {
    const y = (s / n) | 0;
    if (y < g.rows) b[s] = W_MAN;
    else if (y >= n - g.rows) b[s] = B_MAN;
  }
  return b;
}

function hashOf(b: Int8Array, side: number): number {
  let h = side === BLACK ? Z_SIDE : 0;
  for (let s = 0; s < b.length; s++) if (b[s]) h ^= Z_PIECE[b[s] * 100 + s];
  return h >>> 0;
}

/** Chỉ số trong `counts`: [Trắng thường, Trắng Vua, Đen thường, Đen Vua]. */
const countIndex = (v: number) => colorOfPiece(v) * 2 + (isKing(v) ? 1 : 0);

/**
 * Tàn cuộc một bên chỉ còn 1 Vua (mục 4): số nước (tính cả hai bên) tối đa trước khi xử hòa. 3 Vua, 2 Vua
 * + 1 quân, 1 Vua + 2 quân đấu 1 Vua: 32 (16 nước mỗi bên). 2 Vua, 1 Vua + 1 quân, 1 Vua đấu 1 Vua: 10
 * (5 nước mỗi bên). Các thế khác: 0 (không áp dụng).
 */
export function endgameLimit(c: number[]): number {
  let m: number;
  let k: number;
  if (c[2] === 0 && c[3] === 1) {
    m = c[0];
    k = c[1];
  } else if (c[0] === 0 && c[1] === 1) {
    m = c[2];
    k = c[3];
  } else return 0;
  if (k === 0) return 0;
  if (m + k === 3) return 32;
  if (m + k <= 2) return 10;
  return 0;
}

/** Số nước liên tiếp (cả hai bên) chỉ đi Vua, không ăn quân thì hòa: 25 nước mỗi bên. */
export const KING_MOVES_LIMIT = 50;

interface Undo {
  move: Move;
  piece: number;
  capVals: number[];
  hash: number;
  kingQuiet: number;
  egSig: number;
  egCount: number;
}

/** Thế cờ. Thay đổi tại chỗ bằng make / unmake. */
export class Position {
  n: number;
  b: Int8Array;
  /** Màu tới lượt (WHITE / BLACK). */
  side: number;
  /** [Trắng thường, Trắng Vua, Đen thường, Đen Vua]. */
  counts: number[];
  hash: number;
  /** Khóa của mọi thế cờ từ đầu ván, gồm cả thế hiện tại (để xét lặp). */
  hist: number[];
  stack: Undo[];
  /** Số nước liên tiếp gần nhất chỉ đi Vua, không ăn quân (mục 4). */
  kingQuiet: number;
  /** Lực lượng hai bên (để đếm nước trong tàn cuộc) và số nước đã đi với lực lượng đó. */
  egSig: number;
  egCount: number;
  private g: Geometry;

  constructor(n: number = 10, b: Int8Array = initialBoard(n), side: number = WHITE) {
    this.n = n;
    this.g = geometryOf(n);
    this.b = b;
    this.side = side;
    this.counts = [0, 0, 0, 0];
    for (let s = 0; s < b.length; s++) if (b[s]) this.counts[countIndex(b[s])]++;
    this.hash = hashOf(b, side);
    this.hist = [this.hash];
    this.stack = [];
    this.kingQuiet = 0;
    this.egSig = this.signature();
    this.egCount = 0;
  }

  clone(): Position {
    const p = new Position(this.n, this.b.slice(), this.side);
    p.hist = this.hist.slice();
    p.stack = this.stack.slice();
    p.kingQuiet = this.kingQuiet;
    p.egSig = this.egSig;
    p.egCount = this.egCount;
    return p;
  }

  signature(): number {
    const c = this.counts;
    return c[0] + c[1] * 32 + c[2] * 1024 + c[3] * 32768;
  }

  /** Số quân (thường + Vua) của màu `color`. */
  pieces(color: number): number {
    return this.counts[color * 2] + this.counts[color * 2 + 1];
  }

  /** Hàng (y) phong Vua của màu `color`. */
  lastRow(color: number): number {
    return color === WHITE ? this.n - 1 : 0;
  }

  private step(s: number, d: number): number {
    return this.g.next[d * this.n * this.n + s];
  }

  /** Tìm mọi chuỗi ăn từ ô `at` (quân đi đã được nhấc khỏi ô xuất phát). Quân bị ăn vẫn chặn đường. */
  private jumps(from: number, at: number, king: boolean, opp: number, path: number[], caps: number[], out: Move[]): void {
    const b = this.b;
    let extended = false;
    for (let d = 0; d < 4; d++) {
      let t = this.step(at, d);
      if (king) while (t >= 0 && b[t] === EMPTY) t = this.step(t, d);
      if (t < 0 || b[t] === EMPTY || colorOfPiece(b[t]) !== opp || caps.includes(t)) continue;
      let l = this.step(t, d);
      while (l >= 0 && b[l] === EMPTY) {
        extended = true;
        path.push(l);
        caps.push(t);
        this.jumps(from, l, king, opp, path, caps, out);
        path.pop();
        caps.pop();
        if (!king) break;
        l = this.step(l, d);
      }
    }
    if (!extended && caps.length) out.push({ from, to: at, path: path.slice(), caps: caps.slice() });
  }

  /** Các nước ăn của bên tới lượt, đã lọc theo luật ăn nhiều nhất và bỏ nước trùng (mục 3.4). */
  captures(): Move[] {
    const b = this.b;
    const me = this.side;
    const all: Move[] = [];
    for (const s of this.g.squares) {
      const v = b[s];
      if (!v || colorOfPiece(v) !== me) continue;
      b[s] = EMPTY;
      this.jumps(s, s, isKing(v), 1 - me, [], [], all);
      b[s] = v;
    }
    if (!all.length) return all;
    let max = 0;
    for (const m of all) if (m.caps.length > max) max = m.caps.length;
    const seen = new Set<string>();
    const out: Move[] = [];
    for (const m of all) {
      if (m.caps.length !== max) continue;
      const key = `${m.from}:${m.to}:${m.caps.slice().sort((x, y) => x - y).join(',')}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(m);
    }
    return out;
  }

  /** Các nước không ăn quân của bên tới lượt. */
  quietMoves(): Move[] {
    const b = this.b;
    const me = this.side;
    const out: Move[] = [];
    for (const s of this.g.squares) {
      const v = b[s];
      if (!v || colorOfPiece(v) !== me) continue;
      if (isKing(v)) {
        for (let d = 0; d < 4; d++) {
          for (let t = this.step(s, d); t >= 0 && b[t] === EMPTY; t = this.step(t, d)) {
            out.push({ from: s, to: t, path: [t], caps: [] });
          }
        }
      } else {
        for (const d of me === WHITE ? [0, 1] : [2, 3]) {
          const t = this.step(s, d);
          if (t >= 0 && b[t] === EMPTY) out.push({ from: s, to: t, path: [t], caps: [] });
        }
      }
    }
    return out;
  }

  /** Mọi nước hợp lệ: có thể ăn thì chỉ các nước ăn nhiều quân nhất. */
  generate(): Move[] {
    const caps = this.captures();
    return caps.length ? caps : this.quietMoves();
  }

  /** Đi nước `m` (phải hợp lệ). */
  make(m: Move): void {
    const b = this.b;
    const v = b[m.from];
    let h = this.hash ^ Z_PIECE[v * 100 + m.from];
    b[m.from] = EMPTY;
    const capVals: number[] = [];
    for (const c of m.caps) {
      const cv = b[c];
      capVals.push(cv);
      h ^= Z_PIECE[cv * 100 + c];
      b[c] = EMPTY;
      this.counts[countIndex(cv)]--;
    }
    const color = colorOfPiece(v);
    let nv = v;
    if (!isKing(v) && ((m.to / this.n) | 0) === this.lastRow(color)) {
      // Phong Vua: chỉ khi kết thúc nước đi ở hàng cuối (mục 3.5).
      nv = color === WHITE ? W_KING : B_KING;
      this.counts[countIndex(v)]--;
      this.counts[countIndex(nv)]++;
    }
    b[m.to] = nv;
    h ^= Z_PIECE[nv * 100 + m.to];
    this.stack.push({
      move: m,
      piece: v,
      capVals,
      hash: this.hash,
      kingQuiet: this.kingQuiet,
      egSig: this.egSig,
      egCount: this.egCount,
    });
    this.kingQuiet = isKing(v) && !m.caps.length ? this.kingQuiet + 1 : 0;
    const sig = this.signature();
    if (sig !== this.egSig) {
      this.egSig = sig;
      this.egCount = 0;
    } else this.egCount++;
    this.side = 1 - this.side;
    this.hash = (h ^ Z_SIDE) >>> 0;
    this.hist.push(this.hash);
  }

  unmake(): void {
    const u = this.stack.pop();
    if (!u) return;
    const b = this.b;
    const m = u.move;
    const nv = b[m.to];
    if (nv !== u.piece) {
      this.counts[countIndex(nv)]--;
      this.counts[countIndex(u.piece)]++;
    }
    b[m.to] = EMPTY;
    b[m.from] = u.piece;
    m.caps.forEach((c, i) => {
      b[c] = u.capVals[i];
      this.counts[countIndex(u.capVals[i])]++;
    });
    this.side = 1 - this.side;
    this.hash = u.hash;
    this.kingQuiet = u.kingQuiet;
    this.egSig = u.egSig;
    this.egCount = u.egCount;
    this.hist.pop();
  }

  /** Số lần thế hiện tại (cùng bên đi) đã xuất hiện trong ván, kể cả lần này. */
  repetitions(): number {
    let k = 0;
    for (const h of this.hist) if (h === this.hash) k++;
    return k;
  }
}

/** Dựng thế cờ từ thế ban đầu và danh sách nước đi (để truyền sang luồng AI). */
export function positionFromMoves(n: number, moves: Move[]): Position {
  const p = new Position(n);
  for (const m of moves) p.make(m);
  return p;
}

export const sameMove = (a: Move, b: Move) =>
  a.from === b.from && a.to === b.to && a.path.length === b.path.length && a.path.every((s, i) => s === b.path[i]);

/**
 * Ký hiệu nước theo số hiệu ô FMJD, ví dụ "32-28", "19x30". `legal`: các nước hợp lệ ở thế trước nước
 * này; nếu có nước ăn khác cùng ô đi và ô đến thì ghi đủ các ô đáp để phân biệt, ví dụ "26x37x48x30".
 */
export function notation(n: number, m: Move, legal?: readonly Move[]): string {
  const num = (s: number) => squareNumber(n, s);
  if (!m.caps.length) return `${num(m.from)}-${num(m.to)}`;
  const ambiguous = legal ? legal.some((x) => x.from === m.from && x.to === m.to && !sameMove(x, m)) : false;
  return [m.from, ...(ambiguous ? m.path : [m.to])].map(num).join('x');
}

export type DamResult =
  | { kind: 'win'; winner: Side; reason: 'no-pieces' | 'blocked' }
  | { kind: 'draw'; reason: 'repetition' | 'kings' | 'endgame' };

/** Kết quả ván ở thế hiện tại (mục 4), null nếu ván chưa xong. */
export function resultOf(p: Position): DamResult | null {
  if (!p.generate().length) {
    return { kind: 'win', winner: sideOf(1 - p.side), reason: p.pieces(p.side) === 0 ? 'no-pieces' : 'blocked' };
  }
  if (p.repetitions() >= 3) return { kind: 'draw', reason: 'repetition' };
  if (p.kingQuiet >= KING_MOVES_LIMIT) return { kind: 'draw', reason: 'kings' };
  const limit = endgameLimit(p.counts);
  if (limit && p.egCount >= limit) return { kind: 'draw', reason: 'endgame' };
  return null;
}

/** Đếm số thế cờ ở độ sâu `depth`, để kiểm tra luật sinh nước. */
export function perft(p: Position, depth: number): number {
  const moves = p.generate();
  if (depth === 1) return moves.length;
  let k = 0;
  for (const m of moves) {
    p.make(m);
    k += perft(p, depth - 1);
    p.unmake();
  }
  return k;
}

// ───────────────────────────── AI (mục 6) ─────────────────────────────

const WIN = 100_000;
const INF = 1_000_000;
const MAX_PLY = 64;
/** Bảng chuyển vị (chỉ để sắp thứ tự nước đi): 2^15 ô, đánh chỉ số bằng khóa Zobrist. */
const TT_BITS = 15;
const TT_MASK = (1 << TT_BITS) - 1;
const MAN_VALUE = 100;
const KING_VALUE = 300;

/** Điểm thế cờ theo góc nhìn bên tới lượt: quân thường 100, Vua 300, tiến gần hàng phong, giữ hàng cuối, giữ giữa bàn. */
export function evaluate(p: Position): number {
  const n = p.n;
  const b = p.b;
  const me = p.side;
  let score = 0;
  // Còn nhiều quân thì giữ hàng cuối để chặn đối phương phong Vua.
  const guard = p.pieces(WHITE) + p.pieces(BLACK) > n;
  for (let s = 0; s < b.length; s++) {
    const v = b[s];
    if (!v) continue;
    const color = colorOfPiece(v);
    let val: number;
    if (isKing(v)) val = KING_VALUE;
    else {
      const y = (s / n) | 0;
      const x = s % n;
      const adv = color === WHITE ? y : n - 1 - y;
      val = MAN_VALUE + adv * adv * 0.6 + (x >= 2 && x <= n - 3 ? 4 : 0);
      if (adv === 0 && guard) val += 8;
    }
    score += color === me ? val : -val;
  }
  return Math.round(score);
}

const moveKey = (m: Move) => m.from * 128 + m.to;

class Searcher {
  nodes = 0;
  stopped = false;
  deadline = 0;
  ttKey = new Uint32Array(1 << TT_BITS);
  ttMove = new Int32Array(1 << TT_BITS);
  history = new Int32Array(128 * 128);
  p: Position;

  constructor(p: Position) {
    this.p = p;
  }

  timeUp(): boolean {
    if ((++this.nodes & 511) === 0 && Date.now() > this.deadline) this.stopped = true;
    return this.stopped;
  }

  /** Thế hiện tại đã gặp kể từ nước không thể lùi lại gần nhất (đi quân thường / ăn): tính là hòa. */
  repeated(): boolean {
    const p = this.p;
    const h = p.hist;
    const last = h.length - 1;
    const stop = Math.max(0, last - p.kingQuiet);
    for (let i = last - 2; i >= stop; i -= 2) if (h[i] === p.hash) return true;
    return false;
  }

  order(moves: Move[], first: number): void {
    const p = this.p;
    const scored = moves.map((m) => {
      const k = moveKey(m);
      let s = k === first ? 1e9 : this.history[k];
      // Nước phong Vua lên trước.
      const v = p.b[m.from];
      if (!isKing(v) && ((m.to / p.n) | 0) === p.lastRow(colorOfPiece(v))) s += 1e6;
      return { m, s };
    });
    scored.sort((x, y) => y.s - x.s);
    for (let i = 0; i < moves.length; i++) moves[i] = scored[i].m;
  }

  search(depth: number, alpha: number, beta: number, ply: number): number {
    if (this.timeUp()) return 0;
    const p = this.p;
    // Hết nước đi thì thua, xét trước các luật hòa (cùng thứ tự với resultOf).
    const moves = p.generate();
    if (!moves.length) return -WIN + ply;
    if (ply > 0) {
      if (p.kingQuiet >= KING_MOVES_LIMIT || this.repeated()) return 0;
      const limit = endgameLimit(p.counts);
      if (limit && p.egCount >= limit) return 0;
    }
    // Hết độ sâu: chỉ tìm tiếp khi đang bắt buộc ăn (không đánh giá giữa chuỗi đổi quân).
    if ((depth <= 0 && !moves[0].caps.length) || ply >= MAX_PLY - 1) return evaluate(p);
    const slot = p.hash & TT_MASK;
    this.order(moves, this.ttKey[slot] === p.hash ? this.ttMove[slot] : -1);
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
        if (!m.caps.length) this.history[moveKey(m)] += depth * depth;
        break;
      }
    }
    this.ttKey[slot] = p.hash;
    this.ttMove[slot] = moveKey(bestMove);
    return best;
  }

  /** `scored`: cần điểm thế cờ (đánh giá hòa, phân tích), nên vẫn tìm khi chỉ có một nước đi. */
  root(
    maxDepth: number,
    timeMs: number,
    noise: number,
    rng: Rng,
    scored = false,
  ): { move: Move | null; score: number; depth: number } {
    const p = this.p;
    this.deadline = Date.now() + timeMs;
    const moves = p.generate();
    if (!moves.length) return { move: null, score: -WIN, depth: 0 };
    if (moves.length === 1 && !scored) return { move: moves[0], score: 0, depth: 0 };
    const jitter = moves.map(() => (noise ? (rng() * 2 - 1) * noise : 0));
    const idx = new Map(moves.map((m, i) => [m, i]));
    let best = moves[0];
    let bestScore = -INF;
    let reached = 0;
    for (let depth = 1; depth <= maxDepth; depth++) {
      this.order(moves, moveKey(best));
      // Giữ nước tốt nhất cũ lên đầu (có thể trùng khóa đi/đến với nước ăn khác).
      moves.splice(moves.indexOf(best), 1);
      moves.unshift(best);
      let alpha = -INF;
      let iterBest = best;
      let iterScore = -INF;
      let complete = true;
      for (const m of moves) {
        p.make(m);
        const a = noise ? -INF : alpha;
        const v = -this.search(depth - 1, -INF, -a, 1) + jitter[idx.get(m)!];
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
      if (!complete || Math.abs(bestScore) > WIN - 100) break;
    }
    return { move: best, score: bestScore, depth: reached };
  }
}

const LEVELS: Record<Difficulty, { depth: number; timeMs: number; noise: number }> = {
  easy: { depth: 2, timeMs: 300, noise: 150 },
  medium: { depth: 4, timeMs: 800, noise: 20 },
  hard: { depth: MAX_PLY / 2, timeMs: 1500, noise: 0 },
};

/** Thời gian nghĩ tối đa (ms) ở mỗi độ khó; khi bấm giờ, máy nghĩ không lâu hơn mức này. */
export function thinkTimeLimit(difficulty: Difficulty): number {
  return LEVELS[difficulty].timeMs;
}

/** Chọn nước cho bên tới lượt. Trả về null nếu không còn nước. Không làm thay đổi `p`. */
export function chooseMove(p: Position, difficulty: Difficulty, rng: Rng = Math.random, timeMs?: number): Move | null {
  const level = LEVELS[difficulty];
  return new Searcher(p.clone()).root(level.depth, timeMs ?? level.timeMs, level.noise, rng).move;
}

/** Điểm thế cờ theo góc nhìn bên tới lượt (tìm nông), để máy quyết định nhận hòa (50 = nửa quân thường). */
export function evaluateForSideToMove(p: Position): number {
  const r = new Searcher(p.clone()).root(4, 400, 0, Math.random, true);
  return r.depth > 0 ? r.score : evaluate(p);
}

/** Phân tích để đo/kiểm tra (test, benchmark): nước tốt nhất, điểm, độ sâu đạt được, số nút đã duyệt. */
export function analyse(p: Position, timeMs: number, maxDepth = MAX_PLY / 2) {
  const s = new Searcher(p.clone());
  const r = s.root(maxDepth, timeMs, 0, Math.random, true);
  return { move: r.move, score: r.score, depth: r.depth, nodes: s.nodes };
}
