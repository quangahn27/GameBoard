// Thẻ "Chơi nhanh" đầu màn hình chính: game vừa chơi (mặc định cờ vua) với thiết lập đang chọn.
// "Chơi ngay" vào thẳng ván ("Chơi tiếp" nếu game giải đố còn ván dở), "Thiết lập" mở màn hình thiết lập.
import { StyleSheet, Text, View } from 'react-native';

import { GameArt } from '@/components/games/GameArt';
import { Button } from '@/components/ui';
import { FONT, RADIUS, SPACE, cardShadow } from '@/constants/theme';
import { settingsSummary } from '@/constants/games';
import { useTheme } from '@/hooks/useTheme';
import type { GameInfo, GameSettings } from '@/types';

export function QuickPlay({
  game,
  settings,
  saved,
  onPlay,
  onSetup,
}: {
  game: GameInfo;
  settings: GameSettings;
  /** Mô tả ván dở, nếu có. */
  saved?: string;
  onPlay: () => void;
  onSetup: () => void;
}) {
  const t = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }, cardShadow(t, 3)]}>
      <GameArt id={game.id} iconSize={96} align="right" scrim="left" style={styles.art}>
        <View style={styles.overlay}>
          <Text style={[styles.kicker, { color: t.primary }]}>CHƠI NHANH</Text>
          <Text style={[styles.title, { color: t.onArt }]} numberOfLines={1}>
            {game.title}
          </Text>
          <View style={styles.tags}>
            {(saved ? [saved] : settingsSummary(game, settings)).map((p) => (
              <View key={p} style={[styles.tag, { backgroundColor: t.artTag }]}>
                <Text style={[styles.tagText, { color: t.onArt }]}>{p}</Text>
              </View>
            ))}
          </View>
        </View>
      </GameArt>
      <View style={styles.actions}>
        <Button label={saved ? 'Chơi tiếp' : 'Chơi ngay'} icon="play" variant="primary" onPress={onPlay} style={styles.play} />
        <Button label="Thiết lập" icon="settings" onPress={onSetup} style={styles.setup} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  art: { minHeight: 144 },
  overlay: { flex: 1, justifyContent: 'flex-end', padding: SPACE.lg, paddingRight: 132, gap: 2 },
  kicker: { fontSize: FONT.caption, fontWeight: '800', letterSpacing: 1.5 },
  title: { fontSize: FONT.h1, fontWeight: '800' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: SPACE.xs },
  tag: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 },
  tagText: { fontSize: FONT.caption, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: SPACE.sm, padding: SPACE.md },
  play: { flex: 2 },
  setup: { flex: 1 },
});
