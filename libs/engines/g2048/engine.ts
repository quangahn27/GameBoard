// Luật 2048, ô mới tăng theo cấp (docs/luat-2048.md). Hàm thuần: mỗi nước trả về trạng thái mới, không sửa trạng thái cũ.
import { nextRng, rngValue } from '../../rng.ts';

export type Size = 4 | 5;
export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIRS: readonly Dir[] = ['up', 'right', 'down', 'left'];

export const GOAL = 2048;
export const MAX_UNDO = 3;
export const MAX_HINT = 3;
/** Ô lớn nhất đạt mốc này thì lên cấp 2; sau đó cứ gấp đôi là lên một cấp. */
export const FIRST_LEVEL_UP = 1024;

/** Phần của ván được lùi lại khi bấm "Đi lại". */
interface Snapshot {
  /** Giá trị từng ô theo hàng, từ trên trái; 0 là ô trống. */
  cells: number[];
  score: number;
  /** Trạng thái bộ sinh ngẫu nhiên: lùi cả nó, nên đi lại đúng hướng cũ thì ô mới ra y như cũ. */
  rng: number;
  /** Đã từng có ô 2048. */
  reached: boolean;
  /** Đã chọn "Chơi tiếp" sau khi thắng. */
  continued: boolean;
}

export interface State extends Snapshot {
  size: Size;
  undoLeft: number;
  /** Số lần gợi ý còn lại. Đi lại không trả lại lượt gợi ý. */
  hintLeft: number;
  /** Các thế trước, cũ nhất ở đầu; chỉ giữ đủ số lần đi lại còn lại. */
  history: Snapshot[];
}

/** `won`: vừa có ô 2048, chờ người chơi chọn chơi tiếp. `over`: hết nước. */
export type Status = 'playing' | 'won' | 'over';

/** Một ô trượt từ `from` tới `to`. `merged`: gộp với một ô khác ở `to`. */
export interface Slide {
  from: number;
  to: number;
  value: number;
  merged: boolean;
}

export interface MoveResult {
  state: State;
  slides: Slide[];
  /** Các ô được nâng lên giá trị nhỏ nhất của cấp (sau khi trượt, trước khi thêm ô mới). */
  raised: number[];
  /** Ô mới thêm sau khi trượt. */
  spawn: { cell: number; value: number };
  /** Điểm cộng thêm trong nước này. */
  gained: number;
}

export const maxTile = (cells: number[]): number => cells.reduce((a, b) => (b > a ? b : a), 0);

/** Cấp, tính từ ô lớn nhất trên bàn: dưới 1024 là cấp 1, 1024 là cấp 2, 2048 là cấp 3… */
export function levelOf(cells: number[]): number {
  return Math.max(1, Math.log2(maxTile(cells) / FIRST_LEVEL_UP) + 2);
}

/** Giá trị nhỏ của ô mới ở một cấp (90%); giá trị lớn gấp đôi (10%). Cấp 1: 2 và 4, cấp 2: 4 và 8… */
export const spawnValue = (level: number): number => 2 ** level;

/**
 * Thêm một ô mới theo cấp hiện tại của bàn vào một ô trống ngẫu nhiên: giá trị nhỏ (90%) hoặc gấp đôi (10%).
 * `cells` bị sửa tại chỗ.
 */
function addTile(cells: number[], rng: number): { cell: number; value: number; rng: number } {
  const empty: number[] = [];
  cells.forEach((v, i) => {
    if (!v) empty.push(i);
  });
  const r1 = nextRng(rng);
  const r2 = nextRng(r1);
  const small = spawnValue(levelOf(cells));
  const value = rngValue(r1) < 0.9 ? small : small * 2;
  const cell = empty[Math.floor(rngValue(r2) * empty.length)];
  cells[cell] = value;
  return { cell, value, rng: r2 };
}

export function newGame(size: Size, seed: number): State {
  const cells = new Array<number>(size * size).fill(0);
  let rng = seed | 0;
  for (let i = 0; i < 2; i++) rng = addTile(cells, rng).rng;
  return { size, cells, score: 0, rng, reached: false, continued: false, undoLeft: MAX_UNDO, hintLeft: MAX_HINT, history: [] };
}

/** Ô thứ `p` (đếm từ mép phía vuốt) của hàng / cột thứ `line`. */
function cellAt(size: number, dir: Dir, line: number, p: number): number {
  switch (dir) {
    case 'left':
      return line * size + p;
    case 'right':
      return line * size + (size - 1 - p);
    case 'up':
      return p * size + line;
    case 'down':
      return (size - 1 - p) * size + line;
  }
}

/** Trượt và gộp, chưa thêm ô mới. */
function slide(cells: number[], size: number, dir: Dir): { cells: number[]; slides: Slide[]; gained: number; moved: boolean } {
  const out = new Array<number>(cells.length).fill(0);
  const slides: Slide[] = [];
  let gained = 0;
  let moved = false;
  for (let line = 0; line < size; line++) {
    /** Vị trí trống kế tiếp tính từ mép, và ô vừa đặt còn gộp được (mỗi ô chỉ gộp một lần). */
    let next = 0;
    let open: Slide | null = null;
    for (let p = 0; p < size; p++) {
      const from = cellAt(size, dir, line, p);
      const value = cells[from];
      if (!value) continue;
      if (open && open.value === value) {
        open.merged = true;
        slides.push({ from, to: open.to, value, merged: true });
        out[open.to] = value * 2;
        gained += value * 2;
        moved = true;
        open = null;
        continue;
      }
      const to = cellAt(size, dir, line, next++);
      open = { from, to, value, merged: false };
      slides.push(open);
      out[to] = value;
      if (to !== from) moved = true;
    }
  }
  return { cells: out, slides, gained, moved };
}

/** Còn ô trống, hoặc còn hai ô cạnh nhau cùng số. */
export function hasMoves(cells: number[], size: number): boolean {
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i]) return true;
    if (i % size < size - 1 && cells[i] === cells[i + 1]) return true;
    if (i + size < cells.length && cells[i] === cells[i + size]) return true;
  }
  return false;
}

export function statusOf(s: State): Status {
  if (s.reached && !s.continued) return 'won';
  return hasMoves(s.cells, s.size) ? 'playing' : 'over';
}

const snapshot = (s: State): Snapshot => ({
  cells: s.cells,
  score: s.score,
  rng: s.rng,
  reached: s.reached,
  continued: s.continued,
});

/** Vuốt về phía `dir`. null khi không ô nào nhúc nhích (không tính là nước đi) hoặc ván đang dừng. */
export function move(s: State, dir: Dir): MoveResult | null {
  if (statusOf(s) !== 'playing') return null;
  const r = slide(s.cells, s.size, dir);
  if (!r.moved) return null;
  // Nâng các ô nhỏ hơn giá trị nhỏ nhất của cấp: không còn ô mới nào cùng số với chúng, để lại thì kẹt mãi trên bàn.
  const small = spawnValue(levelOf(r.cells));
  const raised: number[] = [];
  r.cells.forEach((v, i) => {
    if (v && v < small) {
      r.cells[i] = small;
      raised.push(i);
    }
  });
  const spawn = addTile(r.cells, s.rng);
  return {
    state: {
      size: s.size,
      cells: r.cells,
      score: s.score + r.gained,
      rng: spawn.rng,
      reached: s.reached || r.slides.some((x) => x.merged && x.value * 2 === GOAL),
      continued: s.continued,
      undoLeft: s.undoLeft,
      hintLeft: s.hintLeft,
      // Hết lượt đi lại thì không giữ thế cũ nữa (slice(-0) sẽ giữ tất cả).
      history: s.undoLeft > 0 ? [...s.history, snapshot(s)].slice(-s.undoLeft) : [],
    },
    slides: r.slides,
    raised,
    spawn: { cell: spawn.cell, value: spawn.value },
    gained: r.gained,
  };
}

/** Thắng rồi chơi tiếp. */
export function continueGame(s: State): State {
  return { ...s, continued: true };
}

/** Trừ một lượt gợi ý (gọi khi gợi ý hiện ra). */
export function spendHint(s: State): State {
  return { ...s, hintLeft: s.hintLeft - 1 };
}

/** Ván chưa có nước nào (đi rồi đi lại hết, hoặc đã xem gợi ý, thì vẫn tính là đã chơi). */
export function isFresh(s: State): boolean {
  return s.undoLeft === MAX_UNDO && s.hintLeft === MAX_HINT && s.history.length === 0;
}

export function canUndo(s: State): boolean {
  return s.undoLeft > 0 && s.history.length > 0;
}

export function undo(s: State): State {
  if (!canUndo(s)) return s;
  return { ...s, ...s.history[s.history.length - 1], undoLeft: s.undoLeft - 1, history: s.history.slice(0, -1) };
}

/** Hướng vuốt theo trục đi xa hơn; null nếu chưa đi đủ `min`. */
export function swipeDir(dx: number, dy: number, min: number): Dir | null {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (Math.max(ax, ay) < min) return null;
  if (ax >= ay) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const isTile = (v: unknown): boolean => v === 0 || (isInt(v) && v >= 2 && Number.isInteger(Math.log2(v)));

function isSnapshot(v: unknown, size: number): v is Snapshot {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Partial<Snapshot>;
  return (
    Array.isArray(s.cells) &&
    s.cells.length === size * size &&
    s.cells.every(isTile) &&
    isInt(s.score) &&
    s.score >= 0 &&
    isInt(s.rng) &&
    typeof s.reached === 'boolean' &&
    typeof s.continued === 'boolean'
  );
}

/** Đọc lại ván đã lưu; null nếu dữ liệu không đúng dạng. */
export function parseState(v: unknown): State | null {
  if (typeof v !== 'object' || v === null) return null;
  const s = v as Partial<State>;
  if (s.size !== 4 && s.size !== 5) return null;
  const size = s.size;
  if (!isSnapshot(v, size) || !isInt(s.undoLeft) || s.undoLeft < 0 || s.undoLeft > MAX_UNDO) return null;
  if (!Array.isArray(s.history) || s.history.length > s.undoLeft || !s.history.every((h) => isSnapshot(h, size))) return null;
  // Ván lưu từ bản chưa có gợi ý thì không có `hintLeft`.
  const hintLeft = s.hintLeft === undefined ? MAX_HINT : s.hintLeft;
  if (!isInt(hintLeft) || hintLeft < 0 || hintLeft > MAX_HINT) return null;
  return { ...(s as State), hintLeft };
}
