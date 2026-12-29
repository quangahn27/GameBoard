/** Số nguyên có dấu chấm ngăn hàng nghìn kiểu Việt Nam: 12345 → "12.345". */
export function formatNumber(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
