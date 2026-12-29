import { useCallback, useMemo, useReducer } from 'react';
import { useFocusEffect } from 'expo-router';

import { type BestScore, type SavedGame, bestScore, loadSave } from '@/libs/storage';
import type { GameInfo } from '@/types';

/**
 * Ván dở của game một người, và kỷ lục của kiểu bàn `board` (docs/giai-do.md). Đọc lại mỗi khi màn hình hiện ra,
 * vì vừa chơi xong thì hai thứ này đã đổi. Game hai bên không lưu gì nên luôn là null.
 */
export function useSoloInfo(game: GameInfo, board?: string): { saved: SavedGame | null; best: BestScore | null } {
  const [visit, refresh] = useReducer((n: number) => n + 1, 0);
  useFocusEffect(useCallback(() => refresh(), []));
  return useMemo(() => {
    if (game.kind !== 'solo') return { saved: null, best: null };
    return { saved: loadSave(game.id, game.saveVersion), best: board ? bestScore(game.id, board) : null };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, board, visit]);
}
