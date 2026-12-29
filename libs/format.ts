/** Số nguyên có dấu chấm ngăn hàng nghìn kiểu Việt Nam: 12345 → "12.345". */
export function formatNumber(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Số trên ô 2048. Từ 1.048.576 (2^20) thì viết gọn theo lũy thừa của 1024: 1M, 2M… 512M, 1G… để vừa ô.
 * Các ô đều là lũy thừa của 2 nên cách viết này luôn chính xác.
 */
export function formatTile(value: number): string {
  for (const [exp, unit] of [[50, 'P'], [40, 'T'], [30, 'G'], [20, 'M']] as const) {
    if (value >= 2 ** exp) return `${value / 2 ** exp}${unit}`;
  }
  return String(value);
}
