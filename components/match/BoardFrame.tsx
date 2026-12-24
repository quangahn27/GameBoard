// Khung gỗ bao quanh bàn cờ (mọi game dùng chung).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { WoodPanel } from '@/components/ui';
import { cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

/** Độ dày khung gỗ quanh bàn cờ (mỗi cạnh, tính cả viền trong). Trừ 2 lần giá trị này khi tính cỡ bàn. */
export const BOARD_FRAME = 10;

export function BoardFrame({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <WoodPanel radius={14} style={[styles.frame, cardShadow(t, 3)]}>
      <View style={[styles.inner, { borderColor: t.woodGrain }]}>{children}</View>
    </WoodPanel>
  );
}

const styles = StyleSheet.create({
  frame: { padding: BOARD_FRAME - 1 },
  inner: { borderWidth: 1, borderRadius: 2, overflow: 'hidden' },
});
