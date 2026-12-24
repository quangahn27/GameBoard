// Luật cờ vua: dùng chess.js, thêm phần xử kết thúc ván theo docs/luat-co-vua.md mục 7–8.
import { Chess, type Square } from 'chess.js';

export type Color = 'w' | 'b';

export type DrawReason = 'stalemate' | 'insufficient' | 'threefold' | 'fifty' | 'agreed';

export type ChessResult =
  | { kind: 'checkmate'; winner: Color }
  | { kind: 'draw'; reason: DrawReason }
  | { kind: 'resign'; winner: Color };

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');

/**
 * Kết quả ván sau nước vừa đi, theo thứ tự ở mục 8: chiếu hết / pat → không đủ quân → lặp 3 lần → 50 nước.
 * Trả về null nếu ván chưa kết thúc.
 */
export function boardResult(chess: Chess): ChessResult | null {
  if (chess.isCheckmate()) return { kind: 'checkmate', winner: other(chess.turn()) };
  if (chess.isStalemate()) return { kind: 'draw', reason: 'stalemate' };
  if (chess.isInsufficientMaterial()) return { kind: 'draw', reason: 'insufficient' };
  if (chess.isThreefoldRepetition()) return { kind: 'draw', reason: 'threefold' };
  if (chess.isDrawByFiftyMoves()) return { kind: 'draw', reason: 'fifty' };
  return null;
}

/** Các nước hợp lệ của quân ở ô `from`. */
export function movesFrom(chess: Chess, from: Square) {
  return chess.moves({ square: from, verbose: true });
}

/** Ô Vua của bên đang tới lượt, nếu đang bị chiếu. */
export function checkedKingSquare(chess: Chess): Square | null {
  if (!chess.isCheck()) return null;
  return chess.findPiece({ type: 'k', color: chess.turn() })[0] ?? null;
}
