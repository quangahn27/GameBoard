// Thẻ một game trên màn hình chính (lưới 2 cột): ảnh bìa, tên, mô tả ngắn.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GameArt } from '@/components/games/GameArt';
import { FONT, RADIUS, SPACE, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { GameInfo } from '@/types';

export function GameCard({ game, onPress }: { game: GameInfo; onPress: () => void }) {
  const t = useTheme();
  // Ô lưới không có lề trong (viền nằm ở thẻ bên trong), để hai cột luôn rộng bằng nhau.
  return (
    <View style={styles.cell}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${game.title}. ${game.subtitle}`}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: t.surface, borderColor: t.border },
          cardShadow(t, 2),
          pressed && styles.pressed,
        ]}
      >
        <GameArt id={game.id} iconSize={64} style={styles.art} />
        <View style={styles.body}>
          <Text style={[styles.title, { color: t.text }]} numberOfLines={1}>
            {game.title}
          </Text>
          <Text style={[styles.sub, { color: t.textMuted }]} numberOfLines={2}>
            {game.subtitle}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { flex: 1 },
  card: { flex: 1, borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  art: { height: 108 },
  body: { padding: SPACE.md, gap: 2 },
  title: { fontSize: FONT.bodyLg + 1, fontWeight: '800' },
  sub: { fontSize: FONT.small, lineHeight: 18, minHeight: 36 },
});
