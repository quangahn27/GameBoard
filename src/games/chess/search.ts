'worklet';
// AI cờ vua: bộ sinh nước nhanh (bàn 0x88) + tìm kiếm alpha-beta.
// Chỉ dùng cho AI. Luật và trạng thái ván dùng chess.js (xem rules.ts).
// Bộ sinh nước này được kiểm bằng perft và đối chiếu với chess.js (tests/chess.test.ts).

export type Difficulty = 'easy' | 'medium' | 'hard';
export type Rng = () => number;

export interface SimpleMove {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

// ───────────────────────────── Bàn cờ 0x88 ─────────────────────────────

const PAWN = 1;
const KNIGHT = 2;
const BISHOP = 3;
const ROOK = 4;
const QUEEN = 5;
const KING = 6;
const WHITE = 0;
const BLACK = 8;

const KNIGHT_DIRS = [33, 31, 18, 14, -33, -31, -18, -14];
const KING_DIRS = [1, -1, 16, -16, 15, 17, -15, -17];
const BISHOP_DIRS = [15, 17, -15, -17];
const ROOK_DIRS = [1, -1, 16, -16];

const FLAG_EP = 1;
const FLAG_CASTLE = 2;
const FLAG_DOUBLE = 4;

const moveFrom = (m: number) => m & 0x7f;
const moveTo = (m: number) => (m >> 7) & 0x7f;
const movePromo = (m: number) => (m >> 14) & 7;
const moveFlag = (m: number) => (m >> 17) & 7;
const encode = (from: number, to: number, promo = 0, flag = 0) =>
  from | (to << 7) | (promo << 14) | (flag << 17);

export function sqName(sq: number): string {
  return 'abcdefgh'[sq & 7] + String((sq >> 4) + 1);
}

export function sqIndex(name: string): number {
  return (name.charCodeAt(1) - 49) * 16 + (name.charCodeAt(0) - 97);
}

// Khóa Zobrist (32 bit) để nhận diện thế cờ lặp lại.
let seed = 0x9e3779b9;
function rand32() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed >>> 0;
}
const Z_PIECE = new Uint32Array(16 * 128).map(() => rand32());
const Z_SIDE = rand32();
const Z_CASTLE = new Uint32Array(16).map(() => rand32());
const Z_EP = new Uint32Array(8).map(() => rand32());

/** Ô mà nếu có quân đi vào/đi khỏi thì mất quyền nhập thành tương ứng. */
const CASTLE_MASK = new Uint8Array(128).fill(15);
CASTLE_MASK[0] = 15 & ~2; // a1: mất O-O-O trắng
CASTLE_MASK[7] = 15 & ~1; // h1: mất O-O trắng
CASTLE_MASK[4] = 15 & ~3; // e1
CASTLE_MASK[112] = 15 & ~8; // a8
CASTLE_MASK[119] = 15 & ~4; // h8
CASTLE_MASK[116] = 15 & ~12; // e8

interface Undo {
  move: number;
  captured: number;
  castle: number;
  ep: number;
  half: number;
  hash: number;
}

export class Position {
  b = new Int8Array(128);
  side = WHITE;
  /** Bit 1: O-O trắng, 2: O-O-O trắng, 4: O-O đen, 8: O-O-O đen. */
  castle = 0;
  ep = -1;
  half = 0;
  kings = [4, 116];
  hash = 0;
  /** Khóa các thế cờ đã qua (kể cả thế hiện tại), để phát hiện lặp lại. */
  hist: number[] = [];
  private stack: Undo[] = [];


  /** Ô bắt tốt qua đường chỉ tính vào khóa khi có Tốt đối phương đứng cạnh (FIDE 9.2.2). */
  private epHashSquare(): number {
    if (this.ep < 0) return -1;
    const pawn = this.side | PAWN;
    const from = this.ep + (this.side === WHITE ? -16 : 16);
    for (const d of [-1, 1]) {
      const s = from + d;
      if (!(s & 0x88) && this.b[s] === pawn) return this.ep;
    }
    return -1;
  }

  computeHash(): number {
    let h = 0;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) {
        sq += 7;
        continue;
      }
      if (this.b[sq]) h ^= Z_PIECE[this.b[sq] * 128 + sq];
    }
    if (this.side === BLACK) h ^= Z_SIDE;
    h ^= Z_CASTLE[this.castle];
    const e = this.epHashSquare();
    if (e >= 0) h ^= Z_EP[e & 7];
    return h >>> 0;
  }

  attacked(sq: number, by: number): boolean {
    const b = this.b;
    // Tốt
    if (by === WHITE) {
      if (!((sq - 15) & 0x88) && b[sq - 15] === (WHITE | PAWN)) return true;
      if (!((sq - 17) & 0x88) && b[sq - 17] === (WHITE | PAWN)) return true;
    } else {
      if (!((sq + 15) & 0x88) && b[sq + 15] === (BLACK | PAWN)) return true;
      if (!((sq + 17) & 0x88) && b[sq + 17] === (BLACK | PAWN)) return true;
    }
    for (const d of KNIGHT_DIRS) {
      const s = sq + d;
      if (!(s & 0x88) && b[s] === (by | KNIGHT)) return true;
    }
    for (const d of KING_DIRS) {
      const s = sq + d;
      if (!(s & 0x88) && b[s] === (by | KING)) return true;
    }
    for (const d of BISHOP_DIRS) {
      let s = sq + d;
      while (!(s & 0x88)) {
        const pc = b[s];
        if (pc) {
          if (pc === (by | BISHOP) || pc === (by | QUEEN)) return true;
          break;
        }
        s += d;
      }
    }
    for (const d of ROOK_DIRS) {
      let s = sq + d;
      while (!(s & 0x88)) {
        const pc = b[s];
        if (pc) {
          if (pc === (by | ROOK) || pc === (by | QUEEN)) return true;
          break;
        }
        s += d;
      }
    }
    return false;
  }

  inCheck(): boolean {
    return this.attacked(this.kings[this.side ? 1 : 0], this.side ^ 8);
  }

  /** Sinh nước giả hợp lệ (chưa kiểm tra Vua bị chiếu). `quiet = false`: chỉ ăn quân và phong Hậu. */
  generate(out: number[], quiet = true): void {
    const b = this.b;
    const us = this.side;
    const them = us ^ 8;
    const up = us === WHITE ? 16 : -16;
    const startRank = us === WHITE ? 1 : 6;
    const lastRank = us === WHITE ? 7 : 0;

    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) {
        sq += 7;
        continue;
      }
      const pc = b[sq];
      if (!pc || (pc & 8) !== us) continue;
      const type = pc & 7;

      if (type === PAWN) {
        const t = sq + up;
        if (!(t & 0x88) && b[t] === 0) {
          if (t >> 4 === lastRank) {
            out.push(encode(sq, t, QUEEN));
            if (quiet) {
              out.push(encode(sq, t, KNIGHT), encode(sq, t, ROOK), encode(sq, t, BISHOP));
            }
          } else if (quiet) {
            out.push(encode(sq, t));
            if (sq >> 4 === startRank && b[t + up] === 0) out.push(encode(sq, t + up, 0, FLAG_DOUBLE));
          }
        }
        for (const t2 of [t - 1, t + 1]) {
          if (t2 & 0x88) continue;
          const target = b[t2];
          if (target && (target & 8) === them) {
            if (t2 >> 4 === lastRank) {
              out.push(encode(sq, t2, QUEEN));
              if (quiet) {
                out.push(encode(sq, t2, KNIGHT), encode(sq, t2, ROOK), encode(sq, t2, BISHOP));
              }
            } else {
              out.push(encode(sq, t2));
            }
          } else if (t2 === this.ep) {
            out.push(encode(sq, t2, 0, FLAG_EP));
          }
        }
        continue;
      }

      if (type === KNIGHT || type === KING) {
        for (const d of type === KNIGHT ? KNIGHT_DIRS : KING_DIRS) {
          const t = sq + d;
          if (t & 0x88) continue;
          const target = b[t];
          if (target === 0) {
            if (quiet) out.push(encode(sq, t));
          } else if ((target & 8) === them) out.push(encode(sq, t));
        }
        continue;
      }

      const dirs = type === BISHOP ? BISHOP_DIRS : type === ROOK ? ROOK_DIRS : KING_DIRS;
      for (const d of dirs) {
        let t = sq + d;
        while (!(t & 0x88)) {
          const target = b[t];
          if (target === 0) {
            if (quiet) out.push(encode(sq, t));
          } else {
            if ((target & 8) === them) out.push(encode(sq, t));
            break;
          }
          t += d;
        }
      }
    }

    // Nhập thành: các ô giữa trống, Vua không đang bị chiếu, không đi qua/đến ô bị tấn công.
    if (quiet) {
      if (us === WHITE) {
        if (this.castle & 1 && b[5] === 0 && b[6] === 0 && b[7] === (WHITE | ROOK) && b[4] === (WHITE | KING) &&
          !this.attacked(4, them) && !this.attacked(5, them) && !this.attacked(6, them)) {
          out.push(encode(4, 6, 0, FLAG_CASTLE));
        }
        if (this.castle & 2 && b[1] === 0 && b[2] === 0 && b[3] === 0 && b[0] === (WHITE | ROOK) && b[4] === (WHITE | KING) &&
          !this.attacked(4, them) && !this.attacked(3, them) && !this.attacked(2, them)) {
          out.push(encode(4, 2, 0, FLAG_CASTLE));
        }
      } else {
        if (this.castle & 4 && b[117] === 0 && b[118] === 0 && b[119] === (BLACK | ROOK) && b[116] === (BLACK | KING) &&
          !this.attacked(116, them) && !this.attacked(117, them) && !this.attacked(118, them)) {
          out.push(encode(116, 118, 0, FLAG_CASTLE));
        }
        if (this.castle & 8 && b[113] === 0 && b[114] === 0 && b[115] === 0 && b[112] === (BLACK | ROOK) && b[116] === (BLACK | KING) &&
          !this.attacked(116, them) && !this.attacked(115, them) && !this.attacked(114, them)) {
          out.push(encode(116, 114, 0, FLAG_CASTLE));
        }
      }
    }
  }

  /** Đi nước `m`. Trả về false (và tự hoàn tác) nếu nước đó để Vua mình bị chiếu. */
  make(m: number): boolean {
    const b = this.b;
    const from = moveFrom(m);
    const to = moveTo(m);
    const promo = movePromo(m);
    const flag = moveFlag(m);
    const us = this.side;
    const pc = b[from];
    const capSq = flag === FLAG_EP ? to + (us === WHITE ? -16 : 16) : to;
    const captured = b[capSq];

    this.stack.push({ move: m, captured, castle: this.castle, ep: this.ep, half: this.half, hash: this.hash });

    let h = this.hash;
    const oldEp = this.epHashSquare();
    if (oldEp >= 0) h ^= Z_EP[oldEp & 7];
    h ^= Z_CASTLE[this.castle];

    h ^= Z_PIECE[pc * 128 + from];
    if (captured) {
      h ^= Z_PIECE[captured * 128 + capSq];
      b[capSq] = 0;
    }
    const placed = promo ? us | promo : pc;
    b[from] = 0;
    b[to] = placed;
    h ^= Z_PIECE[placed * 128 + to];

    if (flag === FLAG_CASTLE) {
      let rf: number;
      let rt: number;
      if (to === 6) [rf, rt] = [7, 5];
      else if (to === 2) [rf, rt] = [0, 3];
      else if (to === 118) [rf, rt] = [119, 117];
      else [rf, rt] = [112, 115];
      const rook = b[rf];
      b[rf] = 0;
      b[rt] = rook;
      h ^= Z_PIECE[rook * 128 + rf] ^ Z_PIECE[rook * 128 + rt];
    }
    if ((pc & 7) === KING) this.kings[us ? 1 : 0] = to;

    this.castle &= CASTLE_MASK[from] & CASTLE_MASK[to];
    this.ep = flag === FLAG_DOUBLE ? from + (us === WHITE ? 16 : -16) : -1;
    this.half = (pc & 7) === PAWN || captured ? 0 : this.half + 1;
    this.side = us ^ 8;

    h ^= Z_CASTLE[this.castle] ^ Z_SIDE;
    const newEp = this.epHashSquare();
    if (newEp >= 0) h ^= Z_EP[newEp & 7];
    this.hash = h >>> 0;
    this.hist.push(this.hash);

    if (this.attacked(this.kings[us ? 1 : 0], this.side)) {
      this.unmake();
      return false;
    }
    return true;
  }

  unmake(): void {
    const u = this.stack.pop()!;
    this.hist.pop();
    const b = this.b;
    const m = u.move;
    const from = moveFrom(m);
    const to = moveTo(m);
    const flag = moveFlag(m);
    this.side ^= 8;
    const us = this.side;
    const moved = movePromo(m) ? us | PAWN : b[to];
    b[from] = moved;
    b[to] = 0;
    const capSq = flag === FLAG_EP ? to + (us === WHITE ? -16 : 16) : to;
    if (u.captured) b[capSq] = u.captured;
    if (flag === FLAG_CASTLE) {
      let rf: number;
      let rt: number;
      if (to === 6) [rf, rt] = [7, 5];
      else if (to === 2) [rf, rt] = [0, 3];
      else if (to === 118) [rf, rt] = [119, 117];
      else [rf, rt] = [112, 115];
      b[rf] = b[rt];
      b[rt] = 0;
    }
    if ((moved & 7) === KING) this.kings[us ? 1 : 0] = from;
    this.castle = u.castle;
    this.ep = u.ep;
    this.half = u.half;
    this.hash = u.hash;
  }

  legalMoves(): number[] {
    const list: number[] = [];
    this.generate(list);
    return list.filter((m) => {
      if (!this.make(m)) return false;
      this.unmake();
      return true;
    });
  }

  /** Thế cờ hiện tại đã xuất hiện trước đó (cùng bên đi) kể từ lần ăn quân/đi Tốt gần nhất. */
  isRepetition(): boolean {
    const n = this.hist.length - 1;
    const stop = Math.max(0, n - this.half);
    for (let i = n - 2; i >= stop; i -= 2) if (this.hist[i] === this.hash) return true;
    return false;
  }

  toSimple(m: number): SimpleMove {
    const promo = movePromo(m);
    const s: SimpleMove = { from: sqName(moveFrom(m)), to: sqName(moveTo(m)) };
    if (promo) s.promotion = (['', '', 'n', 'b', 'r', 'q'] as const)[promo] as SimpleMove['promotion'];
    return s;
  }

  findMove(s: SimpleMove): number {
    const from = sqIndex(s.from);
    const to = sqIndex(s.to);
    const promo = s.promotion ? ' pnbrqk'.indexOf(s.promotion) : 0;
    for (const m of this.legalMoves()) {
      if (moveFrom(m) === from && moveTo(m) === to && movePromo(m) === promo) return m;
    }
    return -1;
  }
}

/** Thế cờ từ chuỗi FEN. (Hàm thường, không phải static của Position: worklet không giữ phương thức static.) */
export function positionFromFen(fen: string): Position {
  const p = new Position();
  const [placement, side, castling, ep, half] = fen.trim().split(/\s+/);
  let r = 7;
  let f = 0;
  for (const ch of placement) {
    if (ch === '/') {
      r--;
      f = 0;
    } else if (ch >= '1' && ch <= '8') {
      f += Number(ch);
    } else {
      const color = ch === ch.toLowerCase() ? BLACK : WHITE;
      const type = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1;
      const sq = r * 16 + f;
      p.b[sq] = color | type;
      if (type === KING) p.kings[color ? 1 : 0] = sq;
      f++;
    }
  }
  p.side = side === 'b' ? BLACK : WHITE;
  p.castle =
    (castling.includes('K') ? 1 : 0) |
    (castling.includes('Q') ? 2 : 0) |
    (castling.includes('k') ? 4 : 0) |
    (castling.includes('q') ? 8 : 0);
  p.ep = ep && ep !== '-' ? sqIndex(ep) : -1;
  p.half = half ? Number(half) : 0;
  p.hash = p.computeHash();
  p.hist = [p.hash];
  return p;
}

export function perft(p: Position, depth: number): number {
  if (depth === 0) return 1;
  const list: number[] = [];
  p.generate(list);
  let n = 0;
  for (const m of list) {
    if (!p.make(m)) continue;
    n += perft(p, depth - 1);
    p.unmake();
  }
  return n;
}

// ───────────────────────────── Đánh giá ─────────────────────────────

/** Giá trị quân (centipawn): Tốt 1, Mã 3, Tượng 3 (nhỉnh hơn Mã một chút), Xe 5, Hậu 9. */
const VALUE = [0, 100, 300, 320, 500, 900, 0];

// Điểm vị trí, nhìn từ phía Trắng, hàng 8 ở trên cùng (chỉ số 0 = a8).
// prettier-ignore
const PST: Record<number, number[]> = {
  [PAWN]: [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0,
  ],
  [KNIGHT]: [
   -50,-40,-30,-30,-30,-30,-40,-50,
   -40,-20,  0,  0,  0,  0,-20,-40,
   -30,  0, 10, 15, 15, 10,  0,-30,
   -30,  5, 15, 20, 20, 15,  5,-30,
   -30,  0, 15, 20, 20, 15,  0,-30,
   -30,  5, 10, 15, 15, 10,  5,-30,
   -40,-20,  0,  5,  5,  0,-20,-40,
   -50,-40,-30,-30,-30,-30,-40,-50,
  ],
  [BISHOP]: [
   -20,-10,-10,-10,-10,-10,-10,-20,
   -10,  0,  0,  0,  0,  0,  0,-10,
   -10,  0,  5, 10, 10,  5,  0,-10,
   -10,  5,  5, 10, 10,  5,  5,-10,
   -10,  0, 10, 10, 10, 10,  0,-10,
   -10, 10, 10, 10, 10, 10, 10,-10,
   -10,  5,  0,  0,  0,  0,  5,-10,
   -20,-10,-10,-10,-10,-10,-10,-20,
  ],
  [ROOK]: [
     0,  0,  0,  0,  0,  0,  0,  0,
     5, 10, 10, 10, 10, 10, 10,  5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  0,  5,  5,  0,  0,  0,
  ],
  [QUEEN]: [
   -20,-10,-10, -5, -5,-10,-10,-20,
   -10,  0,  0,  0,  0,  0,  0,-10,
   -10,  0,  5,  5,  5,  5,  0,-10,
    -5,  0,  5,  5,  5,  5,  0, -5,
     0,  0,  5,  5,  5,  5,  0, -5,
   -10,  5,  5,  5,  5,  5,  0,-10,
   -10,  0,  5,  0,  0,  0,  0,-10,
   -20,-10,-10, -5, -5,-10,-10,-20,
  ],
  [KING]: [
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -20,-30,-30,-40,-40,-30,-30,-20,
   -10,-20,-20,-20,-20,-20,-20,-10,
    20, 20,  0,  0,  0,  0, 20, 20,
    20, 30, 10,  0,  0, 10, 30, 20,
  ],
};

/** Vua ở tàn cuộc: ra giữa bàn. */
// prettier-ignore
const KING_END = [
  -50,-40,-30,-20,-20,-30,-40,-50,
  -30,-20,-10,  0,  0,-10,-20,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-30,  0,  0,  0,  0,-30,-30,
  -50,-30,-30,-30,-30,-30,-30,-50,
];

/** Điểm thế cờ (centipawn) theo góc nhìn bên tới lượt. */
export function evaluate(p: Position): number {
  const b = p.b;
  let score = 0;
  let nonPawn = 0;
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) {
      sq += 7;
      continue;
    }
    const pc = b[sq];
    if (pc && (pc & 7) !== PAWN && (pc & 7) !== KING) nonPawn += VALUE[pc & 7];
  }
  const endgame = nonPawn <= 1300;
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) {
      sq += 7;
      continue;
    }
    const pc = b[sq];
    if (!pc) continue;
    const type = pc & 7;
    const white = (pc & 8) === WHITE;
    // Chỉ số bảng PST (0 = a8) theo góc nhìn bên sở hữu quân.
    const rank = sq >> 4;
    const file = sq & 7;
    const idx = white ? (7 - rank) * 8 + file : rank * 8 + file;
    const pst = type === KING && endgame ? KING_END[idx] : PST[type][idx];
    const v = VALUE[type] + pst;
    score += white ? v : -v;
  }
  return p.side === WHITE ? score : -score;
}

// ───────────────────────────── Tìm kiếm ─────────────────────────────

const MATE = 100_000;
const INF = 1_000_000;
const MAX_PLY = 64;
/** Bảng chuyển vị (chỉ để sắp thứ tự nước đi): 2^16 ô, đánh chỉ số bằng khóa Zobrist. */
const TT_BITS = 16;
const TT_MASK = (1 << TT_BITS) - 1;

class Searcher {
  nodes = 0;
  stopped = false;
  deadline = 0;
  killers: number[][] = Array.from({ length: MAX_PLY }, () => [0, 0]);
  history = new Int32Array(16 * 128);

  /** Nước tốt nhất đã tìm được ở mỗi thế cờ (theo khóa), xét trước ở lần lặp sau. */
  ttKey = new Uint32Array(1 << TT_BITS);
  ttMove = new Int32Array(1 << TT_BITS);
  private p: Position;

  constructor(p: Position) {
    this.p = p;
  }

  position(): Position {
    return this.p;
  }

  private timeUp(): boolean {
    if ((++this.nodes & 1023) === 0 && Date.now() > this.deadline) this.stopped = true;
    return this.stopped;
  }

  private order(moves: number[], ply: number, first: number): void {
    const b = this.p.b;
    const scores = new Map<number, number>();
    for (const m of moves) {
      let s = 0;
      const victim = b[moveTo(m)] & 7;
      const attacker = b[moveFrom(m)] & 7;
      if (m === first) s = 10_000_000;
      else if (victim || moveFlag(m) === FLAG_EP) s = 1_000_000 + (VALUE[victim || PAWN] * 10 - VALUE[attacker] / 10);
      else if (movePromo(m) === QUEEN) s = 900_000;
      else if (this.killers[ply][0] === m) s = 800_000;
      else if (this.killers[ply][1] === m) s = 700_000;
      else s = this.history[b[moveFrom(m)] * 128 + moveTo(m)];
      scores.set(m, s);
    }
    moves.sort((x, y) => scores.get(y)! - scores.get(x)!);
  }

  quiesce(alpha: number, beta: number, ply: number): number {
    if (this.timeUp()) return 0;
    const stand = evaluate(this.p);
    if (ply >= MAX_PLY - 1) return stand;
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    const moves: number[] = [];
    this.p.generate(moves, false);
    this.order(moves, ply, 0);
    for (const m of moves) {
      if (!this.p.make(m)) continue;
      const score = -this.quiesce(-beta, -alpha, ply + 1);
      this.p.unmake();
      if (this.stopped) return 0;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  search(depth: number, alpha: number, beta: number, ply: number): number {
    if (this.timeUp()) return 0;
    const p = this.p;
    if (p.half >= 100 || p.isRepetition()) return 0;
    // Quá sâu (chuỗi chiếu rất dài): dừng, để không vượt kích thước bảng killers.
    if (ply >= MAX_PLY - 1) return evaluate(p);
    const inCheck = p.inCheck();
    if (inCheck && ply < MAX_PLY / 2) depth++;
    if (depth <= 0) return this.quiesce(alpha, beta, ply);

    const moves: number[] = [];
    p.generate(moves);
    const slot = p.hash & TT_MASK;
    this.order(moves, ply, this.ttKey[slot] === p.hash ? this.ttMove[slot] : 0);
    let legal = 0;
    let bestMove = 0;
    for (const m of moves) {
      if (!p.make(m)) continue;
      legal++;
      const score = -this.search(depth - 1, -beta, -alpha, ply + 1);
      p.unmake();
      if (this.stopped) return 0;
      if (score > alpha) {
        alpha = score;
        bestMove = m;
        if (score >= beta) {
          this.ttKey[slot] = p.hash;
          this.ttMove[slot] = m;
          if (!p.b[moveTo(m)] && moveFlag(m) !== FLAG_EP) {
            const k = this.killers[ply];
            if (k[0] !== m) {
              k[1] = k[0];
              k[0] = m;
            }
            this.history[p.b[moveFrom(m)] * 128 + moveTo(m)] += depth * depth;
          }
          return beta;
        }
      }
    }
    if (legal === 0) return inCheck ? -MATE + ply : 0;
    if (bestMove) {
      this.ttKey[slot] = p.hash;
      this.ttMove[slot] = bestMove;
    }
    return alpha;
  }

  /**
   * Tìm nước tốt nhất bằng iterative deepening.
   * `noise` > 0: cộng nhiễu ngẫu nhiên (centipawn) vào điểm từng nước ở gốc, để máy yếu đi và đa dạng hơn.
   */
  root(maxDepth: number, timeMs: number, noise: number, rng: Rng): { move: number; score: number; depth: number } {
    const p = this.p;
    this.deadline = Date.now() + timeMs;
    const moves = p.legalMoves();
    if (moves.length === 0) return { move: 0, score: p.inCheck() ? -MATE : 0, depth: 0 };
    const jitter = new Map(moves.map((m) => [m, noise ? (rng() * 2 - 1) * noise : 0]));
    let best = moves[0];
    let bestScore = -INF;
    /** Độ sâu của lần lặp gần nhất đã xét xong. */
    let reached = 0;

    for (let depth = 1; depth <= maxDepth; depth++) {
      this.order(moves, 0, best);
      let alpha = -INF;
      let iterBest = best;
      let iterScore = -INF;
      let complete = true;
      for (const m of moves) {
        p.make(m);
        // Có nhiễu thì cần điểm chính xác của mọi nước nên tìm với cửa sổ đầy đủ.
        const a = noise ? -INF : alpha;
        const score = -this.search(depth - 1, -INF, -a, 1) + jitter.get(m)!;
        p.unmake();
        if (this.stopped) {
          complete = false;
          break;
        }
        if (score > iterScore) {
          iterScore = score;
          iterBest = m;
        }
        if (score > alpha) alpha = score;
      }
      // Lần lặp bị ngắt giữa chừng: nước tốt nhất cũ luôn được xét đầu tiên, nên nếu đã có nước khác
      // vượt qua nó thì nước đó thật sự tốt hơn.
      if (complete || (iterScore > -INF && iterBest !== best)) {
        best = iterBest;
        bestScore = iterScore;
      }
      if (complete) reached = depth;
      if (!complete || Math.abs(bestScore) > MATE - 100) break;
    }
    return { move: best, score: bestScore, depth: reached };
  }
}

// ───────────────────────────── Giao tiếp với giao diện ─────────────────────────────

export interface AiInput {
  /** FEN của thế bắt đầu ván. */
  startFen: string;
  /** Các nước đã đi từ thế bắt đầu. */
  moves: SimpleMove[];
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

function setup(input: AiInput): Position {
  const p = positionFromFen(input.startFen);
  for (const s of input.moves) {
    const m = p.findMove(s);
    if (m < 0) throw new Error(`Nước không hợp lệ: ${s.from}${s.to}`);
    p.make(m);
  }
  return p;
}

export function chooseChessMove(
  input: AiInput,
  difficulty: Difficulty,
  rng: Rng = Math.random,
  timeMs?: number,
): SimpleMove | null {
  const p = setup(input);
  const level = LEVELS[difficulty];
  const { move } = new Searcher(p).root(level.depth, timeMs ?? level.timeMs, level.noise, rng);
  return move ? p.toSimple(move) : null;
}

/** Điểm thế cờ (centipawn) theo góc nhìn bên tới lượt, tìm nông. Dùng để máy quyết định nhận hòa. */
export function evaluateForSideToMove(input: AiInput): number {
  const p = setup(input);
  return new Searcher(p).root(3, 400, 0, Math.random).score;
}

/** Phân tích để đo/kiểm tra (test, benchmark): nước tốt nhất, điểm, độ sâu đạt được, số nút đã duyệt. */
export function analyse(input: AiInput, timeMs: number, maxDepth = MAX_PLY / 2) {
  const s = new Searcher(setup(input));
  const r = s.root(maxDepth, timeMs, 0, Math.random);
  return { move: r.move ? s.position().toSimple(r.move) : null, score: r.score, depth: r.depth, nodes: s.nodes };
}
