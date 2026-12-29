// Thiết lập ván đang chọn của từng game và game vừa chơi gần nhất, chỉ giữ trong bộ nhớ: tắt app là mất
// (chỉ ván dở và kỷ lục của game giải đố được lưu, xem libs/storage). Màn hình thiết lập ghi vào, màn hình chơi
// và thẻ "Chơi nhanh" đọc ra.
import { create } from 'zustand';

import { gameInfo } from '@/constants/games';
import type { GameId, GameSettings } from '@/types';

interface SettingsState {
  byGame: Partial<Record<GameId, GameSettings>>;
  /** Game vừa bắt đầu gần nhất (thẻ "Chơi nhanh" ở màn hình chính). */
  lastGame: GameId;
  setSettings: (id: GameId, s: GameSettings) => void;
  setLastGame: (id: GameId) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  byGame: {},
  lastGame: 'chess',
  setSettings: (id, s) => set((st) => ({ byGame: { ...st.byGame, [id]: s } })),
  setLastGame: (id) => set({ lastGame: id }),
}));

/** Thiết lập hiện tại của game `id` (mặc định nếu chưa chọn gì). */
export function useGameSettings(id: GameId): GameSettings {
  const s = useSettingsStore((st) => st.byGame[id]);
  return s ?? gameInfo(id)!.defaults;
}
