// Logic thuần của một phiên chơi, dùng chung cho mọi game (không phụ thuộc React).
// Phần dùng React nằm ở useMatch.ts.
import type { TimeControl } from './clock';

export type Opponent = 'ai' | 'human';
export type Difficulty = 'easy' | 'medium' | 'hard';

/** Thiết lập chung của mọi game. `firstSide`: quân của bạn ở ván đầu (chơi với máy). */
export interface MatchSettings<Side extends string> {
  opponent: Opponent;
  difficulty: Difficulty;
  firstSide: Side;
  /** Bấm giờ; null là không bấm giờ (mặc định). */
  clock: TimeControl | null;
}

/**
 * Kết quả không đến từ bàn cờ: xin thua, thỏa thuận hòa, hết giờ.
 * Hết giờ mà bên kia không thể thắng (luật riêng từng game) thì xử hòa với reason 'timeout'.
 */
export type ManualResult<Side extends string> =
  | { kind: 'resign'; winner: Side }
  | { kind: 'timeout'; winner: Side }
  | { kind: 'draw'; reason: 'agreed' | 'timeout' };

/** Điểm trong phiên chơi: `a` là Bạn/Người 1, `b` là Máy/Người 2. */
export interface Score {
  a: number;
  b: number;
  draws: number;
}

export const EMPTY_SCORE: Score = { a: 0, b: 0, draws: 0 };

/** Dạng chung của kết quả ván ở mọi game: có `winner` (thắng/thua) hoặc không (hòa). */
export interface ResultLike {
  kind: string;
  winner?: unknown;
  reason?: unknown;
}

/** Bên thắng của một kết quả, hoặc null nếu hòa. */
export function winnerOf<Side extends string>(result: ResultLike): Side | null {
  return 'winner' in result ? (result.winner as Side) : null;
}

/** Cộng kết quả một ván vào điểm. `sideOfA`: quân bên A cầm ở ván đó. */
export function addResult<Side extends string>(
  score: Score,
  result: ResultLike | null,
  sideOfA: Side,
): Score {
  if (!result) return score;
  const winner = winnerOf<Side>(result);
  if (winner === null) return { ...score, draws: score.draws + 1 };
  return winner === sideOfA ? { ...score, a: score.a + 1 } : { ...score, b: score.b + 1 };
}

/**
 * Số nước lùi khi bấm "Đi lại". Chơi với máy: lùi về lượt của bạn (thường là 2 nước); 2 người: lùi 1 nước.
 * Không lùi được khi ván kết thúc vì xin thua / thỏa thuận hòa, hoặc khi máy đang nghĩ.
 */
export function undoCountFor<Side extends string>(opts: {
  moveCount: number;
  /** Bên đã đi nước thứ i (đếm từ 0). */
  moverOf: (i: number) => Side;
  vsAI: boolean;
  /** Bên của người chơi (chỉ dùng khi chơi với máy). */
  humanSide: Side;
  thinking: boolean;
  manualResult: boolean;
}): number {
  const { moveCount, moverOf, vsAI, humanSide, thinking, manualResult } = opts;
  if (manualResult) return 0;
  if (!vsAI) return moveCount ? 1 : 0;
  if (thinking) return 0;
  for (let i = moveCount - 1; i >= 0; i--) {
    if (moverOf(i) === humanSide) return moveCount - i;
  }
  return 0;
}

/** Máy đồng ý hòa khi thế cờ gần cân bằng hoặc máy đang bất lợi. `aiScore`: điểm theo góc nhìn máy. */
export const AI_ACCEPTS_DRAW_BELOW = 50;

/**
 * Có bấm "Gợi ý" được không (docs/goi-y.md mục 2): ván đang diễn ra, không tạm dừng, không phải lượt
 * máy (máy không đang nghĩ) và chưa có gợi ý nào đang tính. Chơi 2 người thì gợi ý cho bên tới lượt.
 */
export function canHintFor(opts: {
  available: boolean;
  hasResult: boolean;
  paused: boolean;
  thinking: boolean;
  hinting: boolean;
}): boolean {
  return opts.available && !opts.hasResult && !opts.paused && !opts.thinking && !opts.hinting;
}
