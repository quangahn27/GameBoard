// Một nhóm game trên màn hình chính: tiêu đề nhóm (kèm số trò) và lưới thẻ 2 cột.
import { StyleSheet, Text, View } from 'react-native';

import { FONT, RADIUS, SPACE } from '@/constants/theme';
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
        <View style={styles.titleRow}>
          <View style={[styles.mark, { backgroundColor: t.primary }]} />
          <Text style={[styles.title, { color: t.text }]}>{title}</Text>
          <Text style={[styles.count, { color: t.textMuted, borderColor: t.border }]}>{games.length}</Text>
        </View>
        <Text style={[styles.sub, { color: t.textMuted }]}>{subtitle}</Text>
      </View>
      {rows.map((row) => (
        <View key={row[0].id} style={styles.row}>
          {row.map((g) => (
            <GameCard key={g.id} game={g} onPress={() => onOpen(g.id)} />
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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  mark: { width: 4, height: 20, borderRadius: 2 },
  title: { fontSize: FONT.title + 2, fontWeight: '800' },
  count: {
    fontSize: FONT.caption,
    fontWeight: '700',
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  sub: { fontSize: FONT.small, marginLeft: 12 },
  row: { flexDirection: 'row', gap: SPACE.md },
  spacer: { flex: 1 },
});
