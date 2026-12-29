// Đầu màn hình chính: logo, tên app, dòng giới thiệu và nút mở thống kê.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import { FONT, RADIUS, SERIF, SPACE, TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export function HomeHeader({ count, onStats }: { count: number; onStats: () => void }) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.logo, { backgroundColor: t.accent, borderColor: t.primary }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[styles.logoText, { color: t.primary }]} allowFontScaling={false}>棋</Text>
      </View>
      <View style={styles.text}>
        <Text style={[styles.brand, { color: t.text }]} accessibilityRole="header">GameBoard</Text>
        <Text style={[styles.tagline, { color: t.textMuted }]}>{count} trò chơi · chơi offline</Text>
      </View>
      <Pressable
        onPress={onStats}
        accessibilityRole="button"
        accessibilityLabel="Thống kê"
        style={({ pressed }) => [styles.stats, { backgroundColor: t.surface, borderColor: t.border }, pressed && { opacity: 0.6 }]}
      >
        <Icon name="chart" size={22} color={t.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingTop: SPACE.sm },
  logo: { width: 48, height: 48, borderRadius: RADIUS.md, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: FONT.h1 - 2, fontWeight: '700' },
  text: { flex: 1 },
  stats: { width: TOUCH, height: TOUCH, borderRadius: RADIUS.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: FONT.h1, fontWeight: '800', fontFamily: SERIF },
  tagline: { fontSize: FONT.small },
});
