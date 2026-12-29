// Luật dò mìn, bộ suy luận, tạo bàn "Không cần đoán" và gợi ý (docs/luat-do-min.md). Hàm thuần.
import { nextRng, rngValue } from '../../rng.ts';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Config {
  cols: number;
  rows: number;
  mines: number;
}

/** Bàn dọc vừa màn hình điện thoại, mật độ mìn gần như bàn chuẩn 9×9, 16×16, 30×16. */
export const CONFIGS: Record<Difficulty, Config> = {
  easy: { cols: 9, rows: 9, mines: 10 },
  medium: { cols: 10, rows: 14, mines: 22 },
  hard: { cols: 12, rows: 18, mines: 45 },
};

export const CLOSED = 0;
export const OPEN = 1;
export const FLAG = 2;

/** `ready`: chưa chạm ô nào, chưa có mìn trên bàn. */
export type Status = 'ready' | 'playing' | 'won' | 'lost';

export interface State {
  difficulty: Difficulty;
  /** Kiểu bàn "Không cần đoán". */
  noGuess: boolean;
  seed: number;
  /** CLOSED, OPEN hoặc FLAG của từng ô, theo hàng từ trên trái. */
  cells: number[];
  /** Các ô có mìn, tăng dần; rỗng khi `ready`. */
  mines: number[];
  status: Status;
  /** Ô mìn vừa trúng khi thua. */
  hit: number | null;
  /** Kiểu "Không cần đoán" mà thử đủ số lần vẫn không ra bàn suy luận được hết (gần như không xảy ra). */
  mayGuess: boolean;
  /** Đã dùng gợi ý: không tính kỷ lục. */
  helped: boolean;
}

const neighborCache = new Map<string, number[][]>();

/** Các ô kề (tối đa 8) của từng ô. */
export function neighborsOf({ cols, rows }: Pick<Config, 'cols' | 'rows'>): number[][] {
  const key = `${cols}x${rows}`;
  let all = neighborCache.get(key);
  if (!all) {
    all = Array.from({ length: cols * rows }, (_, i) => {
      const x = i % cols;
      const y = Math.floor(i / cols);
      const out: number[] = [];
      for (let ny = Math.max(0, y - 1); ny <= Math.min(rows - 1, y + 1); ny++)
        for (let nx = Math.max(0, x - 1); nx <= Math.min(cols - 1, x + 1); nx++)
          if (nx !== x || ny !== y) out.push(ny * cols + nx);
      return out;
    });
    neighborCache.set(key, all);
  }
  return all;
}

/** Số mìn quanh từng ô; ô có mìn là -1. */
export function numbersOf(cfg: Config, mines: number[]): number[] {
  const near = neighborsOf(cfg);
  const out = new Array<number>(cfg.cols * cfg.rows).fill(0);
  for (const m of mines) for (const j of near[m]) out[j]++;
  for (const m of mines) out[m] = -1;
  return out;
}

// ── Bộ suy luận ──

/** Phần người chơi nhìn thấy: số của ô đã mở, -1 là ô chưa mở. Bộ suy luận chỉ nhận chừng này. */
export interface View extends Config {
  nums: ArrayLike<number>;
}

/** Điều đã suy ra về ô chưa mở. */
const UNKNOWN = 0;
const SAFE = 1;
const MINE = 2;

/** `single`: từ một số. `pair`: so hai số gần nhau. `count`: đếm số mìn còn lại trên cả bàn. */
export type Rule = 'single' | 'pair' | 'count';

export interface Deduction {
  /** Các ô kết luận được (khác rỗng) và chúng là mìn hay an toàn. */
  cells: number[];
  mine: boolean;
  /** Các ô số dùng để suy ra. */
  from: number[];
  rule: Rule;
}

/**
 * Một bước suy luận mới từ phần nhìn thấy `view` và những điều đã suy ra `known`; null nếu không suy ra thêm được gì.
 * `start`: quét các ô số bắt đầu từ ô này (bộ giải quét tiếp từ chỗ vừa suy ra được, đỡ quét lại từ đầu).
 */
export function deduce(view: View, known: Uint8Array, start = 0): Deduction | null {
  const { cols, nums } = view;
  const near = neighborsOf(view);
  const n = nums.length;
  const pending: Array<{ at: number; cells: number[]; need: number }> = [];
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n;
    if (nums[i] < 0) continue;
    const cells: number[] = [];
    let need = nums[i];
    for (const j of near[i]) {
      if (nums[j] !== -1) continue;
      if (known[j] === MINE) need--;
      else if (known[j] === UNKNOWN) cells.push(j);
    }
    if (!cells.length) continue;
    if (need === 0) return { cells, mine: false, from: [i], rule: 'single' };
    if (need === cells.length) return { cells, mine: true, from: [i], rule: 'single' };
    pending.push({ at: i, cells, need });
  }

  // Hai số gần nhau có chung ô chưa mở: từ số `a` biết phần chung chứa ít nhất / nhiều nhất bao nhiêu mìn, suy ra
  // phần riêng của số `b`.
  for (const a of pending) {
    for (const b of pending) {
      if (a === b) continue;
      if (Math.abs((a.at % cols) - (b.at % cols)) > 2 || Math.abs(Math.floor(a.at / cols) - Math.floor(b.at / cols)) > 2) continue;
      const own = b.cells.filter((c) => !a.cells.includes(c));
      const shared = b.cells.length - own.length;
      if (!own.length || !shared) continue;
      const least = Math.max(0, a.need - (a.cells.length - shared));
      const most = Math.min(shared, a.need);
      if (b.need === least) return { cells: own, mine: false, from: [a.at, b.at], rule: 'pair' };
      if (b.need - most === own.length) return { cells: own, mine: true, from: [a.at, b.at], rule: 'pair' };
    }
  }

  const rest: number[] = [];
  let left = view.mines;
  for (let i = 0; i < n; i++) {
    if (nums[i] !== -1) continue;
    if (known[i] === MINE) left--;
    else if (known[i] === UNKNOWN) rest.push(i);
  }
  if (rest.length && left === 0) return { cells: rest, mine: false, from: [], rule: 'count' };
  if (rest.length && left === rest.length) return { cells: rest, mine: true, from: [], rule: 'count' };
  return null;
}

/** Mở ô `start` và lan ra quanh các ô số 0. `isOpen`: ô không cần mở nữa; `open`: đánh dấu đã mở. */
function flood(near: number[][], nums: number[], start: number, isOpen: (i: number) => boolean, open: (i: number) => void): void {
  const queue = [start];
  while (queue.length) {
    const i = queue.pop()!;
    if (isOpen(i)) continue;
    open(i);
    if (nums[i] === 0) for (const j of near[i]) if (!isOpen(j)) queue.push(j);
  }
}

/** Từ lần chạm đầu ở `first`, có suy luận được tới hết bàn không. */
export function solvable(cfg: Config, mines: number[], first: number): boolean {
  const near = neighborsOf(cfg);
  const nums = numbersOf(cfg, mines);
  const seen = new Int8Array(nums.length).fill(-1);
  const known = new Uint8Array(nums.length);
  const view: View = { ...cfg, nums: seen };
  let left = nums.length - mines.length;
  const reveal = (i: number) =>
    flood(near, nums, i, (k) => seen[k] !== -1, (k) => {
      seen[k] = nums[k];
      left--;
    });
  reveal(first);
  let start = first;
  while (left > 0) {
    const d = deduce(view, known, start);
    if (!d) return false;
    if (d.mine) for (const c of d.cells) known[c] = MINE;
    else d.cells.forEach(reveal);
    start = d.from[0] ?? 0;
  }
  return true;
}

// ── Tạo bàn ──

/** Số lần đặt mìn lại tối đa để có bàn "Không cần đoán" (đo được nhiều nhất vài chục lần). */
const MAX_TRIES = 500;

/** Đặt mìn sau lần chạm đầu ở `first`: tránh ô đó và các ô quanh nó. Cùng hạt, cùng `first` thì ra cùng bàn. */
export function placeMines(cfg: Config, first: number, seed: number, noGuess: boolean): { mines: number[]; mayGuess: boolean } {
  const banned = new Set([first, ...neighborsOf(cfg)[first]]);
  const free: number[] = [];
  for (let i = 0; i < cfg.cols * cfg.rows; i++) if (!banned.has(i)) free.push(i);
  let rng = seed | 0;
  let mines: number[] = [];
  for (let tries = 0; tries < (noGuess ? MAX_TRIES : 1); tries++) {
    for (let k = 0; k < cfg.mines; k++) {
      rng = nextRng(rng);
      const j = k + Math.floor(rngValue(rng) * (free.length - k));
      const tmp = free[k];
      free[k] = free[j];
      free[j] = tmp;
    }
    mines = free.slice(0, cfg.mines).sort((a, b) => a - b);
    if (noGuess && solvable(cfg, mines, first)) return { mines, mayGuess: false };
  }
  return { mines, mayGuess: noGuess };
}

// ── Ván chơi ──

export function newGame(difficulty: Difficulty, noGuess: boolean, seed: number): State {
  const { cols, rows } = CONFIGS[difficulty];
  return {
    difficulty,
    noGuess,
    seed,
    cells: new Array<number>(cols * rows).fill(CLOSED),
    mines: [],
    status: 'ready',
    hit: null,
    mayGuess: false,
    helped: false,
  };
}

/** Mở các ô `targets` (không có ô nào là mìn), rồi xét thắng. Ô có cờ không tự mở khi vùng trống lan tới. */
function reveal(s: State, targets: number[]): State {
  const cfg = CONFIGS[s.difficulty];
  const nums = numbersOf(cfg, s.mines);
  const cells = s.cells.slice();
  for (const i of targets) {
    flood(neighborsOf(cfg), nums, i, (k) => cells[k] !== CLOSED, (k) => {
      cells[k] = OPEN;
    });
  }
  const opened = cells.reduce((n, c) => n + (c === OPEN ? 1 : 0), 0);
  if (opened < cells.length - s.mines.length) return { ...s, cells };
  // Thắng: chỉ còn các ô mìn, tự cắm cờ nốt.
  return { ...s, cells: cells.map((c) => (c === CLOSED ? FLAG : c)), status: 'won' };
}

/** Mở ô `i`. Lần đầu thì đặt mìn trước. Ô đã mở hoặc có cờ thì không làm gì. */
export function openCell(s: State, i: number): State {
  if ((s.status !== 'ready' && s.status !== 'playing') || s.cells[i] !== CLOSED) return s;
  if (s.status === 'ready') {
    const placed = placeMines(CONFIGS[s.difficulty], i, s.seed, s.noGuess);
    return reveal({ ...s, ...placed, status: 'playing' }, [i]);
  }
  if (s.mines.includes(i)) return { ...s, status: 'lost', hit: i };
  return reveal(s, [i]);
}

/**
 * Ván "Không cần đoán" đã mở sẵn vùng ở giữa bàn: vị trí mìn phụ thuộc lần chạm đầu, nên đề của thử thách hằng ngày
 * phải chạm sẵn thì mọi máy mới cùng một bàn.
 */
export function newOpenedGame(difficulty: Difficulty, seed: number): State {
  const { cols, rows } = CONFIGS[difficulty];
  return openCell(newGame(difficulty, true, seed), Math.floor(rows / 2) * cols + Math.floor(cols / 2));
}

/** Cắm hoặc bỏ cờ ở ô chưa mở. */
export function toggleFlag(s: State, i: number): State {
  if ((s.status !== 'ready' && s.status !== 'playing') || s.cells[i] === OPEN) return s;
  const cells = s.cells.slice();
  cells[i] = cells[i] === FLAG ? CLOSED : FLAG;
  return { ...s, cells };
}

/** Mở nhanh quanh ô số `i` đã đủ cờ: mở các ô còn lại quanh nó. Cờ cắm sai thì có thể trúng mìn. */
export function openAround(s: State, i: number): State {
  if (s.status !== 'playing' || s.cells[i] !== OPEN) return s;
  const cfg = CONFIGS[s.difficulty];
  const near = neighborsOf(cfg)[i];
  const flags = near.filter((j) => s.cells[j] === FLAG).length;
  const closed = near.filter((j) => s.cells[j] === CLOSED);
  if (!closed.length || flags !== numbersOf(cfg, s.mines)[i]) return s;
  const bombs = closed.filter((j) => s.mines.includes(j));
  if (!bombs.length) return reveal(s, closed);
  return { ...reveal(s, closed.filter((j) => !bombs.includes(j))), status: 'lost', hit: bombs[0] };
}

/** Nút dưới bàn: chạm thì mở ô hay cắm cờ. */
export type TapMode = 'open' | 'flag';

/** Chạm ô `i` (docs/luat-do-min.md mục 4). Trả về đúng `s` nếu không có tác dụng. */
export function tapCell(s: State, i: number, mode: TapMode): State {
  if (s.cells[i] === OPEN) return openAround(s, i);
  return mode === 'open' ? openCell(s, i) : toggleFlag(s, i);
}

/** Giữ ô `i`: ngược với chạm. Ô đã mở thì giữ không khác gì chạm nên không xét ở đây. */
export function holdCell(s: State, i: number, mode: TapMode): State {
  return s.cells[i] === OPEN ? s : tapCell(s, i, mode === 'open' ? 'flag' : 'open');
}

/** Số mìn trừ số cờ (âm khi cắm thừa). */
export function minesLeft(s: State): number {
  return CONFIGS[s.difficulty].mines - s.cells.reduce((n, c) => n + (c === FLAG ? 1 : 0), 0);
}

/** Phần trăm ô an toàn đã mở (làm tròn xuống). */
export function progressOf(s: State): number {
  const safe = s.cells.length - CONFIGS[s.difficulty].mines;
  return Math.floor((100 * s.cells.reduce((n, c) => n + (c === OPEN ? 1 : 0), 0)) / safe);
}

// ── Gợi ý ──

export interface Hint {
  /** Ô an toàn. */
  cell: number;
  /** Các ô đã mở dùng để suy ra. */
  from: number[];
  /** Các ô chắc chắn có mìn quanh `from`, để người chơi thấy vì sao. */
  mines: number[];
  /** `guess`: không suy ra được từ các số đang hiện, app dùng vị trí mìn để chỉ một ô an toàn. */
  rule: Rule | 'guess';
  /** Người chơi đang cắm cờ sai ở ô đó. */
  wrongFlag: boolean;
}

/** Một ô an toàn, kèm lý do. Không dựa vào cờ của người chơi, vì cờ có thể sai. */
export function findHint(s: State): Hint | null {
  if (s.status !== 'playing') return null;
  const cfg = CONFIGS[s.difficulty];
  const nums = numbersOf(cfg, s.mines);
  const view: View = { ...cfg, nums: nums.map((v, i) => (s.cells[i] === OPEN ? v : -1)) };
  const known = new Uint8Array(nums.length);
  const near = neighborsOf(cfg);
  const hint = (cell: number, from: number[], rule: Hint['rule']): Hint => ({
    cell,
    from,
    mines: [...new Set(from.flatMap((i) => near[i].filter((j) => known[j] === MINE)))],
    rule,
    wrongFlag: s.cells[cell] === FLAG,
  });
  for (;;) {
    const d = deduce(view, known);
    if (!d) break;
    if (!d.mine) return hint(d.cells[0], d.from, d.rule);
    for (const c of d.cells) known[c] = MINE;
  }
  const safe = nums.flatMap((v, i) => (v >= 0 && s.cells[i] !== OPEN ? [i] : []));
  // Ưu tiên ô nằm cạnh vùng đã mở, để mở ra là có ích ngay.
  const cell = safe.find((i) => near[i].some((j) => s.cells[j] === OPEN)) ?? safe[0];
  return cell === undefined ? null : hint(cell, [], 'guess');
}

// ── Đọc lại ván đã lưu ──

const STATUSES: readonly unknown[] = ['ready', 'playing', 'won', 'lost'];

/** null nếu dữ liệu không đúng dạng. */
export function parseState(v: unknown): State | null {
  if (typeof v !== 'object' || v === null) return null;
  const s = v as Partial<State>;
  if (s.difficulty !== 'easy' && s.difficulty !== 'medium' && s.difficulty !== 'hard') return null;
  const { cols, rows, mines } = CONFIGS[s.difficulty];
  const total = cols * rows;
  const isCell = (x: unknown) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < total;
  if (!Array.isArray(s.cells) || s.cells.length !== total || !s.cells.every((c) => c === CLOSED || c === OPEN || c === FLAG)) return null;
  if (!Array.isArray(s.mines) || !s.mines.every(isCell) || new Set(s.mines).size !== s.mines.length) return null;
  if (!STATUSES.includes(s.status) || s.mines.length !== (s.status === 'ready' ? 0 : mines)) return null;
  if (s.status === 'playing' && s.mines.some((m) => s.cells![m] === OPEN)) return null;
  if (typeof s.seed !== 'number' || !(s.hit === null || isCell(s.hit))) return null;
  if (typeof s.noGuess !== 'boolean' || typeof s.mayGuess !== 'boolean' || typeof s.helped !== 'boolean') return null;
  return s as State;
}
