// Ô một game trên màn hình chính: ảnh bìa phủ kín, tên ở đáy, nhãn "Đang dở" khi game giải đố còn ván chưa xong.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GameArt } from '@/components/games/GameArt';
import { FONT, RADIUS, SPACE, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { GameInfo } from '@/types';

export function GameCard({ game, wide, saved, onPress }: { game: GameInfo; /** Ô ở hàng 2 ô: biểu tượng và chữ lớn hơn. */ wide: boolean; saved: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${game.title}. ${game.subtitle}${saved ? '. Có ván đang chơi dở' : ''}`}
      style={({ pressed }) => [styles.card, { backgroundColor: t.surface }, cardShadow(t, 2), pressed && styles.pressed]}
    >
      <GameArt id={game.id} iconSize={wide ? 68 : 54} scrim="bottom" style={styles.art}>
        {/* Khoảng trên dành cho biểu tượng; tên dài hoặc chữ hệ thống to thì ô cao thêm, không đè lên biểu tượng. */}
        <View style={{ height: wide ? 100 : 84 }}>
          {saved ? (
            <View style={[styles.badge, { backgroundColor: t.primary }]}>
              <Text style={[styles.badgeText, { color: t.primaryText }]} maxFontSizeMultiplier={1.3}>
                Đang dở
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.title, wide && styles.titleWide, { color: t.onArt }]} numberOfLines={2}>
          {game.title}
        </Text>
      </GameArt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: RADIUS.lg, overflow: 'hidden' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  art: { flex: 1 },
  title: { flexGrow: 1, textAlignVertical: 'bottom', fontSize: FONT.body, fontWeight: '700', textAlign: 'center', paddingHorizontal: SPACE.xs, paddingBottom: SPACE.md },
  titleWide: { fontSize: FONT.title, fontWeight: '800' },
  // Nhãn áp sát góc trên, nằm trọn phía trên biểu tượng.
  badge: { position: 'absolute', top: 0, left: 0, borderBottomRightRadius: RADIUS.md, paddingLeft: SPACE.md, paddingRight: SPACE.sm, paddingVertical: 2 },
  badgeText: { fontSize: FONT.caption, lineHeight: 16, fontWeight: '800', includeFontPadding: false },
});
