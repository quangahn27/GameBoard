import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { RADIUS } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

/** Ô vuông bo góc nền nhạt chứa biểu tượng game (menu, màn hình thiết lập). */
export function IconTile({ size, children }: { size: number; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.tile, { width: size, height: size, backgroundColor: t.surfaceAlt, borderColor: t.border }]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: RADIUS.md, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
});
