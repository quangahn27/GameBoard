// Dòng trạng thái ván (lượt đi, kết quả) và dòng phụ (nước vừa đi, nhắc luật).
import { StyleSheet, Text, View } from 'react-native';

import { FONT, RADIUS, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export function StatusPill({ text, sub, highlight }: { text: string; sub?: string | null; highlight?: boolean }) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.pill, { backgroundColor: highlight ? t.primary : t.surfaceAlt }]}>
        <Text
          style={[styles.text, { color: highlight ? t.primaryText : t.text }]}
          numberOfLines={2}
          accessibilityLiveRegion="polite"
        >
          {text}
        </Text>
      </View>
      {sub && sub.trim() ? (
        <Text style={[styles.sub, { color: t.textMuted }]} numberOfLines={2}>
          {sub}
        </Text>
      ) : (
        <Text style={styles.sub}> </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingHorizontal: SPACE.lg, marginTop: SPACE.sm },
  pill: { borderRadius: RADIUS.pill, paddingHorizontal: SPACE.lg, paddingVertical: 7, maxWidth: '100%' },
  text: { fontSize: FONT.body, fontWeight: '700', textAlign: 'center' },
  sub: { fontSize: FONT.small, marginTop: 4, textAlign: 'center', minHeight: 17 },
});
