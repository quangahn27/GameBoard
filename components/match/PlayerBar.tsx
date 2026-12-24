// Thanh người chơi trên / dưới bàn cờ: biểu tượng quân, tên, số ván thắng, đồng hồ.
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FONT, RADIUS, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { ClockState } from '@/libs/match/clock';

import { ClockFace } from './ClockFace';

export function PlayerBar({
  name,
  icon,
  wins,
  active,
  accent,
  note,
  clock,
  side,
}: {
  name: string;
  icon: ReactNode;
  wins: number;
  /** Đang tới lượt bên này. */
  active: boolean;
  /** Màu viền khi tới lượt. */
  accent: string;
  /** Dòng nhỏ dưới tên ("Đang nghĩ…", "Tới lượt"). */
  note?: string | null;
  clock: ClockState | null;
  side: string;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: active ? t.surface : 'transparent', borderColor: active ? accent : 'transparent' },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: t.surfaceAlt }]}>{icon}</View>
      <View style={styles.text}>
        <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
          {name}
        </Text>
        <Text style={[styles.note, { color: active ? accent : t.textMuted }]} numberOfLines={1}>
          {note || ' '}
        </Text>
      </View>
      <View style={[styles.wins, { backgroundColor: t.primarySoft }]} accessibilityLabel={`${wins} ván thắng`}>
        <Text style={[styles.winsText, { color: t.primary }]}>{wins}</Text>
      </View>
      {clock ? <ClockFace clock={clock} side={side} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    marginHorizontal: SPACE.md,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 6,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
  },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  text: { flex: 1 },
  name: { fontSize: FONT.bodyLg, fontWeight: '700' },
  note: { fontSize: FONT.small, marginTop: 1 },
  wins: { minWidth: 32, height: 32, borderRadius: 16, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  winsText: { fontSize: FONT.bodyLg, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
