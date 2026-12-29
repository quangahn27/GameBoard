// Lớp phủ mờ lên bàn khi thắng hoặc hết ván: tiêu đề, dòng phụ và các nút. Hiện dần sau khi hoạt ảnh nước cuối xong.
import { type ReactNode, useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { FONT, SPACE } from '@/constants/theme';
import { reduceMotion } from '@/hooks/useReduceMotion';
import { useTheme } from '@/hooks/useTheme';

export function BoardCover({ title, sub, delayMs = 0, children }: { title: string; sub?: string; delayMs?: number; children: ReactNode }) {
  const t = useTheme();
  const [opacity] = useState(() => new Animated.Value(reduceMotion() ? 1 : 0));
  useEffect(() => {
    if (reduceMotion()) return;
    const a = Animated.timing(opacity, { toValue: 1, duration: 250, delay: delayMs, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [opacity, delayMs]);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: t.cover, opacity }]}>
      <Text style={[styles.title, { color: t.text }]} accessibilityLiveRegion="polite">
        {title}
      </Text>
      {sub ? <Text style={[styles.sub, { color: t.textMuted }]}>{sub}</Text> : null}
      <View style={styles.actions}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { alignItems: 'center', justifyContent: 'center', padding: SPACE.lg, gap: SPACE.sm },
  title: { fontSize: FONT.h1, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: FONT.bodyLg, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: SPACE.sm, marginTop: SPACE.md },
});
