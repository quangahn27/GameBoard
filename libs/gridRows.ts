/**
 * Xếp danh sách thành các hàng 3 ô, không hàng nào bị hở: dư 2 thì hàng đầu có 2 ô rộng, dư 1 thì hai hàng đầu mỗi
 * hàng 2 ô. Mỗi hàng luôn chiếm hết bề ngang.
 */
export function gridRows<T>(items: readonly T[]): T[][] {
  const wide = items.length % 3 === 2 ? 1 : items.length % 3 === 1 && items.length > 1 ? 2 : 0;
  const rows: T[][] = [];
  let i = 0;
  while (i < items.length) {
    const n = rows.length < wide ? 2 : 3;
    rows.push(items.slice(i, i + n));
    i += n;
  }
  return rows;
}
