// Cài đặt nhớ cả khi tắt app (docs/giai-do.md mục 2.1): hiện chỉ có bật / tắt rung của game giải đố.
import { Vibration } from 'react-native';
import { create } from 'zustand';

import { getPref, setPref } from '@/libs/storage';

const HAPTICS = 'haptics';

interface PrefsState {
  haptics: boolean;
  setHaptics: (on: boolean) => void;
}

export const usePrefsStore = create<PrefsState>((set) => ({
  haptics: getPref(HAPTICS) !== 'off',
  setHaptics: (haptics) => {
    set({ haptics });
    setPref(HAPTICS, haptics ? 'on' : 'off');
  },
}));

/** Rung nhẹ `ms`, nếu đang bật. */
export function buzz(ms: number): void {
  if (usePrefsStore.getState().haptics) Vibration.vibrate(ms);
}
