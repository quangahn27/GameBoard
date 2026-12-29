// Thử thách hằng ngày (docs/giai-do.md mục 3): đề tính từ ngày nên không cần server, và chuỗi ngày hoàn thành.
// Ngày viết dạng "2026-12-29", theo giờ của điện thoại. Hàm thuần.

/** Các game có đề mỗi ngày, theo thứ tự hiện ở trang chủ. */
export const DAILY_GAMES = ['sudoku', 'domin'] as const;
export type DailyGame = (typeof DAILY_GAMES)[number];

/** Tăng khi sửa cách tạo đề của hai game trên hoặc sửa bộ sinh ngẫu nhiên (tests/daily.test.ts báo khi đề bị đổi). */
const DAILY_VERSION = 1;

export const isDailyGame = (id: string): id is DailyGame => (DAILY_GAMES as readonly string[]).includes(id);

const two = (n: number): string => String(n).padStart(2, '0');

export const dayKey = (d: Date): string => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

/** Số thứ tự của ngày. Tính theo UTC từ năm, tháng, ngày, nên không lệch ở những ngày đổi giờ mùa hè. */
const dayNumber = (day: string): number => {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};

const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/** "2026-12-29" → "29/12"; `weekday` thì thêm thứ: "Thứ Ba, 29/12". */
export function dayLabel(day: string, weekday = false): string {
  const [, m, d] = day.split('-').map(Number);
  // 1/1/1970 là Thứ Năm.
  return `${weekday ? `${WEEKDAYS[(((dayNumber(day) + 4) % 7) + 7) % 7]}, ` : ''}${d}/${m}`;
}

/** Hạt của đề ngày `day` (băm FNV-1a), giống nhau trên mọi máy. */
export function dailySeed(game: DailyGame, day: string): number {
  let h = 0x811c9dc5;
  for (const c of `v${DAILY_VERSION}:${game}:${day}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return h | 0;
}

/** Ô lưu ván dở và khóa kết quả của ván thử thách, tách khỏi ván thường. */
export const dailySlot = (game: DailyGame): string => `${game}:daily`;
export const DAILY_BOARD = 'daily:';
export const dailyBoard = (day: string): string => `${DAILY_BOARD}${day}`;

export interface Streak {
  /** Chuỗi tới hôm nay; hôm nay chưa xong thì tới hôm qua. */
  current: number;
  longest: number;
  /** Tổng số ngày đã hoàn thành. */
  total: number;
}

/** Chuỗi ngày, từ các ngày có hoàn thành ít nhất một đề (không cần xếp thứ tự, được trùng). */
export function streakOf(days: string[], today: string): Streak {
  const done = new Set(days.map(dayNumber));
  let longest = 0;
  for (const n of done) {
    if (done.has(n - 1)) continue;
    let len = 1;
    while (done.has(n + len)) len++;
    longest = Math.max(longest, len);
  }
  const now = dayNumber(today);
  const end = done.has(now) ? now : now - 1;
  let current = 0;
  while (done.has(end - current)) current++;
  return { current, longest, total: done.size };
}
