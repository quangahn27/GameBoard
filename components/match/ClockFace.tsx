// Mặt đồng hồ của một bên (docs/dong-ho.md).
import { useEffect, useReducer } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FONT, RADIUS, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { type ClockState, formatClock, timeLeft } from '@/libs/match/clock';

/** Tự vẽ lại mỗi 100 ms khi đang chạy, để màn hình chơi không phải vẽ lại. */
export function ClockFace({ clock, side }: { clock: ClockState; side: string }) {
  const t = useTheme();
  const running = clock.running === side;
  const [, tick] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [running]);
  const ms = timeLeft(clock, side, performance.now());
  const low = ms < 10_000;
  const bg = running ? (low ? t.danger : t.text) : t.surfaceAlt;
  const fg = running ? t.surface : low ? t.danger : t.text;
  return (
    <View style={[styles.clock, { backgroundColor: bg }]} accessibilityLabel={`Đồng hồ: còn ${formatClock(ms)}`}>
      <Text style={[styles.text, { color: fg }]}>{formatClock(ms)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  clock: { minWidth: 84, height: 40, borderRadius: RADIUS.sm, paddingHorizontal: SPACE.md, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: FONT.h2, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
