// Thẻ "Thử thách hôm nay" ở màn hình chính (docs/giai-do.md mục 3): ngày, chuỗi ngày, và hai đề của ngày kèm trạng thái.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GAME_UI } from '@/components/games';
import { Icon } from '@/components/ui';
import { gameInfo } from '@/constants/games';
import { FONT, RADIUS, SPACE, TOUCH, cardShadow } from '@/constants/theme';
import { useDaily } from '@/hooks/useDaily';
import { useTheme } from '@/hooks/useTheme';
import { type DailyGame, dayLabel } from '@/libs/daily';
import { formatTime } from '@/libs/format';

export function DailyCard({ onPlay }: { onPlay: (id: DailyGame) => void }) {
  const t = useTheme();
  const { day, streak, items } = useDaily();
  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }, cardShadow(t, 2)]}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={[styles.title, { color: t.text }]}>Thử thách hôm nay</Text>
          <Text style={[styles.sub, { color: t.textMuted }]}>{dayLabel(day, true)}</Text>
        </View>
        <View
          style={[styles.streak, { backgroundColor: streak.current ? t.primarySoft : t.surfaceAlt }]}
          accessible
          accessibilityLabel={`Chuỗi ${streak.current} ngày`}
        >
          <Icon name="flame" size={18} color={streak.current ? t.primary : t.textMuted} />
          <Text style={[styles.streakText, { color: streak.current ? t.primary : t.textMuted }]}>{streak.current} ngày</Text>
        </View>
      </View>
      <View style={styles.items}>
        {items.map(({ id, doneMs, saved }) => {
          const { Icon: GameIcon } = GAME_UI[id];
          const done = doneMs !== null;
          const status = done ? `Xong · ${formatTime(doneMs)}` : saved ? saved[0].toUpperCase() + saved.slice(1) : 'Chưa chơi';
          const { title } = gameInfo(id)!;
          return (
            <Pressable
              key={id}
              onPress={() => onPlay(id)}
              accessibilityRole="button"
              accessibilityLabel={`${title}. ${status}`}
              style={({ pressed }) => [
                styles.item,
                { backgroundColor: t.surfaceAlt, borderColor: done ? t.success : t.border },
                pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
              ]}
            >
              <GameIcon size={36} />
              <View style={styles.itemText}>
                <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
                  {title}
                </Text>
                <View style={styles.status}>
                  {done ? <Icon name="check" size={14} color={t.success} strokeWidth={3} /> : null}
                  <Text style={[styles.statusText, { color: done ? t.success : saved ? t.primary : t.textMuted }]} numberOfLines={1} adjustsFontSizeToFit>
                    {status}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, padding: SPACE.md, gap: SPACE.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingHorizontal: SPACE.xs },
  headText: { flex: 1, gap: 2 },
  title: { fontSize: FONT.title, fontWeight: '800' },
  sub: { fontSize: FONT.small },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 5 },
  streakText: { fontSize: FONT.small, fontWeight: '800', fontVariant: ['tabular-nums'] },
  items: { flexDirection: 'row', gap: SPACE.sm },
  item: {
    flex: 1,
    minHeight: TOUCH + 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACE.sm,
  },
  itemText: { flex: 1, gap: 2 },
  name: { fontSize: FONT.body, fontWeight: '700' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusText: { flexShrink: 1, fontSize: FONT.small, fontWeight: '600' },
});
