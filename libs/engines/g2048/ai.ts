'worklet';
// Gợi ý cho 2048 (docs/luat-2048.md mục 5.2 và 7): tìm hướng vuốt tốt nhất bằng expectimax. Lượt người chơi lấy hướng
// có điểm cao nhất, lượt ra ô mới lấy trung bình theo xác suất (giá trị nhỏ 90%, gấp đôi 10%).
// File chạy trong worklet (luồng AI): hàm/hằng phải được khai báo TRƯỚC hàm dùng nó (xem libs/aiWorker.ts).
import type { Dir, Size } from './engine.ts';

// Trong file này mỗi ô là "bậc" của nó so với cấp: ô mới nhỏ là 1, gấp đôi là 2…, 0 là ô trống. Nhờ vậy cấp nào cũng
// như nhau: có ô bậc RISE thì lên cấp, mọi bậc giảm 1 (ô nhỏ nhất giữ ở 1, chính là phần nâng ô). Bậc luôn dưới 10
// nên một hàng viết được thành số có 4 hoặc 5 chữ số, dùng làm chỗ tra bảng điểm.
const RISE = 10;
const DIRS: readonly Dir[] = ['up', 'right', 'down', 'left'];
/** Điểm khi hết nước: phải thấp hơn hẳn mọi bàn còn đi được, kể cả bàn lộn xộn nhất. */
const LOST = -5000000;
/** Nhánh có xác suất nhỏ hơn mức này thì không tính sâu thêm. */
const MIN_CHANCE = 0.002;

/** Giá trị trên bàn (2, 4, 8…) → bậc so với cấp hiện tại. Ô chưa kịp nâng (ván lưu từ bản chưa có cấp) coi như đã nâng. */
export function toRanks(cells: number[]): number[] {
  let max = 0;
  for (const v of cells) if (v > max) max = v;
  const shift = Math.max(0, Math.round(Math.log2(max || 1)) - (RISE - 1));
  return cells.map((v) => (v ? Math.max(1, Math.round(Math.log2(v)) - shift) : 0));
}

/** Bàn sau khi vuốt (chưa thêm ô mới), đã xét lên cấp; null khi không ô nào nhúc nhích. */
export function slideRanks(cells: number[], size: number, dir: number): number[] | null {
  const out = new Array<number>(cells.length).fill(0);
  // Ô thứ p tính từ mép phía vuốt của dãy thứ `line` là start + p * step.
  const step = dir === 0 ? size : dir === 1 ? -1 : dir === 2 ? -size : 1;
  let moved = false;
  let rise = false;
  for (let line = 0; line < size; line++) {
    const start = dir === 0 ? line : dir === 1 ? line * size + size - 1 : dir === 2 ? (size - 1) * size + line : line * size;
    let to = start;
    let open = 0;
    for (let p = 0, from = start; p < size; p++, from += step) {
      const v = cells[from];
      if (!v) continue;
      if (v === open) {
        out[to - step] = v + 1;
        if (v + 1 === RISE) rise = true;
        open = 0;
        moved = true;
        continue;
      }
      out[to] = v;
      if (to !== from) moved = true;
      open = v;
      to += step;
    }
  }
  if (!moved) return null;
  if (rise) for (let i = 0; i < out.length; i++) if (out[i] > 1) out[i]--;
  return out;
}

/**
 * Điểm của một hàng hoặc cột: cộng khi có ô trống và cặp ghép được, trừ khi số lớn dần rồi nhỏ dần lộn xộn (dãy tốt là
 * dãy một chiều) và khi có nhiều ô lớn rời nhau. Hệ số theo bộ giải expectimax phổ biến của 2048.
 */
export function lineScore(line: number[]): number {
  let empty = 0;
  let merges = 0;
  let sum = 0;
  let left = 0;
  let right = 0;
  let prev = 0;
  let run = 0;
  for (let i = 0; i < line.length; i++) {
    const v = line[i];
    sum += Math.pow(v, 3.5);
    if (!v) empty++;
    else {
      // Cặp đầu tiên tính 2, mỗi ô giống tiếp theo tính thêm 1.
      if (v === prev) merges += run++ ? 1 : 2;
      else run = 0;
      prev = v;
    }
    if (i > 0) {
      const a = Math.pow(line[i - 1], 4);
      const b = Math.pow(v, 4);
      if (a > b) left += a - b;
      else right += b - a;
    }
  }
  return 270 * empty + 700 * merges - 47 * Math.min(left, right) - 11 * sum;
}

/** Dữ liệu dùng trong một lần tìm. `lines`: bảng điểm của từng hàng, tính dần khi cần (NaN là chưa tính). */
interface Search {
  size: number;
  lines: Float64Array;
  deadline: number;
  nodes: number;
  stopped: boolean;
}

function boardScore(ctx: Search, cells: number[]): number {
  const n = ctx.size;
  let total = 0;
  for (let k = 0; k < 2 * n; k++) {
    const start = k < n ? k * n : k - n;
    const step = k < n ? 1 : n;
    let key = 0;
    for (let p = 0; p < n; p++) key = key * 10 + cells[start + p * step];
    let v = ctx.lines[key];
    if (v !== v) {
      const line: number[] = [];
      for (let p = 0; p < n; p++) line.push(cells[start + p * step]);
      v = lineScore(line);
      ctx.lines[key] = v;
    }
    total += v;
  }
  return total;
}

/** Điểm trung bình của bàn vừa vuốt xong, tính thêm `depth` lượt vuốt nữa. */
function chanceScore(ctx: Search, cells: number[], depth: number, chance: number): number {
  if ((++ctx.nodes & 63) === 0 && Date.now() > ctx.deadline) ctx.stopped = true;
  if (depth === 0 || chance < MIN_CHANCE || ctx.stopped) return boardScore(ctx, cells);
  let empty = 0;
  for (const v of cells) if (!v) empty++;
  let total = 0;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i]) continue;
    for (let v = 1; v <= 2; v++) {
      const p = v === 1 ? 0.9 : 0.1;
      cells[i] = v;
      let best = LOST;
      for (let dir = 0; dir < 4; dir++) {
        const next = slideRanks(cells, ctx.size, dir);
        if (!next) continue;
        const score = chanceScore(ctx, next, depth - 1, (chance * p) / empty);
        if (score > best) best = score;
      }
      total += p * best;
    }
    cells[i] = 0;
  }
  return total / empty;
}

/**
 * Hướng vuốt tốt nhất của bàn `cells` (giá trị 2, 4, 8…), null khi hết nước. Tìm sâu dần tới `maxDepth` lượt hoặc tới khi
 * hết `timeMs`, lấy kết quả của độ sâu cuối cùng tính xong.
 */
export function bestDir(cells: number[], size: Size, timeMs: number, maxDepth: number): Dir | null {
  const ranks = toRanks(cells);
  const ctx: Search = { size, lines: new Float64Array(Math.pow(10, size)).fill(NaN), deadline: Date.now() + timeMs, nodes: 0, stopped: false };
  let result: Dir | null = null;
  for (let depth = 0; depth <= maxDepth; depth++) {
    let best = -Infinity;
    let dir: Dir | null = null;
    for (let d = 0; d < 4; d++) {
      const next = slideRanks(ranks, size, d);
      if (!next) continue;
      const score = chanceScore(ctx, next, depth, 1);
      if (score > best) {
        best = score;
        dir = DIRS[d];
      }
    }
    if (ctx.stopped) break;
    result = dir;
    if (!dir) break;
  }
  return result;
}
