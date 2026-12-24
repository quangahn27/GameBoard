// Đồng hồ bấm giờ (docs/dong-ho.md): logic thuần, không phụ thuộc React.
// Không đếm tick: mỗi bên lưu thời gian còn lại đã chốt; bên đang chạy tính thêm (now − since).
// `now` lấy từ đồng hồ đơn điệu (performance.now()).

/** Thể thức thời gian: số phút mỗi bên + số giây cộng thêm sau mỗi nước (kiểu Fischer). */
export interface TimeControl {
  minutes: number;
  incrementSec: number;
}

export const TIME_PRESETS: readonly TimeControl[] = [
  { minutes: 3, incrementSec: 2 },
  { minutes: 5, incrementSec: 0 },
  { minutes: 10, incrementSec: 0 },
  { minutes: 10, incrementSec: 5 },
  { minutes: 15, incrementSec: 10 },
  { minutes: 30, incrementSec: 0 },
];

export const CUSTOM_LIMITS = { minMinutes: 1, maxMinutes: 180, minIncrement: 0, maxIncrement: 60 } as const;

export const tcLabel = (tc: TimeControl) => `${tc.minutes}+${tc.incrementSec}`;

export const sameTc = (a: TimeControl, b: TimeControl) =>
  a.minutes === b.minutes && a.incrementSec === b.incrementSec;

/** Đưa giá trị tùy chỉnh về trong giới hạn cho phép (số nguyên). */
export function clampTc(tc: TimeControl): TimeControl {
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number.isFinite(v) ? v : lo)));
  return {
    minutes: clamp(tc.minutes, CUSTOM_LIMITS.minMinutes, CUSTOM_LIMITS.maxMinutes),
    incrementSec: clamp(tc.incrementSec, CUSTOM_LIMITS.minIncrement, CUSTOM_LIMITS.maxIncrement),
  };
}

export interface ClockState {
  /** Thời gian còn lại đã chốt của từng bên (ms). */
  remaining: Record<string, number>;
  /** Bên có đồng hồ đang chạy, null nếu đang dừng. */
  running: string | null;
  /** Thời điểm đồng hồ của bên `running` bắt đầu chạy. */
  since: number;
}

export function newClock(tc: TimeControl, sides: readonly [string, string]): ClockState {
  const ms = tc.minutes * 60_000;
  return { remaining: { [sides[0]]: ms, [sides[1]]: ms }, running: null, since: 0 };
}

/** Thời gian còn lại của `side` ở thời điểm `now` (có thể âm nếu đã quá giờ). */
export function timeLeft(c: ClockState, side: string, now: number): number {
  const base = c.remaining[side] ?? 0;
  return c.running === side ? base - (now - c.since) : base;
}

/** Dừng đồng hồ đang chạy và chốt thời gian của bên đó. */
export function stopClock(c: ClockState, now: number): ClockState {
  if (c.running === null) return c;
  return {
    remaining: { ...c.remaining, [c.running]: timeLeft(c, c.running, now) },
    running: null,
    since: 0,
  };
}

/** Cho đồng hồ của `side` chạy từ `now` (dừng bên kia trước nếu đang chạy). */
export function startClock(c: ClockState, side: string, now: number): ClockState {
  const stopped = stopClock(c, now);
  return { ...stopped, running: side, since: now };
}

export function addTime(c: ClockState, side: string, ms: number): ClockState {
  return { ...c, remaining: { ...c.remaining, [side]: (c.remaining[side] ?? 0) + ms } };
}

/** "m:ss"; dưới 10 giây thì "0:0s.t" (thêm phần mười giây). Âm thì hiện 0. */
export function formatClock(ms: number): string {
  const v = Math.max(0, ms);
  if (v < 10_000) {
    const tenths = Math.floor(v / 100);
    return `0:0${Math.floor(tenths / 10)}.${tenths % 10}`;
  }
  const total = Math.floor(v / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Thời gian máy được nghĩ cho một nước khi bật bấm giờ (mục 6):
 * min(thời gian còn lại / 30 + 0,8 × số giây cộng thêm, giới hạn theo độ khó).
 */
export function aiThinkTime(remainingMs: number, incrementSec: number, limitMs: number): number {
  const budget = Math.max(0, remainingMs) / 30 + 0.8 * incrementSec * 1000;
  return Math.max(1, Math.min(budget, limitMs));
}

/**
 * Thời gian tính một gợi ý (docs/goi-y.md mục 3). Thời gian này trừ vào đồng hồ của bên xin gợi ý,
 * nên lấy min(giới hạn của mức Khó, thời gian còn lại / 20), tối thiểu 0,1 giây.
 * `remainingMs` null: không bấm giờ (hoặc đồng hồ chưa chạy), dùng nguyên giới hạn.
 */
export function hintThinkTime(remainingMs: number | null, limitMs: number): number {
  if (remainingMs === null) return limitMs;
  return Math.max(100, Math.min(limitMs, Math.max(0, remainingMs) / 20));
}
