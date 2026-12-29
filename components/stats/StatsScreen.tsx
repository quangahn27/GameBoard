// Màn hình thống kê (docs/giai-do.md mục 2.2): chuỗi ngày của thử thách, rồi bảng số liệu từng mức của mỗi game giải đố.
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GAME_UI } from '@/components/games';
import { Header, Screen } from '@/components/ui';
import { GAMES, soloBoards } from '@/constants/games';
import { FONT, RADIUS, SPACE } from '@/constants/theme';
import { useDaily } from '@/hooks/useDaily';
import { useTheme } from '@/hooks/useTheme';
import { loadStats } from '@/libs/storage';
import type { SoloGameInfo } from '@/types';

function GameTable({ game }: { game: SoloGameInfo }) {
  const t = useTheme();
  const { Icon: GameIcon } = GAME_UI[game.id];
  const stats = loadStats(game.id);
  const rows = soloBoards(game).flatMap(({ key, label }) => {
    const s = stats.find((x) => x.board === key);
    return s ? [{ key, label, s }] : [];
  });
  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={styles.head}>
        <GameIcon size={28} />
        <Text style={[styles.title, { color: t.text }]}>{game.title}</Text>
      </View>
      {rows.length ? (
        <View>
          <View style={styles.row}>
            <Text style={[styles.first, styles.label, { color: t.textMuted }]}>{game.difficulties ? 'Mức' : 'Bàn'}</Text>
            {game.stats.map((c) => (
              <Text key={c.label} style={[styles.cell, styles.label, { color: t.textMuted }]} numberOfLines={1} adjustsFontSizeToFit>
                {c.label}
              </Text>
            ))}
          </View>
          {rows.map(({ key, label, s }) => (
            <View
              key={key}
              style={[styles.row, styles.line, { borderTopColor: t.border }]}
              accessible
              accessibilityLabel={`${label}. ${game.stats.map((c) => `${c.label}: ${c.value(s)}`).join('. ')}`}
            >
              <Text style={[styles.first, styles.name, { color: t.text }]}>{label}</Text>
              {game.stats.map((c) => (
                <Text key={c.label} style={[styles.cell, styles.value, { color: t.text }]} numberOfLines={1} adjustsFontSizeToFit>
                  {c.value(s)}
                </Text>
              ))}
            </View>
          ))}
        </View>
      ) : (
        <Text style={[styles.empty, { color: t.textMuted }]}>Chưa có ván nào</Text>
      )}
    </View>
  );
}

export function StatsScreen({ onBack }: { onBack: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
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
          <Text style={[styles.title, { color: t.text }]}>Chuỗi ngày thử thách</Text>
          <View style={styles.row}>
            {daily.map((d) => (
              <View key={d.label} style={styles.big} accessible accessibilityLabel={`${d.label}: ${d.value}`}>
                <Text style={[styles.bigValue, { color: d.value ? t.primary : t.textMuted }]}>{d.value}</Text>
                <Text style={[styles.label, { color: t.textMuted }]}>{d.label}</Text>
              </View>
            ))}
          </View>
        </View>
        {GAMES.map((g) => (g.kind === 'solo' ? <GameTable key={g.id} game={g} /> : null))}
        <Text style={[styles.note, { color: t.textMuted }]}>
          Thời gian chỉ tính ván thắng không dùng trợ giúp. Ván thử thách chỉ tính vào chuỗi ngày.
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: SPACE.lg, paddingTop: SPACE.xs, gap: SPACE.lg },
  card: { borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth, padding: SPACE.lg, gap: SPACE.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  title: { fontSize: FONT.title, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  line: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: SPACE.sm, marginTop: SPACE.xs },
  first: { flex: 1.3 },
  cell: { flex: 1, textAlign: 'right' },
  label: { fontSize: FONT.caption, fontWeight: '600' },
  name: { fontSize: FONT.small, fontWeight: '700' },
  value: { fontSize: FONT.body, fontWeight: '600', fontVariant: ['tabular-nums'] },
  empty: { fontSize: FONT.body },
  big: { flex: 1, alignItems: 'center', gap: 2 },
  bigValue: { fontSize: FONT.h1, fontWeight: '800', fontVariant: ['tabular-nums'] },
  note: { fontSize: FONT.small, lineHeight: 18, textAlign: 'center' },
});
