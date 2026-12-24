// Thẻ một game trên màn hình chính (lưới 2 cột).
import type { ComponentType } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IconTile } from '@/components/ui';
import { FONT, RADIUS, SPACE, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export function GameCard({
  title,
  subtitle,
  Icon,
  onPress,
}: {
  title: string;
  subtitle: string;
  Icon: ComponentType<{ size: number }>;
  onPress: () => void;
}) {
  const t = useTheme();
  // Ô lưới không có lề trong (lề nằm ở thẻ bên trong), để hai cột luôn rộng bằng nhau.
  return (
    <View style={styles.cell}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${subtitle}`}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: t.surface, borderColor: t.border },
          cardShadow(t, 1),
          pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
        ]}
      >
        <View style={styles.icon}>
          <IconTile size={60}>
            <Icon size={42} />
          </IconTile>
        </View>
        <Text style={[styles.title, { color: t.text }]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[styles.sub, { color: t.textMuted }]} numberOfLines={2}>
          {subtitle}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { flex: 1 },
  card: { flex: 1, borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth, padding: SPACE.md, gap: 4 },
  icon: { alignSelf: 'flex-start', marginBottom: SPACE.sm },
  title: { fontSize: FONT.title - 1, fontWeight: '700' },
  sub: { fontSize: FONT.small, lineHeight: 18, minHeight: 36 },
});
