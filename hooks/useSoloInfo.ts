import { useCallback, useMemo, useReducer } from 'react';
import { useFocusEffect } from 'expo-router';

import { GAMES } from '@/constants/games';
import { formatTime } from '@/libs/format';
import { type SavedGame, bestScore, bestTime, loadSave } from '@/libs/storage';
import type { GameId, GameInfo, GameSettings, SoloGameInfo } from '@/types';

/** Kỷ lục của kiểu bàn `board`, viết thành chữ. */
function bestLabel({ id, record }: SoloGameInfo, board: string): string | null {
  if (record.by === 'time') {
    const ms = bestTime(id, board);
    return ms === null ? null : `Nhanh nhất ${formatTime(ms)}`;
  }
  const best = bestScore(id, board);
  return best && record.label(best);
}

/**
 * Ván dở của game một người, và kỷ lục ứng với `settings` nếu có truyền vào (docs/giai-do.md). Đọc lại mỗi khi màn
 * hình hiện ra, vì vừa chơi xong thì hai thứ này đã đổi. Game hai bên không lưu gì nên luôn là null.
 */
export function useSoloInfo(game: GameInfo, settings?: GameSettings): { saved: SavedGame | null; best: string | null } {
  const [visit, refresh] = useReducer((n: number) => n + 1, 0);
  useFocusEffect(useCallback(() => refresh(), []));
  const board = game.kind === 'solo' && settings ? game.boardKey(settings) : null;
  return useMemo(() => {
    if (game.kind !== 'solo') return { saved: null, best: null };
    return { saved: loadSave(game.id, game.saveVersion), best: board === null ? null : bestLabel(game, board) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, board, visit]);
}

/** Các game giải đố còn ván đang chơi dở (không tính ván thử thách, vì đã có thẻ riêng). Đọc lại mỗi khi màn hình hiện ra. */
export function useSavedGames(): ReadonlySet<GameId> {
  const [visit, refresh] = useReducer((n: number) => n + 1, 0);
  useFocusEffect(useCallback(() => refresh(), []));
  return useMemo(
    () => new Set(GAMES.flatMap((g) => (g.kind === 'solo' && loadSave(g.id, g.saveVersion) ? [g.id] : []))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visit],
  );
}
