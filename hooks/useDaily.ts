import { useCallback, useEffect, useMemo, useReducer } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { gameInfo } from '@/constants/games';
import { DAILY_GAMES, type DailyGame, type Streak, dailySlot, dayKey, streakOf } from '@/libs/daily';
import { dailyWins, loadSave } from '@/libs/storage';
import type { SoloGameInfo } from '@/types';

export interface DailyItem {
  id: DailyGame;
  /** Thời gian đã giải (ms), null khi chưa xong. */
  doneMs: number | null;
  /** Mô tả ván đang chơi dở của hôm nay. */
  saved: string | null;
}

/**
 * Hai đề hôm nay kèm trạng thái, và chuỗi ngày (docs/giai-do.md mục 3). Đọc lại mỗi khi màn hình hiện ra hoặc app từ
 * nền trở lại, vì có thể vừa chơi xong hoặc đã sang ngày mới.
 */
export function useDaily(): { day: string; streak: Streak; items: DailyItem[] } {
  const [visit, refresh] = useReducer((n: number) => n + 1, 0);
  useFocusEffect(useCallback(() => refresh(), []));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, []);
  return useMemo(() => {
    const day = dayKey(new Date());
    const wins = dailyWins();
    const items = DAILY_GAMES.map((id) => {
      const save = loadSave(dailySlot(id), (gameInfo(id) as SoloGameInfo).saveVersion);
      return {
        id,
        doneMs: wins.find((w) => w.game === id && w.day === day)?.timeMs ?? null,
        saved: (save?.data as { day?: unknown } | undefined)?.day === day ? save!.summary : null,
      };
    });
    return { day, streak: streakOf(wins.map((w) => w.day), day), items };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit]);
}

/** Chuỗi ngày tính tới đề ngày `daily`, gồm cả ván đang chơi nếu vừa thắng. 0 khi không phải ván thử thách. */
export function useStreak(daily: string | undefined, won: boolean): number {
  return useMemo(() => (daily ? streakOf([...dailyWins().map((w) => w.day), ...(won ? [daily] : [])], daily).current : 0), [daily, won]);
}
