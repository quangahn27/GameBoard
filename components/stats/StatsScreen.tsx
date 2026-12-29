// Màn hình thống kê (docs/giai-do.md mục 2.2): chuỗi ngày của thử thách, rồi số liệu từng mức của mỗi game giải đố.
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GAME_UI } from '@/components/games';
import { Button, Header, Screen } from '@/components/ui';
import { GAMES, soloBoards } from '@/constants/games';
import { CONTENT_MAX, FONT, RADIUS, SPACE } from '@/constants/theme';
import { useDaily } from '@/hooks/useDaily';
import { useTheme } from '@/hooks/useTheme';
import { loadStats } from '@/libs/storage';
import type { GameId, SoloGameInfo } from '@/types';

/** Bề rộng tối thiểu của một ô số liệu theo cỡ chữ hệ thống: chữ to thì bớt cột, để số dài không bị ngắt giữa chừng. */
const useCellStyle = () => ({ flexGrow: 1, flexBasis: 80 * useWindowDimensions().fontScale, gap: 2 });

function GameStats({ game, onOpen }: { game: SoloGameInfo; onOpen: () => void }) {
  const t = useTheme();
  const cell = useCellStyle();
  const { Icon: GameIcon } = GAME_UI[game.id];
  const stats = loadStats(game.id);
  // Số ván nằm cùng dòng với tên mức, các số còn lại xếp hàng bên dưới.
  const [count, ...columns] = game.stats;
  const rows = soloBoards(game).flatMap(({ key, label }) => {
    const s = stats.find((x) => x.board === key);
    return s ? [{ key, label, s }] : [];
  });
  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={styles.head}>
        <GameIcon size={28} />
        <Text style={[styles.title, { color: t.text }]} accessibilityRole="header">
          {game.title}
        </Text>
      </View>
      {rows.length ? (
        // Mỗi mức một khối: tên mức một dòng riêng, số liệu ở dưới. Xếp thành bảng thì máy hẹp phải co chữ.
        rows.map(({ key, label, s }) => (
          <View
            key={key}
            style={[styles.level, { borderTopColor: t.border }]}
            accessible
            accessibilityLabel={`${label}. ${game.stats.map((c) => `${c.label}: ${c.value(s)}`).join('. ')}`}
          >
            <View style={styles.levelHead}>
              <Text style={[styles.name, { color: t.primary }]}>{label}</Text>
              <Text style={[styles.count, { color: t.textMuted }]}>
                {count.label}: {count.value(s)}
              </Text>
            </View>
            <View style={styles.cells}>
              {columns.map((c) => (
                <View key={c.label} style={cell}>
                  <Text style={[styles.value, { color: t.text }]}>{c.value(s)}</Text>
                  <Text style={[styles.label, { color: t.textMuted }]}>{c.label}</Text>
                </View>
              ))}
            </View>
          </View>
        ))
      ) : (
        <View style={styles.empty}>
          <Text style={[styles.emptyText, { color: t.textMuted }]}>Chưa có ván nào.</Text>
          <Button label="Chơi thử" icon="play" onPress={onOpen} />
        </View>
      )}
    </View>
  );
}

export function StatsScreen({ onOpen, onBack }: { onOpen: (id: GameId) => void; onBack: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const cell = useCellStyle();
  const { streak } = useDaily();
  const daily = [
    { label: 'Hiện tại', value: streak.current },
    { label: 'Dài nhất', value: streak.longest },
    { label: 'Số ngày xong', value: streak.total },
  ];
  return (
    <Screen header={<Header title="Thống kê" onBack={onBack} />} padBottom={false}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACE.lg }]}>
        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <Text style={[styles.title, { color: t.text }]} accessibilityRole="header">Chuỗi ngày thử thách</Text>
          <View style={styles.cells}>
            {daily.map((d) => (
              <View key={d.label} style={cell} accessible accessibilityLabel={`${d.label}: ${d.value}`}>
                <Text style={[styles.bigValue, { color: d.value ? t.primary : t.textMuted }]}>{d.value}</Text>
                <Text style={[styles.label, { color: t.textMuted }]}>{d.label}</Text>
              </View>
            ))}
          </View>
        </View>
        {GAMES.map((g) => (g.kind === 'solo' ? <GameStats key={g.id} game={g} onOpen={() => onOpen(g.id)} /> : null))}
        <Text style={[styles.note, { color: t.textMuted }]}>
          Thời gian chỉ tính ván thắng không dùng trợ giúp. Ván thử thách chỉ tính vào chuỗi ngày.
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', padding: SPACE.lg, paddingTop: SPACE.xs, gap: SPACE.lg },
  card: { borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth, padding: SPACE.lg, gap: SPACE.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  title: { fontSize: FONT.title, fontWeight: '800' },
  level: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: SPACE.md, gap: SPACE.sm },
  levelHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: SPACE.md },
  name: { flexGrow: 1, fontSize: FONT.body, fontWeight: '700' },
  count: { fontSize: FONT.small, fontVariant: ['tabular-nums'] },
  cells: { flexDirection: 'row', flexWrap: 'wrap', columnGap: SPACE.md, rowGap: SPACE.md },
  value: { fontSize: FONT.bodyLg, fontWeight: '700', fontVariant: ['tabular-nums'] },
  label: { fontSize: FONT.small },
  bigValue: { fontSize: FONT.h1, fontWeight: '800', fontVariant: ['tabular-nums'] },
  empty: { gap: SPACE.md },
  emptyText: { fontSize: FONT.body },
  note: { fontSize: FONT.small, lineHeight: 18, textAlign: 'center' },
});
