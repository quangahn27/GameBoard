// Ván Sudoku: điền, xóa, ghi chú, Đi lại, số trùng, ô sai, gợi ý (docs/luat-sudoku.md mục 4 đến 6). Hàm thuần: không
// có tác dụng thì trả về đúng trạng thái cũ.
import type { Difficulty, Puzzle } from './generate.ts';
import { PEERS, type Step, UNITS, nextStep } from './logic.ts';

export type { Difficulty, Puzzle } from './generate.ts';

/** Một thao tác đã làm, để Đi lại: ô `cell` trước đó có số `value`, và ghi chú cũ của các ô bị đổi. */
interface Change {
  cell: number;
  value: number;
  notes: Array<[cell: number, mask: number]>;
}

export interface State {
  difficulty: Difficulty;
  /** Kiểu "Báo sai ngay". */
  instant: boolean;
  /** Đề, 0 là ô trống. */
  given: number[];
  solution: number[];
  /** Số trên bàn, gồm cả ô cho sẵn. */
  cells: number[];
  /** Ghi chú của từng ô: bit d - 1 là số d. */
  notes: number[];
  history: Change[];
  /** Các ô sai đang được đánh dấu sau khi bấm "Xem ô sai". */
  marked: number[];
  /** Đã bấm Gợi ý hoặc Xem ô sai: không tính kỷ lục. Đi lại không xóa được. */
  helped: boolean;
}

export function newGame(difficulty: Difficulty, instant: boolean, { given, solution }: Puzzle): State {
  return {
    difficulty,
    instant,
    given: given.slice(),
    solution: solution.slice(),
    cells: given.slice(),
    notes: new Array<number>(81).fill(0),
    history: [],
    marked: [],
    helped: false,
  };
}

export const isWon = (s: State): boolean => s.cells.every((v, i) => v === s.solution[i]);
export const isFull = (s: State): boolean => s.cells.every((v) => v > 0);
/** Chưa điền, ghi chú hay dùng trợ giúp gì. */
export const isFresh = (s: State): boolean => !s.history.length && !s.helped;
/** Thắng thì có được tính kỷ lục không. */
export const isClean = (s: State): boolean => !s.helped && !s.instant;

/** Các ô đã điền khác lời giải. */
export function wrongCells(s: State): number[] {
  return s.cells.flatMap((v, i) => (v && v !== s.solution[i] ? [i] : []));
}

/** Các ô đang trùng số với một ô cùng nhóm, kể cả ô cho sẵn. */
export function conflictsOf(cells: number[]): Set<number> {
  return new Set(cells.flatMap((v, i) => (v && PEERS[i].some((p) => cells[p] === v) ? [i] : [])));
}

/** Số ở ô `cell` có đang bị tô đỏ không: trùng số, hoặc khác lời giải ở kiểu "Báo sai ngay". */
export function showsError(s: State, cell: number): boolean {
  const v = s.cells[cell];
  return v > 0 && (PEERS[cell].some((p) => s.cells[p] === v) || (s.instant && v !== s.solution[cell]));
}

/** Số lượng còn thiếu của từng số 1 đến 9 (phần tử 0 là của số 1). */
export function missingOf(cells: number[]): number[] {
  return Array.from({ length: 9 }, (_, k) => Math.max(0, 9 - cells.filter((v) => v === k + 1).length));
}

/** Phần trăm ô trống của đề đã điền (làm tròn xuống). */
export function progressOf(s: State): number {
  const blank = s.given.filter((v) => !v).length;
  return Math.floor((100 * (blank - s.cells.filter((v) => !v).length)) / blank);
}

/** Đổi số của ô `cell` thành `value` và ghi chú thành `notes`, ghi lại để Đi lại. */
function change(s: State, cell: number, value: number, notes: number[]): State {
  const cells = s.cells.slice();
  cells[cell] = value;
  const old: Change['notes'] = s.notes.flatMap((m, i) => (m !== notes[i] ? [[i, m] as [number, number]] : []));
  return {
    ...s,
    cells,
    notes,
    history: [...s.history, { cell, value: s.cells[cell], notes: old }],
    marked: s.marked.filter((i) => i !== cell),
  };
}

const canEdit = (s: State, cell: number | null): cell is number => cell !== null && !s.given[cell] && !isWon(s);

/** Bấm phím số `digit` khi đang chọn ô `cell`; `noting`: nút Ghi chú đang bật. */
export function pressDigit(s: State, cell: number | null, digit: number, noting: boolean): State {
  if (!canEdit(s, cell)) return s;
  const bit = 1 << (digit - 1);
  const notes = s.notes.slice();
  if (noting) {
    if (s.cells[cell]) return s;
    notes[cell] ^= bit;
    return change(s, cell, 0, notes);
  }
  if (s.cells[cell] === digit) return change(s, cell, 0, notes);
  // Kể cả khi điền sai: chỉ xóa ghi chú khi điền đúng thì thành ra báo cho người chơi biết số đó sai.
  notes[cell] = 0;
  for (const p of PEERS[cell]) notes[p] &= ~bit;
  return change(s, cell, digit, notes);
}

/** Nút Xóa: xóa số, hoặc toàn bộ ghi chú của ô. */
export function erase(s: State, cell: number | null): State {
  if (!canEdit(s, cell) || (!s.cells[cell] && !s.notes[cell])) return s;
  const notes = s.notes.slice();
  notes[cell] = 0;
  return change(s, cell, 0, notes);
}

export const canUndo = (s: State): boolean => s.history.length > 0 && !isWon(s);

export function undo(s: State): State {
  if (!canUndo(s)) return s;
  const last = s.history[s.history.length - 1];
  const cells = s.cells.slice();
  const notes = s.notes.slice();
  cells[last.cell] = last.value;
  for (const [i, mask] of last.notes) notes[i] = mask;
  return { ...s, cells, notes, history: s.history.slice(0, -1), marked: s.marked.filter((i) => i !== last.cell) };
}

/** Nút "Xem ô sai" khi đã kín bàn. */
export function revealWrong(s: State): State {
  const marked = wrongCells(s);
  return isFull(s) && marked.length ? { ...s, marked, helped: true } : s;
}

// ── Gợi ý ──

/** `wrong`: ô đang điền sai. `steps`: các bước loại trừ (có thể không có) rồi tới ô điền được. */
export type Hint = { kind: 'wrong'; cell: number } | { kind: 'steps'; steps: Step[] };

/** Ô sai trước (ưu tiên ô đang chọn), rồi tới bước suy luận tiếp theo. null khi đã thắng. */
export function findHint(s: State, selected: number | null): Hint | null {
  if (isWon(s)) return null;
  const wrong = wrongCells(s);
  if (wrong.length) return { kind: 'wrong', cell: selected !== null && wrong.includes(selected) ? selected : wrong[0] };
  const steps = nextStep(s.cells);
  return steps && { kind: 'steps', steps };
}

const unitName = (u: number): string => (u < 9 ? 'hàng' : u < 18 ? 'cột' : 'khối');

/** Lời giải thích một bước gợi ý (mục 6). */
export function explain(step: Step): string {
  if ('digit' in step) {
    return step.unit === null ? `Ô này chỉ còn điền được số ${step.digit}` : `Trong ${unitName(step.unit)} này, số ${step.digit} chỉ còn một chỗ`;
  }
  const [d, e] = step.digits;
  const name = unitName(step.unit);
  if (step.technique === 'lockedBox') {
    const line = `${unitName(step.other!)} ${(step.other! % 9) + 1}`;
    return `Trong khối này, số ${d} chỉ nằm ở ${line}, nên các ô khác của ${line} không thể là ${d}`;
  }
  if (step.technique === 'lockedLine') {
    return `Ở ${name} ${(step.unit % 9) + 1}, số ${d} chỉ nằm trong một khối, nên các ô khác của khối đó không thể là ${d}`;
  }
  if (step.technique === 'nakedPair') return `Hai ô khoanh chỉ có thể là ${d} và ${e}, nên các ô khác của ${name} không thể là ${d} hoặc ${e}`;
  return `Trong ${name} này, ${d} và ${e} chỉ nằm ở hai ô khoanh, nên hai ô đó không thể là số khác`;
}

// ── Đọc lại ván đã lưu ──

const isGrid = (v: unknown, max: number): v is number[] =>
  Array.isArray(v) && v.length === 81 && v.every((x) => Number.isInteger(x) && x >= 0 && x <= max);
const isCell = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 81;

function isChange(v: unknown): v is Change {
  if (typeof v !== 'object' || v === null) return false;
  const c = v as Partial<Change>;
  return (
    isCell(c.cell) &&
    Number.isInteger(c.value) &&
    c.value! >= 0 &&
    c.value! <= 9 &&
    Array.isArray(c.notes) &&
    c.notes.every((n) => Array.isArray(n) && n.length === 2 && isCell(n[0]) && Number.isInteger(n[1]) && n[1] >= 0 && n[1] <= 0x1ff)
  );
}

/** null nếu dữ liệu không đúng dạng. */
export function parseState(v: unknown): State | null {
  if (typeof v !== 'object' || v === null) return null;
  const s = v as Partial<State>;
  if (s.difficulty !== 'easy' && s.difficulty !== 'medium' && s.difficulty !== 'hard') return null;
  if (typeof s.instant !== 'boolean' || typeof s.helped !== 'boolean') return null;
  const { given, solution, cells } = s;
  if (!isGrid(given, 9) || !isGrid(solution, 9) || !isGrid(cells, 9) || !isGrid(s.notes, 0x1ff)) return null;
  if (!UNITS.every((u) => new Set(u.map((i) => solution[i])).size === 9) || solution.includes(0)) return null;
  if (!given.includes(0) || !given.every((g, i) => !g || (g === solution[i] && g === cells[i]))) return null;
  if (!Array.isArray(s.marked) || !s.marked.every(isCell) || !Array.isArray(s.history) || !s.history.every(isChange)) return null;
  return s as State;
}
