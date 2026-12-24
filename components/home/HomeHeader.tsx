// Đầu màn hình chính: logo, tên app và dòng giới thiệu.
import { StyleSheet, Text, View } from 'react-native';

import { FONT, RADIUS, SERIF, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export function HomeHeader({ count }: { count: number }) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.logo, { backgroundColor: t.accent, borderColor: t.primary }]}>
        <Text style={[styles.logoText, { color: t.primary }]}>棋</Text>
      </View>
      <View style={styles.text}>
        <Text style={[styles.brand, { color: t.text }]}>GameBoard</Text>
        <Text style={[styles.tagline, { color: t.textMuted }]}>{count} trò chơi bàn cờ · chơi offline</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingTop: SPACE.sm },
  logo: { width: 48, height: 48, borderRadius: RADIUS.md, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: 26, fontWeight: '700' },
  text: { flex: 1 },
  brand: { fontSize: FONT.h1, fontWeight: '800', fontFamily: SERIF, lineHeight: 34 },
  tagline: { fontSize: FONT.small },
});
