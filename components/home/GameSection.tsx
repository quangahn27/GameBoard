// Một nhóm game trên màn hình chính: tiêu đề nhóm và lưới ô game, xếp sao cho không hàng nào bị hở (libs/gridRows).
import { StyleSheet, Text, View } from 'react-native';

import { FONT, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { gridRows } from '@/libs/gridRows';
import type { GameId, GameInfo } from '@/types';

import { GameCard } from './GameCard';

export function GameSection({
  title,
  games,
  saved,
  onOpen,
}: {
  title: string;
  games: GameInfo[];
  /** Các game giải đố còn ván đang chơi dở. */
  saved: ReadonlySet<GameId>;
  onOpen: (id: GameId) => void;
}) {
  const t = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <View style={[styles.mark, { backgroundColor: t.primary }]} />
        <Text style={[styles.title, { color: t.text }]} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {gridRows(games).map((row) => (
        <View key={row[0].id} style={styles.row}>
          {row.map((g) => (
            <GameCard key={g.id} game={g} wide={row.length < 3} saved={saved.has(g.id)} onPress={() => onOpen(g.id)} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: SPACE.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, marginBottom: SPACE.xs },
  mark: { width: 4, height: 20, borderRadius: 2 },
  title: { flex: 1, fontSize: FONT.title + 2, fontWeight: '800' },
  row: { flexDirection: 'row', gap: SPACE.sm },
});
