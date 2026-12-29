// Cơ sở dữ liệu trên điện thoại (expo-sqlite), mở ở lần dùng đầu tiên. Chỉ game giải đố dùng; các game cờ không
// lưu gì. Lưu lỗi (hết bộ nhớ, tệp hỏng…) thì ghi cảnh báo rồi bỏ qua: game vẫn chơi được, chỉ là không lưu.
import { openDatabaseSync } from 'expo-sqlite';

import { type BestScore, type BoardStats, type DailyWin, type GameResult, type SavedGame, type Store, createStore } from './store.ts';

export type { BestScore, BoardStats, DailyWin, GameResult, SavedGame } from './store.ts';

let store: Store | null = null;

function attempt<T>(task: (s: Store) => T, fallback: T): T {
  try {
    store ??= createStore(openDatabaseSync('gameboard.db'));
    return task(store);
  } catch (e) {
    console.warn('[Lưu trữ] Lỗi:', e);
    return fallback;
  }
}

export const loadSave = (slot: string, version: number): SavedGame | null => attempt((s) => s.loadSave(slot, version), null);
export const writeSave = (slot: string, version: number, save: SavedGame, result?: GameResult): void =>
  attempt((s) => s.writeSave(slot, version, save, result), undefined);
export const clearSave = (slot: string, result?: GameResult): void => attempt((s) => s.clearSave(slot, result), undefined);
export const bestScore = (game: string, board: string, exceptId?: string): BestScore | null =>
  attempt((s) => s.bestScore(game, board, exceptId), null);
export const bestTime = (game: string, board: string, exceptId?: string): number | null =>
  attempt((s) => s.bestTime(game, board, exceptId), null);
export const loadStats = (game: string): BoardStats[] => attempt((s) => s.stats(game), []);
export const dailyWins = (): DailyWin[] => attempt((s) => s.dailyWins(), []);
export const getPref = (key: string): string | null => attempt((s) => s.getPref(key), null);
export const setPref = (key: string, value: string): void => attempt((s) => s.setPref(key, value), undefined);

/** Mã ngẫu nhiên cho một ván. */
export const newGameId = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
