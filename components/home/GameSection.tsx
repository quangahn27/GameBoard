// Một nhóm game trên màn hình chính: tiêu đề nhóm và lưới thẻ 2 cột.
import { StyleSheet, Text, View } from 'react-native';

import { GAME_UI } from '@/components/games';
import { FONT, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { GameId, GameInfo } from '@/types';

import { GameCard } from './GameCard';

export function GameSection({
  title,
  subtitle,
  games,
  onOpen,
}: {
  title: string;
  subtitle: string;
  games: GameInfo[];
  onOpen: (id: GameId) => void;
}) {
  const t = useTheme();
  const rows: GameInfo[][] = [];
  for (let i = 0; i < games.length; i += 2) rows.push(games.slice(i, i + 2));
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <Text style={[styles.title, { color: t.text }]}>{title}</Text>
        <Text style={[styles.sub, { color: t.textMuted }]}>{subtitle}</Text>
      </View>
      {rows.map((row) => (
        <View key={row[0].id} style={styles.row}>
          {row.map((g) => (
            <GameCard key={g.id} title={g.title} subtitle={g.subtitle} Icon={GAME_UI[g.id].Icon} onPress={() => onOpen(g.id)} />
          ))}
          {row.length === 1 ? <View style={styles.spacer} /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: SPACE.md },
  head: { gap: 2 },
  title: { fontSize: FONT.h2 - 2, fontWeight: '800' },
  sub: { fontSize: FONT.small },
  row: { flexDirection: 'row', gap: SPACE.md },
  spacer: { flex: 1 },
});
