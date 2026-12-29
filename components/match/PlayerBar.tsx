// Thanh người chơi trên / dưới bàn cờ: biểu tượng quân, tên, số ván thắng, đồng hồ.
import type { ReactNode } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Icon } from '@/components/ui';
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
  const { fontScale } = useWindowDimensions();
  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: t.surface, borderColor: active ? accent : t.surface },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: t.surfaceAlt }]}>{icon}</View>
      {/* Chừa sẵn chỗ cho hai dòng: thanh không đổi chiều cao (bàn cờ không xê dịch) khi dòng phụ hiện hay ẩn. */}
      <View style={[styles.text, { minHeight: 42 * fontScale }]}>
        <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
          {name}
        </Text>
        {note ? (
          <Text style={[styles.note, { color: active ? accent : t.textMuted }]} numberOfLines={1}>
            {note}
          </Text>
        ) : null}
      </View>
      <View style={[styles.wins, { backgroundColor: wins ? t.primarySoft : t.surfaceAlt }]} accessible accessibilityLabel={`${wins} ván thắng`}>
        <Icon name="trophy" size={16} color={wins ? t.primary : t.textMuted} />
        <Text style={[styles.winsText, { color: wins ? t.primary : t.textMuted }]}>{wins}</Text>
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
  text: { flex: 1, justifyContent: 'center' },
  name: { fontSize: FONT.bodyLg, fontWeight: '700' },
  note: { fontSize: FONT.small, marginTop: 1 },
  wins: { flexDirection: 'row', gap: 6, minWidth: 32, minHeight: 32, borderRadius: RADIUS.pill, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' },
  winsText: { fontSize: FONT.bodyLg, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
