'worklet';
// Bộ sinh số giả ngẫu nhiên có hạt (mulberry32), trạng thái là một số nguyên 32 bit nên lưu lại được cùng ván
// chơi: cùng trạng thái thì ra cùng dãy số (docs/giai-do.md). Dùng cho game giải đố.
// Chỉ thị 'worklet': tạo đề Sudoku chạy ở luồng riêng (libs/aiWorker.ts) cũng gọi tới.

/** Trạng thái kế tiếp. */
export function nextRng(state: number): number {
  return (state + 0x6d2b79f5) | 0;
}

/** Số trong [0, 1) ứng với trạng thái `state`. */
export function rngValue(state: number): number {
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Hạt mới cho một ván. */
export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 32) | 0;
}
