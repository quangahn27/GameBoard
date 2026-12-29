'worklet';
// Suy luận Sudoku (docs/luat-sudoku.md mục 2 và 6): ứng viên, năm kỹ thuật, chấm bậc đề, chuỗi bước cho gợi ý, và
// đếm số lời giải. Bàn là mảng 81 số theo hàng từ trên trái, 0 là ô trống. Ứng viên của một ô là số nguyên 9 bit,
// bit d - 1 là số d.
//
// Chỉ thị 'worklet' ở trên: tạo đề chạy ở luồng riêng (xem libs/aiWorker.ts). Không đổi các hằng cấp module.

export const ALL_DIGITS = 0x1ff;

/** Hàng, cột, khối của từng ô, đều là chỉ số trong UNITS. */
const ROW_OF = Array.from({ length: 81 }, (_, i) => Math.floor(i / 9));
const COL_OF = Array.from({ length: 81 }, (_, i) => 9 + (i % 9));
const BOX_OF = Array.from({ length: 81 }, (_, i) => 18 + Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3));

/** 27 đơn vị: hàng 0–8, cột 9–17, khối 18–26. Mỗi đơn vị là 9 ô. */
export const UNITS = Array.from({ length: 27 }, (_, u) =>
  Array.from({ length: 81 }, (_, i) => i).filter((i) => ROW_OF[i] === u || COL_OF[i] === u || BOX_OF[i] === u),
);
/** Thứ tự tìm: khối trước (dễ nhìn hơn), rồi hàng, cột. */
const UNIT_ORDER = [18, 19, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

/** 20 ô cùng nhóm của từng ô. */
export const PEERS = Array.from({ length: 81 }, (_, i) =>
  Array.from({ length: 81 }, (_, j) => j).filter(
    (j) => j !== i && (ROW_OF[i] === ROW_OF[j] || COL_OF[i] === COL_OF[j] || BOX_OF[i] === BOX_OF[j]),
  ),
);

/** Số bit 1 của mọi số 9 bit. */
const BIT_COUNT = Array.from({ length: 512 }, (_, m) => {
  let n = 0;
  for (let x = m; x; x &= x - 1) n++;
  return n;
});

/** Các số trong một tập ứng viên, tăng dần. */
export function digitsOf(mask: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= 9; d++) if (mask & (1 << (d - 1))) out.push(d);
  return out;
}

/** Số duy nhất trong tập ứng viên có đúng một số. */
function onlyDigit(mask: number): number {
  return 32 - Math.clz32(mask);
}

/** Ứng viên của mọi ô, tính từ các số trên bàn. Ô đã điền là 0. */
export function candidatesOf(cells: number[]): number[] {
  return cells.map((v, i) => {
    if (v) return 0;
    let m = ALL_DIGITS;
    for (const p of PEERS[i]) if (cells[p]) m &= ~(1 << (cells[p] - 1));
    return m;
  });
}

// ── Đếm lời giải ──

/**
 * Tìm lời giải bằng cách thử, luôn chọn ô ít khả năng nhất. Dừng khi đủ `limit` lời giải. `pick(n)`: số ngẫu nhiên từ
 * 0 đến n - 1, để thử các số theo thứ tự ngẫu nhiên (tạo bàn đầy đủ); không có thì thử từ 1 đến 9.
 */
export function search(cells: number[], limit: number, pick?: (n: number) => number): { count: number; solution: number[] | null } {
  const a = cells.slice();
  const used = new Array<number>(27).fill(0);
  const empty: number[] = [];
  for (let i = 0; i < 81; i++) {
    if (!a[i]) {
      empty.push(i);
      continue;
    }
    const bit = 1 << (a[i] - 1);
    // Đề đã có số trùng thì không có lời giải.
    if ((used[ROW_OF[i]] | used[COL_OF[i]] | used[BOX_OF[i]]) & bit) return { count: 0, solution: null };
    used[ROW_OF[i]] |= bit;
    used[COL_OF[i]] |= bit;
    used[BOX_OF[i]] |= bit;
  }
  let count = 0;
  let solution: number[] | null = null;
  // Còn `left` ô trống, nằm ở đầu mảng `empty`. Trả về true khi đã đủ số lời giải cần tìm.
  const step = (left: number): boolean => {
    if (left === 0) {
      count++;
      solution ??= a.slice();
      return count >= limit;
    }
    let at = 0;
    let options = 0;
    let fewest = 10;
    for (let k = 0; k < left; k++) {
      const c = empty[k];
      const m = ALL_DIGITS & ~(used[ROW_OF[c]] | used[COL_OF[c]] | used[BOX_OF[c]]);
      if (BIT_COUNT[m] < fewest) {
        at = k;
        options = m;
        fewest = BIT_COUNT[m];
        if (fewest < 2) break;
      }
    }
    if (fewest === 0) return false;
    const i = empty[at];
    empty[at] = empty[left - 1];
    const order: number[] = [];
    for (let m = options; m; m &= m - 1) order.push(m & -m);
    if (pick) {
      for (let k = order.length - 1; k > 0; k--) {
        const j = pick(k + 1);
        const tmp = order[k];
        order[k] = order[j];
        order[j] = tmp;
      }
    }
    for (const bit of order) {
      a[i] = onlyDigit(bit);
      used[ROW_OF[i]] |= bit;
      used[COL_OF[i]] |= bit;
      used[BOX_OF[i]] |= bit;
      const done = step(left - 1);
      used[ROW_OF[i]] &= ~bit;
      used[COL_OF[i]] &= ~bit;
      used[BOX_OF[i]] &= ~bit;
      if (done) return true;
    }
    a[i] = 0;
    empty[left - 1] = empty[at];
    empty[at] = i;
    return false;
  };
  step(empty.length);
  return { count, solution };
}

/** Số lời giải của đề, đếm tới 2 thì dừng. */
export function countSolutions(cells: number[]): number {
  return search(cells, 2).count;
}

// ── Kỹ thuật 1 và 2: điền được một số ──

/** `hidden`: trong đơn vị `unit`, số `digit` chỉ còn một chỗ. `naked`: ô chỉ còn một số. */
export interface Placement {
  technique: 'hidden' | 'naked';
  unit: number | null;
  cell: number;
  digit: number;
  /** Với `hidden`: các ô có cùng số đó đang chặn những ô trống khác của đơn vị. */
  because: number[];
}

function findPlacement(cand: number[]): Placement | null {
  for (const u of UNIT_ORDER) {
    // `once`: số là ứng viên của ít nhất một ô. `twice`: của ít nhất hai ô.
    let once = 0;
    let twice = 0;
    for (const i of UNITS[u]) {
      twice |= once & cand[i];
      once |= cand[i];
    }
    const only = once & ~twice;
    if (!only) continue;
    const bit = only & -only;
    const cell = UNITS[u].find((i) => cand[i] & bit)!;
    return { technique: 'hidden', unit: u, cell, digit: onlyDigit(bit), because: [] };
  }
  const cell = cand.findIndex((m) => BIT_COUNT[m] === 1);
  return cell < 0 ? null : { technique: 'naked', unit: null, cell, digit: onlyDigit(cand[cell]), because: [] };
}

// ── Kỹ thuật 3 đến 5: loại ứng viên ──

/**
 * Một bước loại trừ: từ các ô `cells` của đơn vị `unit`, loại các số trong `removed`. `other`: hàng, cột hoặc khối bị
 * loại (chỉ với khóa ứng viên). `digits`: một số (khóa ứng viên) hoặc hai số (cặp).
 */
export interface Elimination {
  technique: 'lockedBox' | 'lockedLine' | 'nakedPair' | 'hiddenPair';
  unit: number;
  other: number | null;
  digits: number[];
  cells: number[];
  removed: Array<{ cell: number; digits: number[] }>;
}

export type Step = Placement | Elimination;

function collect(cand: number[], cells: number[], mask: (i: number) => number): Elimination['removed'] {
  const out: Elimination['removed'] = [];
  for (const i of cells) {
    const m = cand[i] & mask(i);
    if (m) out.push({ cell: i, digits: digitsOf(m) });
  }
  return out;
}

/** Khóa ứng viên: trong `unit`, số `digit` chỉ nằm ở phần chung với `other`. */
function lockedAt(cand: number[], unit: number, other: number, digit: number): Elimination | null {
  const bit = 1 << (digit - 1);
  const cells = UNITS[unit].filter((i) => cand[i] & bit);
  if (cells.length < 2 || cells.length > 3 || !cells.every((i) => UNITS[other].includes(i))) return null;
  const rest = UNITS[other].filter((i) => !cells.includes(i));
  const removed = collect(cand, rest, () => bit);
  return removed.length ? { technique: unit >= 18 ? 'lockedBox' : 'lockedLine', unit, other, digits: [digit], cells, removed } : null;
}

/** Cặp số lộ: hai ô `i`, `j` của `unit` có đúng hai ứng viên giống nhau. */
function nakedPairAt(cand: number[], unit: number, i: number, j: number): Elimination | null {
  const m = cand[i];
  if (m !== cand[j] || BIT_COUNT[m] !== 2) return null;
  const rest = UNITS[unit].filter((k) => k !== i && k !== j);
  const removed = collect(cand, rest, () => m);
  return removed.length ? { technique: 'nakedPair', unit, other: null, digits: digitsOf(m), cells: [i, j], removed } : null;
}

/** Cặp số ẩn: trong `unit`, hai số `d`, `e` chỉ nằm ở cùng hai ô. */
function hiddenPairAt(cand: number[], unit: number, d: number, e: number): Elimination | null {
  const bitD = 1 << (d - 1);
  const bitE = 1 << (e - 1);
  const cells = UNITS[unit].filter((i) => cand[i] & (bitD | bitE));
  if (cells.length !== 2 || !cells.every((i) => cand[i] & bitD && cand[i] & bitE)) return null;
  const removed = collect(cand, cells, () => ALL_DIGITS & ~(bitD | bitE));
  return removed.length ? { technique: 'hiddenPair', unit, other: null, digits: [d, e], cells, removed } : null;
}

/** Các cặp [khối, hàng hoặc cột] có ô chung. */
const CROSSINGS = Array.from({ length: 9 }, (_, b) =>
  [0, 1, 2].flatMap((k) => [
    [18 + b, Math.floor(b / 3) * 3 + k],
    [18 + b, 9 + (b % 3) * 3 + k],
  ]),
).flat();

function findElimination(cand: number[]): Elimination | null {
  for (const [box, line] of CROSSINGS)
    for (let d = 1; d <= 9; d++) {
      const e = lockedAt(cand, box, line, d);
      if (e) return e;
    }
  for (const [box, line] of CROSSINGS)
    for (let d = 1; d <= 9; d++) {
      const e = lockedAt(cand, line, box, d);
      if (e) return e;
    }
  for (const u of UNIT_ORDER) {
    const twos = UNITS[u].filter((i) => BIT_COUNT[cand[i]] === 2);
    for (let x = 0; x < twos.length; x++)
      for (let y = x + 1; y < twos.length; y++) {
        const e = nakedPairAt(cand, u, twos[x], twos[y]);
        if (e) return e;
      }
  }
  for (const u of UNIT_ORDER)
    for (let d = 1; d <= 8; d++)
      for (let k = d + 1; k <= 9; k++) {
        const e = hiddenPairAt(cand, u, d, k);
        if (e) return e;
      }
  return null;
}

function eliminate(cand: number[], e: Elimination): void {
  for (const r of e.removed) for (const d of r.digits) cand[r.cell] &= ~(1 << (d - 1));
}

/** Xét lại bước `e` trên bộ ứng viên khác: bước đó còn đúng không, và loại được những gì. */
function redo(cand: number[], e: Elimination): Elimination | null {
  if (e.technique === 'nakedPair') return nakedPairAt(cand, e.unit, e.cells[0], e.cells[1]);
  if (e.technique === 'hiddenPair') return hiddenPairAt(cand, e.unit, e.digits[0], e.digits[1]);
  return lockedAt(cand, e.unit, e.other!, e.digits[0]);
}

// ── Chấm bậc ──

/** 1: giải được chỉ bằng kỹ thuật 1 và 2. 2: phải dùng thêm kỹ thuật 3 đến 5. 0: năm kỹ thuật không giải hết được. */
export function gradeOf(given: number[]): 0 | 1 | 2 {
  const cand = candidatesOf(given);
  let left = given.filter((v) => !v).length;
  let grade: 1 | 2 = 1;
  while (left > 0) {
    const p = findPlacement(cand);
    if (p) {
      cand[p.cell] = 0;
      for (const j of PEERS[p.cell]) cand[j] &= ~(1 << (p.digit - 1));
      left--;
      continue;
    }
    const e = findElimination(cand);
    if (!e) return 0;
    eliminate(cand, e);
    grade = 2;
  }
  return grade;
}

// ── Gợi ý ──

/** Cách điền số `digit` vào ô `cell` từ bộ ứng viên này: khối, hàng, cột, rồi ô chỉ còn một số. null nếu chưa điền được. */
function placementAt(cand: number[], cell: number, digit: number): Placement | null {
  const bit = 1 << (digit - 1);
  if (!(cand[cell] & bit)) return null;
  for (const unit of [BOX_OF[cell], ROW_OF[cell], COL_OF[cell]]) {
    if (UNITS[unit].every((i) => i === cell || !(cand[i] & bit))) return { technique: 'hidden', unit, cell, digit, because: [] };
  }
  return cand[cell] === bit ? { technique: 'naked', unit: null, cell, digit, because: [] } : null;
}

/** Ít ô nhất có số `digit` mà vẫn chặn được mọi ô trống khác của đơn vị (trừ ô đã bị loại bằng suy luận). */
function blockersOf(cells: number[], p: Placement): number[] {
  if (p.unit === null) return [];
  let open = UNITS[p.unit].filter((i) => i !== p.cell && !cells[i]);
  const same = cells.flatMap((v, i) => (v === p.digit ? [i] : []));
  const out: number[] = [];
  for (;;) {
    let best = -1;
    let most = 0;
    for (const s of same) {
      const n = open.filter((i) => PEERS[s].includes(i)).length;
      if (n > most) {
        best = s;
        most = n;
      }
    }
    if (best < 0) return out;
    out.push(best);
    open = open.filter((i) => !PEERS[best].includes(i));
  }
}

/** Chạy lại các bước loại trừ `steps` từ đầu rồi điền ô `goal`. null nếu có bước không còn đúng hoặc không điền được. */
function replay(cells: number[], steps: Elimination[], goal: Placement): Step[] | null {
  const cand = candidatesOf(cells);
  const out: Step[] = [];
  for (const s of steps) {
    const e = redo(cand, s);
    if (!e) return null;
    eliminate(cand, e);
    out.push(e);
  }
  const p = placementAt(cand, goal.cell, goal.digit);
  return p ? [...out, { ...p, because: blockersOf(cells, p) }] : null;
}

/**
 * Bước suy luận tiếp theo từ các số trên bàn: các bước loại trừ cần thiết (nếu có), rồi một ô điền được. Đã bỏ những
 * bước loại trừ không cần cho ô cuối. null nếu bàn đã kín hoặc năm kỹ thuật không suy ra được. Các số trên bàn phải
 * đúng thì kết quả mới đúng.
 */
export function nextStep(cells: number[]): Step[] | null {
  const cand = candidatesOf(cells);
  let steps: Elimination[] = [];
  let goal = findPlacement(cand);
  while (!goal) {
    const e = findElimination(cand);
    if (!e) return null;
    eliminate(cand, e);
    steps.push(e);
    goal = findPlacement(cand);
  }
  for (let k = steps.length - 1; k >= 0; k--) {
    const fewer = steps.filter((_, i) => i !== k);
    if (replay(cells, fewer, goal)) steps = fewer;
  }
  return replay(cells, steps, goal);
}
