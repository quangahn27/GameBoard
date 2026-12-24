// Đầu màn hình chính: tên app và dòng giới thiệu.
import { StyleSheet, Text, View } from 'react-native';

import { FONT, RADIUS, SERIF, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export function HomeHeader({ count }: { count: number }) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={styles.brandRow}>
        <View style={[styles.logo, { backgroundColor: t.primary }]}>
          <Text style={[styles.logoText, { color: t.primaryText }]}>棋</Text>
        </View>
        <Text style={[styles.brand, { color: t.text }]}>GameBoard</Text>
      </View>
      <Text style={[styles.tagline, { color: t.textMuted }]}>
        {count} trò chơi bàn cờ · chơi offline với máy hoặc 2 người
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: SPACE.sm, paddingTop: SPACE.md },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  logo: { width: 40, height: 40, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: 22, fontWeight: '700' },
  brand: { fontSize: FONT.h1 + 2, fontWeight: '800', fontFamily: SERIF },
  tagline: { fontSize: FONT.body },
});
