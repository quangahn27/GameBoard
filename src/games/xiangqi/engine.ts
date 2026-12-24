'worklet';
// Cờ tướng: luật (sinh nước, chiếu, kết thúc ván, ký hiệu) + AI. Xem docs/luat-co-tuong.md.
// Cũng là engine của cờ úp (docs/luat-co-up.md): bật `Position.up`, quân úp mang bit HIDDEN.
// Code thuần, không phụ thuộc React.

export type Side = 'r' | 'b';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Rng = () => number;

// Quân: 3 bit loại + bit màu (0 Đỏ, 8 Đen).
export const KING = 1;
export const ADVISOR = 2;
export const ELEPHANT = 3;
export const KNIGHT = 4;
export const ROOK = 5;
export const CANNON = 6;
export const PAWN = 7;
export const RED = 0;
export const BLACK = 8;
/**
 * Cờ úp: bit đánh dấu quân úp. Quân úp luôn đứng ở vị trí xuất phát; 3 bit thấp là loại quân cờ tướng
 * ở vị trí đó, tức cách nó đi. Quân úp đã đi mà chưa biết là quân gì (chỉ có lúc AI tìm nước) là
 * HIDDEN | màu với loại 0: không đi được, chỉ đứng chắn và bị ăn.
 */
export const HIDDEN = 16;

/** Ký hiệu FEN của từng loại quân (chỉ số = loại). */
const FEN_CHARS = ' kabnrcp';

export const START_FEN = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1';

// Ô thứ i: x = i % 9 (0..8, trái → phải nhìn từ phía Đỏ), y = floor(i / 9) (0 = hàng đáy của Đỏ).
export const sq = (x: number, y: number) => y * 9 + x;
export const fileOf = (s: number) => s % 9;
export const rankOf = (s: number) => (s / 9) | 0;
const onBoard = (x: number, y: number) => x >= 0 && x < 9 && y >= 0 && y < 10;
const inPalace = (x: number, y: number, color: number) =>
  x >= 3 && x <= 5 && (color === RED ? y >= 0 && y <= 2 : y >= 7 && y <= 9);
const ownHalf = (y: number, color: number) => (color === RED ? y <= 4 : y >= 5);
const crossed = (y: number, color: number) => (color === RED ? y >= 5 : y <= 4);
const forward = (color: number) => (color === RED ? 1 : -1);

// Nước đi: from | to << 7. Cờ úp thêm loại thật của quân úp được lật (<< 14) và của quân úp bị ăn (<< 17);
// 0 là không có hoặc chưa biết (AI sinh nước không kèm hai phần này).
export const moveFrom = (m: number) => m & 0x7f;
export const moveTo = (m: number) => (m >> 7) & 0x7f;
/** Cờ úp: loại quân lật ra khi quân úp đi nước `m` (0 nếu không lật hoặc chưa biết). */
export const moveReveal = (m: number) => (m >> 14) & 7;
/** Cờ úp: loại thật của quân úp bị ăn ở nước `m` (0 nếu không ăn quân úp hoặc chưa biết). */
export const moveCaptureReveal = (m: number) => (m >> 17) & 7;
const encode = (from: number, to: number) => from | (to << 7);

const ORTHO: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const DIAG: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

// Khóa Zobrist (32 bit) để nhận diện thế cờ lặp lại.
let seed = 0x2545f491;
function rand32() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed >>> 0;
}
// Mã quân tới 31 (quân úp có bit HIDDEN).
const Z_PIECE = new Uint32Array(32 * 90).map(() => rand32());
const Z_SIDE = rand32();

/** Giá trị quân (mục 10, nhân 100), chỉ số = loại. Tốt qua sông được cộng thêm ở bảng vị trí. */
const VALUE = [0, 0, 200, 200, 400, 900, 450, 100];
/** Cờ úp: số quân mỗi loại được úp của mỗi bên (2 Sĩ, 2 Tượng, 2 Mã, 2 Xe, 2 Pháo, 5 Tốt). */
const UP_COUNT = [0, 0, 2, 2, 2, 2, 2, 5];
/** Tên đầy đủ của từng loại quân. */
export const PIECE_NAME = ['', 'Tướng', 'Sĩ', 'Tượng', 'Mã', 'Xe', 'Pháo', 'Tốt'];

/** Loại quân ở mỗi ô trong thế ban đầu (0 nếu trống). Quân úp ở ô đó đi như loại này. */
function homeTypes(): Int8Array {
  const t = new Int8Array(90);
  const back = [ROOK, KNIGHT, ELEPHANT, ADVISOR, KING, ADVISOR, ELEPHANT, KNIGHT, ROOK];
  for (let x = 0; x < 9; x++) {
    t[sq(x, 0)] = back[x];
    t[sq(x, 9)] = back[x];
  }
  for (const x of [1, 7]) {
    t[sq(x, 2)] = CANNON;
    t[sq(x, 7)] = CANNON;
  }
  for (const x of [0, 2, 4, 6, 8]) {
    t[sq(x, 3)] = PAWN;
    t[sq(x, 6)] = PAWN;
  }
  return t;
}
const HOME_TYPE = homeTypes();

interface Undo {
  move: number;
  /** Quân ở ô đi trước khi đi (quân úp thì còn bit HIDDEN). */
  piece: number;
  captured: number;
  half: number;
  hash: number;
}

export class Position {
  b = new Int8Array(90);
  side = RED;
  kings = [sq(4, 0), sq(4, 9)];
  /** Số ply kể từ lần ăn quân gần nhất. */
  half = 0;
  hash = 0;
  /** Khóa các thế đã qua (kể cả thế hiện tại) và nước dẫn tới thế đó có chiếu không. */
  hist: number[] = [];
  checks: boolean[] = [];
  private stack: Undo[] = [];
  /** Cờ úp: quân úp lật khi đi; Sĩ, Tượng đã lật đi khắp bàn (Sĩ ra ngoài cung, Tượng qua sông). */
  up = false;
  /** Cờ úp: túi quân chưa lật của mỗi bên (thông tin công khai), chỉ số = màu | loại. */
  pool = new Int8Array(16);
  /** Cờ úp: tổng giá trị và số quân trong túi của Đỏ [0] và Đen [1]. */
  poolValue = [0, 0];
  poolCount = [0, 0];

  clone(): Position {
    const p = new Position();
    p.b = this.b.slice();
    p.side = this.side;
    p.kings = this.kings.slice();
    p.half = this.half;
    p.hash = this.hash;
    p.hist = this.hist.slice();
    p.checks = this.checks.slice();
    p.stack = this.stack.slice();
    p.up = this.up;
    p.pool = this.pool.slice();
    p.poolValue = this.poolValue.slice();
    p.poolCount = this.poolCount.slice();
    return p;
  }

  /** Cờ úp: đặt túi quân chưa lật của bên `color` (danh sách loại quân). */
  setPool(color: number, types: number[]): void {
    const i = color ? 1 : 0;
    for (let t = 0; t < 8; t++) this.pool[color | t] = 0;
    this.poolValue[i] = 0;
    this.poolCount[i] = 0;
    for (const t of types) this.addToPool(color, t, 1);
  }

  /** Cờ úp: thêm (`n` = 1) hoặc bớt (`n` = −1) một quân loại `type` trong túi của bên `color`. */
  private addToPool(color: number, type: number, n: number): void {
    const i = color ? 1 : 0;
    this.pool[color | type] += n;
    this.poolValue[i] += n * VALUE[type];
    this.poolCount[i] += n;
  }

  /** Cờ úp: giá trị trung bình của túi quân chưa lật bên `color` (giá trị của một quân úp). */
  hiddenValue(color: number): number {
    const i = color ? 1 : 0;
    return this.poolCount[i] ? Math.round(this.poolValue[i] / this.poolCount[i]) : 0;
  }

  toFen(): string {
    const rows: string[] = [];
    for (let y = 9; y >= 0; y--) {
      let row = '';
      let empty = 0;
      for (let x = 0; x < 9; x++) {
        const pc = this.b[sq(x, y)];
        if (!pc) {
          empty++;
          continue;
        }
        if (empty) row += empty;
        empty = 0;
        const ch = pc & HIDDEN ? 'u' : FEN_CHARS[pc & 7];
        row += pc & 8 ? ch : ch.toUpperCase();
      }
      if (empty) row += empty;
      rows.push(row);
    }
    return `${rows.join('/')} ${this.side === RED ? 'w' : 'b'} - - ${this.half} 1`;
  }

  computeHash(): number {
    let h = 0;
    for (let s = 0; s < 90; s++) if (this.b[s]) h ^= Z_PIECE[this.b[s] * 90 + s];
    if (this.side === BLACK) h ^= Z_SIDE;
    return h >>> 0;
  }

  /** Ô `target` có bị bên `by` tấn công không (kể cả "tấn công" kiểu lộ mặt Tướng). */
  attacked(target: number, by: number): boolean {
    const b = this.b;
    const tx = fileOf(target);
    const ty = rankOf(target);

    // Xe, Pháo, lộ mặt Tướng: quét 4 hướng.
    for (const [dx, dy] of ORTHO) {
      let x = tx + dx;
      let y = ty + dy;
      let screens = 0;
      while (onBoard(x, y)) {
        const pc = b[sq(x, y)];
        if (pc) {
          // `pc & 15` bỏ bit HIDDEN: quân úp tấn công như quân ở vị trí xuất phát của nó.
          if (screens === 0) {
            if ((pc & 15) === (by | ROOK)) return true;
            if (dx === 0 && pc === (by | KING)) return true;
            screens = 1;
          } else {
            if ((pc & 15) === (by | CANNON)) return true;
            break;
          }
        }
        x += dx;
        y += dy;
      }
    }

    // Mã: chân Mã khi tính ngược từ ô bị tấn công là ô chéo kề ô đó, về phía con Mã.
    for (const [lx, ly] of DIAG) {
      const legX = tx + lx;
      const legY = ty + ly;
      if (!onBoard(legX, legY) || b[sq(legX, legY)]) continue;
      for (const [hx, hy] of [
        [tx + 2 * lx, ty + ly],
        [tx + lx, ty + 2 * ly],
      ]) {
        if (onBoard(hx, hy) && (b[sq(hx, hy)] & 15) === (by | KNIGHT)) return true;
      }
    }

    // Tốt: tiến vào ô này, hoặc (đã qua sông) đi ngang vào ô này.
    const pawn = by | PAWN;
    const py = ty - forward(by);
    if (onBoard(tx, py) && (b[sq(tx, py)] & 15) === pawn) return true;
    for (const dx of [-1, 1]) {
      const x = tx + dx;
      if (onBoard(x, ty) && (b[sq(x, ty)] & 15) === pawn && crossed(ty, by)) return true;
    }

    // Cờ úp: Sĩ, Tượng đã lật đi khắp bàn nên chiếu được Tướng. (Quân úp ở vị trí Sĩ, Tượng thì
    // còn ở phần sân mình, không tới được Tướng đối phương.)
    if (this.up) {
      for (const [dx, dy] of DIAG) {
        const x1 = tx + dx;
        const y1 = ty + dy;
        if (!onBoard(x1, y1)) continue;
        const near = b[sq(x1, y1)];
        if (near === (by | ADVISOR)) return true;
        if (near) continue; // mắt Tượng bị cản
        const x2 = x1 + dx;
        const y2 = y1 + dy;
        if (onBoard(x2, y2) && b[sq(x2, y2)] === (by | ELEPHANT)) return true;
      }
    }
    return false;
  }

  inCheck(): boolean {
    return this.attacked(this.kings[this.side ? 1 : 0], this.side ^ 8);
  }

  /** Sinh nước giả hợp lệ. `quiet = false`: chỉ nước ăn quân. */
  generate(out: number[], quiet = true): void {
    const b = this.b;
    const us = this.side;
    const add = (from: number, x: number, y: number) => {
      const to = sq(x, y);
      const t = b[to];
      if (t === 0) {
        if (quiet) out.push(encode(from, to));
      } else if ((t & 8) !== us) out.push(encode(from, to));
    };

    for (let from = 0; from < 90; from++) {
      const pc = b[from];
      if (!pc || (pc & 8) !== us) continue;
      const x = fileOf(from);
      const y = rankOf(from);
      switch (pc & 7) {
        case KING:
          for (const [dx, dy] of ORTHO) if (inPalace(x + dx, y + dy, us)) add(from, x + dx, y + dy);
          break;
        case ADVISOR: {
          // Cờ úp: Sĩ đã lật đi khắp bàn; quân úp ở vị trí Sĩ vẫn chỉ đi trong cung.
          const free = this.up && !(pc & HIDDEN);
          for (const [dx, dy] of DIAG) {
            const nx = x + dx;
            const ny = y + dy;
            if (free ? onBoard(nx, ny) : inPalace(nx, ny, us)) add(from, nx, ny);
          }
          break;
        }
        case ELEPHANT: {
          // Cờ úp: Tượng đã lật được qua sông; vẫn bị cản mắt.
          const free = this.up && !(pc & HIDDEN);
          for (const [dx, dy] of DIAG) {
            const nx = x + 2 * dx;
            const ny = y + 2 * dy;
            if (onBoard(nx, ny) && (free || ownHalf(ny, us)) && b[sq(x + dx, y + dy)] === 0) add(from, nx, ny);
          }
          break;
        }
        case KNIGHT:
          for (const [dx, dy] of ORTHO) {
            if (!onBoard(x + dx, y + dy) || b[sq(x + dx, y + dy)]) continue;
            // Bước thẳng (dx, dy) rồi bước chéo ra hai bên.
            const targets = dx ? [[x + 2 * dx, y - 1], [x + 2 * dx, y + 1]] : [[x - 1, y + 2 * dy], [x + 1, y + 2 * dy]];
            for (const [nx, ny] of targets) if (onBoard(nx, ny)) add(from, nx, ny);
          }
          break;
        case ROOK:
        case CANNON: {
          const cannon = (pc & 7) === CANNON;
          for (const [dx, dy] of ORTHO) {
            let nx = x + dx;
            let ny = y + dy;
            let jumped = false;
            while (onBoard(nx, ny)) {
              const t = b[sq(nx, ny)];
              if (!jumped) {
                if (t === 0) {
                  if (quiet) out.push(encode(from, sq(nx, ny)));
                } else if (cannon) jumped = true;
                else {
                  if ((t & 8) !== us) out.push(encode(from, sq(nx, ny)));
                  break;
                }
              } else if (t) {
                if ((t & 8) !== us) out.push(encode(from, sq(nx, ny)));
                break;
              }
              nx += dx;
              ny += dy;
            }
          }
          break;
        }
        case PAWN: {
          const fy = y + forward(us);
          if (onBoard(x, fy)) add(from, x, fy);
          if (crossed(y, us)) {
            if (x > 0) add(from, x - 1, y);
            if (x < 8) add(from, x + 1, y);
          }
          break;
        }
      }
    }
  }

  /** Đi nước `m`. Trả về false (và tự hoàn tác) nếu sau nước đó Tướng mình bị chiếu hoặc lộ mặt. */
  make(m: number): boolean {
    const b = this.b;
    const from = moveFrom(m);
    const to = moveTo(m);
    const pc = b[from];
    const captured = b[to];
    const us = this.side;
    this.stack.push({ move: m, piece: pc, captured, half: this.half, hash: this.hash });

    // Cờ úp: quân úp lật ngửa ở ô đến. Nước không kèm loại thật (AI đang tìm) thì thành quân chưa rõ.
    let moved = pc;
    if (pc & HIDDEN) {
      const t = moveReveal(m);
      moved = t ? (pc & 8) | t : (pc & 8) | HIDDEN;
      if (t) this.addToPool(pc & 8, t, -1);
    }
    if (captured & HIDDEN) {
      const t = moveCaptureReveal(m);
      if (t) this.addToPool(captured & 8, t, -1);
    }

    let h = this.hash ^ Z_PIECE[pc * 90 + from] ^ Z_PIECE[moved * 90 + to] ^ Z_SIDE;
    if (captured) h ^= Z_PIECE[captured * 90 + to];
    b[to] = moved;
    b[from] = 0;
    if ((pc & 7) === KING) this.kings[us ? 1 : 0] = to;
    this.half = captured ? 0 : this.half + 1;
    this.side = us ^ 8;
    this.hash = h >>> 0;

    // Lộ mặt Tướng được tính trong attacked() (Tướng "tấn công" dọc theo cột như Xe).
    if (this.attacked(this.kings[us ? 1 : 0], this.side)) {
      this.hist.push(this.hash);
      this.checks.push(false);
      this.unmake();
      return false;
    }
    this.hist.push(this.hash);
    this.checks.push(this.inCheck());
    return true;
  }

  unmake(): void {
    const u = this.stack.pop()!;
    this.hist.pop();
    this.checks.pop();
    const from = moveFrom(u.move);
    const to = moveTo(u.move);
    const pc = u.piece;
    this.b[from] = pc;
    this.b[to] = u.captured;
    this.side ^= 8;
    if ((pc & 7) === KING) this.kings[this.side ? 1 : 0] = from;
    if (pc & HIDDEN && moveReveal(u.move)) this.addToPool(pc & 8, moveReveal(u.move), 1);
    if (u.captured & HIDDEN && moveCaptureReveal(u.move)) this.addToPool(u.captured & 8, moveCaptureReveal(u.move), 1);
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

  /**
   * Bên còn quân tấn công (Xe, Mã, Pháo, Tốt) không. Cờ úp: quân úp chưa lật cũng tính nếu túi quân
   * chưa lật của bên đó còn Xe, Mã, Pháo hoặc Tốt (nó có thể là quân tấn công).
   */
  hasAttackers(color: number): boolean {
    let hidden = false;
    for (let s = 0; s < 90; s++) {
      const pc = this.b[s];
      if (!pc || (pc & 8) !== color) continue;
      if (pc & HIDDEN) {
        hidden = true;
        continue;
      }
      const t = pc & 7;
      if (t === ROOK || t === KNIGHT || t === CANNON || t === PAWN) return true;
    }
    const p = this.pool;
    return hidden && p[color | ROOK] + p[color | KNIGHT] + p[color | CANNON] + p[color | PAWN] > 0;
  }

  /** Các quân đã bị ăn, theo thứ tự. Quân úp bị ăn thì lấy loại thật nếu nước đi có ghi (cờ úp). */
  capturedPieces(): number[] {
    const out: number[] = [];
    for (const u of this.stack) {
      if (!u.captured) continue;
      const t = u.captured & HIDDEN ? moveCaptureReveal(u.move) : 0;
      out.push(t ? (u.captured & 8) | t : u.captured);
    }
    return out;
  }

  /**
   * Thế hiện tại lặp lại thế ở chỉ số `j` (cùng bên đi). Xét các nước trong đoạn j+1..hiện tại:
   * trả về bên chiếu mãi (bên mà mọi nước trong đoạn đều là nước chiếu, còn bên kia thì không), hoặc -1.
   */
  perpetualChecker(j: number): number {
    const n = this.hist.length - 1;
    // Nước dẫn tới thế i do bên đi ở thế i-1 thực hiện. Thế n do bên (side ^ 8) vừa đi.
    let moverAll = true;
    let otherAll = true;
    for (let i = n; i > j; i--) {
      const byMover = (n - i) % 2 === 0;
      if (!this.checks[i]) {
        if (byMover) moverAll = false;
        else otherAll = false;
      }
    }
    if (moverAll && !otherAll) return this.side ^ 8;
    if (otherAll && !moverAll) return this.side;
    return -1;
  }
}

/**
 * Thế cờ từ chuỗi FEN. (Hàm thường, không phải static của Position: worklet không giữ phương thức static.)
 * `up`: thế cờ úp. Khi đó `U`/`u` là quân úp của Đỏ/Đen (phải đứng ở vị trí xuất phát của bên đó) và túi
 * quân chưa lật của mỗi bên = 15 quân ban đầu trừ các quân đã lật đang có trên bàn (đổi bằng `setPool`).
 */
export function positionFromFen(fen: string, up = false): Position {
  const p = new Position();
  const [placement, side, , , half] = fen.trim().split(/\s+/);
  const rows = placement.split('/');
  rows.forEach((row, i) => {
    const y = 9 - i;
    let x = 0;
    for (const ch of row) {
      if (ch >= '1' && ch <= '9') x += Number(ch);
      else {
        const color = ch === ch.toLowerCase() ? BLACK : RED;
        const s = sq(x, y);
        if (ch === 'u' || ch === 'U') {
          const home = HOME_TYPE[s];
          if (!up || !home || home === KING || !ownHalf(y, color)) throw new Error(`Quân úp sai chỗ: ${x},${y}`);
          p.b[s] = color | HIDDEN | home;
        } else {
          const type = FEN_CHARS.indexOf(ch.toLowerCase());
          p.b[s] = color | type;
          if (type === KING) p.kings[color ? 1 : 0] = s;
        }
        x++;
      }
    }
  });
  if (up) {
    p.up = true;
    for (const color of [RED, BLACK]) {
      const left = UP_COUNT.slice();
      for (let s = 0; s < 90; s++) {
        const pc = p.b[s];
        if (pc && (pc & 8) === color && !(pc & HIDDEN)) left[pc & 7] = Math.max(0, left[pc & 7] - 1);
      }
      const types: number[] = [];
      for (let t = ADVISOR; t <= PAWN; t++) for (let k = 0; k < left[t]; k++) types.push(t);
      p.setPool(color, types);
    }
  }
  p.side = side === 'b' ? BLACK : RED;
  p.half = half ? Number(half) : 0;
  p.hash = p.computeHash();
  p.hist = [p.hash];
  p.checks = [p.inCheck()];
  return p;
}

/** Cờ úp: thế ban đầu, hai Tướng ngửa, 15 quân mỗi bên úp ở vị trí xuất phát (docs/luat-co-up.md mục 1). */
export const UP_START_FEN = 'uuuukuuuu/9/1u5u1/u1u1u1u1u/9/9/U1U1U1U1U/1U5U1/9/UUUUKUUUU w - - 0 1';

export function upStartPosition(): Position {
  return positionFromFen(UP_START_FEN, true);
}

/**
 * Thế cờ sau khi đi lần lượt các nước `moves` từ thế ban đầu (dùng để dựng lại ván ở luồng AI).
 * Cờ úp (`up`): các nước mang sẵn loại quân đã lật (thông tin công khai), không cần biết quân úp còn lại.
 */
export function positionFromMoves(moves: number[], up = false): Position {
  const p = up ? upStartPosition() : positionFromFen(START_FEN);
  for (const m of moves) p.make(m);
  return p;
}

/** Số giả ngẫu nhiên trong [0, 1) từ hạt (mulberry32), để xáo quân cờ úp lặp lại được. */
function seededRandom(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Cờ úp: xáo 15 quân của mỗi bên theo hạt `seed` (mục 5). Trả về loại thật của quân úp ở từng ô
 * xuất phát (0 ở các ô khác). Cùng hạt thì cùng kết quả, nên đi lại rồi đi lại nước cũ vẫn lật ra quân cũ.
 */
export function dealFromSeed(seed: number): Int8Array {
  const rand = seededRandom(seed);
  const deal = new Int8Array(90);
  for (const color of [RED, BLACK]) {
    const bag: number[] = [];
    for (let t = ADVISOR; t <= PAWN; t++) for (let k = 0; k < UP_COUNT[t]; k++) bag.push(t);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = bag[i];
      bag[i] = bag[j];
      bag[j] = tmp;
    }
    let k = 0;
    for (let s = 0; s < 90; s++) {
      const home = HOME_TYPE[s];
      if (home && home !== KING && ownHalf(rankOf(s), color)) deal[s] = bag[k++];
    }
  }
  return deal;
}

/**
 * Cờ úp: ghi vào nước `m` (của thế `p`) loại thật của quân úp được lật và của quân úp bị ăn, lấy từ `deal`.
 * Chỉ bên giữ `deal` (luồng giao diện) gọi hàm này; AI chỉ nhận các nước đã đi.
 */
export function revealMove(p: Position, m: number, deal: ArrayLike<number>): number {
  const from = moveFrom(m);
  const to = moveTo(m);
  const flip = p.b[from] & HIDDEN ? deal[from] : 0;
  const cap = p.b[to] & HIDDEN ? deal[to] : 0;
  return encode(from, to) | (flip << 14) | (cap << 17);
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

// ───────────────────────────── Kết thúc ván ─────────────────────────────

export type XiangqiResult =
  | { kind: 'checkmate'; winner: Side }
  | { kind: 'stalemate'; winner: Side }
  | { kind: 'perpetual'; winner: Side }
  | { kind: 'draw'; reason: 'repetition' | 'no-attackers' | 'fifty' | 'agreed' }
  | { kind: 'resign'; winner: Side };

export const sideOf = (color: number): Side => (color === RED ? 'r' : 'b');
export const colorOf = (side: Side) => (side === 'r' ? RED : BLACK);
export const otherSide = (s: Side): Side => (s === 'r' ? 'b' : 'r');

/** Kết quả ván ở thế hiện tại, theo thứ tự kiểm tra ở mục 6. Null nếu ván chưa kết thúc. */
export function boardResult(p: Position): XiangqiResult | null {
  // 1. Không còn nước hợp lệ: thua (chiếu hết hoặc bí nước).
  if (p.legalMoves().length === 0) {
    const winner = sideOf(p.side ^ 8);
    return p.inCheck() ? { kind: 'checkmate', winner } : { kind: 'stalemate', winner };
  }
  // 2. Lặp nước: thế hiện tại xuất hiện lần thứ 3.
  const n = p.hist.length - 1;
  const seen: number[] = [];
  for (let i = n; i >= 0; i -= 2) if (p.hist[i] === p.hash) seen.push(i);
  if (seen.length >= 3) {
    const first = seen[seen.length - 1];
    const checker = p.perpetualChecker(first);
    if (checker >= 0) return { kind: 'perpetual', winner: sideOf(checker ^ 8) };
    return { kind: 'draw', reason: 'repetition' };
  }
  // 3. Cả hai bên hết quân tấn công.
  if (!p.hasAttackers(RED) && !p.hasAttackers(BLACK)) return { kind: 'draw', reason: 'no-attackers' };
  // 4. 100 ply không ăn quân.
  if (p.half >= 100) return { kind: 'draw', reason: 'fifty' };
  return null;
}

// ───────────────────────────── Ký hiệu nước đi (mục 8) ─────────────────────────────

const LETTER: Record<number, string> = {
  [KING]: 'Tg',
  [ADVISOR]: 'S',
  [ELEPHANT]: 'T',
  [KNIGHT]: 'M',
  [ROOK]: 'X',
  [CANNON]: 'P',
  [PAWN]: 'B',
};

/** Số cột theo góc nhìn của bên đi (1..9, từ phải sang trái). */
const colNumber = (x: number, color: number) => (color === RED ? 9 - x : x + 1);

/**
 * Ký hiệu kiểu Việt Nam, ví dụ "P2-5", "M8.7", "Xt/1". Gọi trước khi đi nước `m`.
 * Cờ úp: quân úp ghi theo quân ở vị trí xuất phát, thêm "Úp" và quân lật ra nếu nước có ghi, ví dụ "Úp X1.1 → Pháo".
 */
export function notation(p: Position, m: number): string {
  const from = moveFrom(m);
  const to = moveTo(m);
  const pc = p.b[from];
  const color = pc & 8;
  const type = pc & 7;
  const fx = fileOf(from);
  const fy = rankOf(from);
  const tx = fileOf(to);
  const ty = rankOf(to);

  // Các quân cùng loại trên cùng cột, xếp từ trước (gần đối phương) ra sau.
  const same: number[] = [];
  for (let y = 0; y < 10; y++) if (p.b[sq(fx, y)] === pc) same.push(y);
  same.sort((a, c) => (color === RED ? c - a : a - c));
  let where = String(colNumber(fx, color));
  if (same.length === 2) where = same[0] === fy ? 't' : 's';
  else if (same.length >= 3) {
    const names = same.length === 3 ? ['t', 'g', 's'] : same.length === 4 ? ['t', 'tg', 'sg', 's'] : ['t', 'tg', 'g', 'sg', 's'];
    where = names[same.indexOf(fy)];
  }

  const dy = (ty - fy) * forward(color);
  let text: string;
  if (dy === 0) text = `${LETTER[type]}${where}-${colNumber(tx, color)}`;
  else {
    const sign = dy > 0 ? '.' : '/';
    const straight = type === KING || type === ROOK || type === CANNON || type === PAWN;
    text = `${LETTER[type]}${where}${sign}${straight ? Math.abs(dy) : colNumber(tx, color)}`;
  }
  if (!(pc & HIDDEN)) return text;
  const shown = moveReveal(m);
  return shown ? `Úp ${text} → ${PIECE_NAME[shown]}` : `Úp ${text}`;
}

// ───────────────────────────── AI: đánh giá ─────────────────────────────

/** Điểm vị trí theo góc nhìn bên Đỏ (y = 0 là hàng đáy của Đỏ). Bên Đen lấy đối xứng y → 9 − y. */
function positional(type: number, x: number, y: number, endgame: boolean): number {
  const center = 4 - Math.abs(x - 4); // 0 ở mép, 4 ở cột giữa
  switch (type) {
    case PAWN:
      if (y <= 4) return y === 4 ? 10 : 0;
      // Qua sông: Tốt có giá trị gấp đôi, càng gần cung đối phương càng tốt; tốt lụt (hàng cuối) kém.
      if (y === 9) return 40;
      return 100 + (y - 5) * 15 + center * 8;
    case KNIGHT:
      return center * 6 + Math.min(y, 7) * 5 - (x === 0 || x === 8 ? 15 : 0);
    case CANNON:
      return (x === 4 ? 20 : 0) + (y === 2 || y === 7 ? 5 : 0) + (endgame ? -40 : 0);
    case ROOK:
      return center * 3 + (y >= 5 ? 10 : 0);
    case KING:
      return y === 0 ? 5 : 0;
    default:
      return 0;
  }
}

/** Cờ úp: điểm vị trí trung bình của một quân chưa rõ ở (x, y) (góc nhìn bên `color`), theo túi quân chưa lật. */
function expectedPositional(p: Position, color: number, x: number, y: number, endgame: boolean): number {
  const n = p.poolCount[color ? 1 : 0];
  if (!n) return 0;
  let sum = 0;
  for (let t = ADVISOR; t <= PAWN; t++) {
    const k = p.pool[color | t];
    if (k) sum += k * positional(t, x, y, endgame);
  }
  return Math.round(sum / n);
}

export function evaluate(p: Position): number {
  let score = 0;
  let pieces = 0;
  for (let s = 0; s < 90; s++) {
    const pc = p.b[s];
    if (pc && (pc & 7) !== PAWN && (pc & 7) !== KING) pieces++;
  }
  const endgame = pieces <= 6;
  // Cờ úp: quân úp tính bằng giá trị trung bình của túi quân chưa lật bên đó (docs/luat-co-up.md mục 8).
  const hiddenRed = p.up ? p.hiddenValue(RED) : 0;
  const hiddenBlack = p.up ? p.hiddenValue(BLACK) : 0;
  for (let s = 0; s < 90; s++) {
    const pc = p.b[s];
    if (!pc) continue;
    const type = pc & 7;
    const red = (pc & 8) === RED;
    const x = fileOf(s);
    const y = red ? rankOf(s) : 9 - rankOf(s);
    let v: number;
    if (pc & HIDDEN) {
      v = red ? hiddenRed : hiddenBlack;
      // Quân vừa lật mà máy chưa biết là gì (loại 0): cộng điểm vị trí trung bình theo túi quân chưa lật.
      if (type === 0) v += expectedPositional(p, pc & 8, x, y, endgame);
    } else v = VALUE[type] + positional(type, x, y, endgame);
    score += red ? v : -v;
  }
  return p.side === RED ? score : -score;
}

// ───────────────────────────── AI: tìm kiếm ─────────────────────────────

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
  history = new Int32Array(16 * 90 * 2);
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

  /** Giá trị quân để sắp nước ăn quân; quân úp lấy giá trị trung bình của túi (cờ úp). */
  private value(pc: number): number {
    return pc & HIDDEN ? this.p.hiddenValue(pc & 8) : VALUE[pc & 7];
  }

  private order(moves: number[], ply: number, first: number): void {
    const b = this.p.b;
    const score = (m: number) => {
      if (m === first) return 1e9;
      const victim = b[moveTo(m)];
      if (victim) return 1e8 + this.value(victim) * 10 - this.value(b[moveFrom(m)]) / 10;
      if (this.killers[ply][0] === m) return 9e7;
      if (this.killers[ply][1] === m) return 8e7;
      return this.history[b[moveFrom(m)] * 90 + moveTo(m)];
    };
    const scored = moves.map((m) => [score(m), m]);
    scored.sort((a, c) => c[0] - a[0]);
    for (let i = 0; i < moves.length; i++) moves[i] = scored[i][1];
  }

  /**
   * Thế cờ lặp lại trong lúc tìm: chiếu mãi thì bên chiếu thua, còn lại là hòa.
   * Trả về điểm theo góc nhìn bên tới lượt, hoặc null nếu không lặp.
   */
  private repetition(ply: number): number | null {
    const p = this.p;
    const n = p.hist.length - 1;
    const stop = Math.max(0, n - p.half);
    for (let i = n - 2; i >= stop; i -= 2) {
      if (p.hist[i] !== p.hash) continue;
      const checker = p.perpetualChecker(i);
      if (checker < 0) return 0;
      return checker === p.side ? -MATE + ply : MATE - ply;
    }
    return null;
  }

  /**
   * Độ sâu còn lại sau nước `m` (vừa đi). Cờ úp: máy không biết quân vừa lật là gì (nó thành quân chưa rõ,
   * đứng yên, tính giá trị trung bình), nên sau nước lật chỉ xét thêm 1 nước đáp trả rồi các nước ăn quân:
   * đủ thấy đòn chiếu bí ngay, mà không đánh giá sai các thế có nhiều quân chưa rõ (docs/luat-co-up.md mục 8).
   */
  private childDepth(m: number, depth: number): number {
    return this.p.b[moveTo(m)] & HIDDEN ? Math.min(depth - 1, 1) : depth - 1;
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
    const rep = this.repetition(ply);
    if (rep !== null) return rep;
    if (p.half >= 100) return 0;
    // Quá sâu (chuỗi chiếu rất dài): dừng, để không vượt kích thước bảng killers.
    if (ply >= MAX_PLY - 1) return evaluate(p);
    const inCheck = p.checks[p.checks.length - 1];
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
      const score = -this.search(this.childDepth(m, depth), -beta, -alpha, ply + 1);
      p.unmake();
      if (this.stopped) return 0;
      if (score > alpha) {
        alpha = score;
        bestMove = m;
        if (score >= beta) {
          this.ttKey[slot] = p.hash;
          this.ttMove[slot] = m;
          if (!p.b[moveTo(m)]) {
            const k = this.killers[ply];
            if (k[0] !== m) {
              k[1] = k[0];
              k[0] = m;
            }
            this.history[p.b[moveFrom(m)] * 90 + moveTo(m)] += depth * depth;
          }
          return beta;
        }
      }
    }
    // Không còn nước hợp lệ: thua (cờ tướng không có hòa do bí nước).
    if (legal === 0) return -MATE + ply;
    if (bestMove) {
      this.ttKey[slot] = p.hash;
      this.ttMove[slot] = bestMove;
    }
    return alpha;
  }

  root(maxDepth: number, timeMs: number, noise: number, rng: Rng): { move: number; score: number; depth: number } {
    const p = this.p;
    this.deadline = Date.now() + timeMs;
    const moves = p.legalMoves();
    if (moves.length === 0) return { move: -1, score: -MATE, depth: 0 };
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
        const a = noise ? -INF : alpha;
        const score = -this.search(this.childDepth(m, depth), -INF, -a, 1) + jitter.get(m)!;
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
      // Bị ngắt giữa chừng: nước tốt nhất cũ được xét đầu tiên, có nước khác vượt nó thì nước đó tốt hơn.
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

const LEVELS: Record<Difficulty, { depth: number; timeMs: number; noise: number }> = {
  easy: { depth: 1, timeMs: 300, noise: 150 },
  medium: { depth: 3, timeMs: 800, noise: 20 },
  hard: { depth: MAX_PLY / 2, timeMs: 1500, noise: 0 },
};

/** Thời gian nghĩ tối đa (ms) ở mỗi độ khó; khi bấm giờ, máy nghĩ không lâu hơn mức này. */
export function thinkTimeLimit(difficulty: Difficulty): number {
  return LEVELS[difficulty].timeMs;
}

/** Chọn nước cho bên tới lượt. Trả về -1 nếu không còn nước. Không làm thay đổi `p`. */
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
