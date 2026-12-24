// Thiết lập ván đang chọn của từng game, chỉ giữ trong bộ nhớ: tắt app là mất (app không lưu gì xuống máy).
// Màn hình thiết lập ghi vào, màn hình chơi đọc ra.
import { create } from 'zustand';

import { gameInfo } from '@/constants/games';
import type { GameId, GameSettings } from '@/types';

interface SettingsState {
  byGame: Partial<Record<GameId, GameSettings>>;
  setSettings: (id: GameId, s: GameSettings) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  byGame: {},
  setSettings: (id, s) => set((st) => ({ byGame: { ...st.byGame, [id]: s } })),
}));

/** Thiết lập hiện tại của game `id` (mặc định nếu chưa chọn gì). */
export function useGameSettings(id: GameId): GameSettings {
  const s = useSettingsStore((st) => st.byGame[id]);
  return s ?? gameInfo(id)!.defaults;
}
