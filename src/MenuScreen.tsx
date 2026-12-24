import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GAMES, type GameDefinition } from './games/registry';
import { Screen, WoodPanel } from './ui/components';
import { SERIF, useTheme } from './ui/theme';

export function MenuScreen({ onOpen }: { onOpen: (game: GameDefinition) => void }) {
  const t = useTheme();
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.list}>
        <WoodPanel style={styles.banner} radius={18}>
          <View style={[styles.bannerInner, { borderColor: t.onWood }]}>
            <Text style={[styles.bannerTitle, { color: t.onWood }]}>GameBoard</Text>
            <View style={styles.ornament}>
              <View style={[styles.ornamentLine, { backgroundColor: t.onWood }]} />
              <View style={[styles.ornamentDot, { borderColor: t.onWood }]} />
              <View style={[styles.ornamentLine, { backgroundColor: t.onWood }]} />
            </View>
            <Text style={[styles.bannerSub, { color: t.onWood }]}>Cờ quốc tế · Trò chơi dân gian</Text>
          </View>
        </WoodPanel>

        <Text style={[styles.section, { color: t.textMuted }]}>Chọn một trò chơi</Text>

        {GAMES.map((g) => {
          const ready = !!g.Component;
          return (
            <Pressable
              key={g.id}
              disabled={!ready}
              onPress={() => onOpen(g)}
              accessibilityRole="button"
              accessibilityState={{ disabled: !ready }}
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: t.surface, borderColor: t.border },
                pressed && { opacity: 0.75, transform: [{ scale: 0.99 }] },
                !ready && { opacity: 0.55 },
              ]}
            >
              <WoodPanel style={styles.icon} radius={12}>
                <View style={[styles.iconDisc, { backgroundColor: t.surface }]}>
                  <g.Icon size={42} />
                </View>
              </WoodPanel>
              <View style={styles.cardText}>
                <Text style={[styles.cardTitle, { color: t.text }]}>{g.title}</Text>
                <Text style={[styles.cardSub, { color: t.textMuted }]}>{g.subtitle}</Text>
              </View>
              {ready ? (
                <Text style={[styles.chevron, { color: t.primary }]}>›</Text>
              ) : (
                <Text style={[styles.soon, { color: t.textMuted, borderColor: t.border }]}>Sắp có</Text>
              )}
            </Pressable>
          );
        })}

        <Text style={[styles.footer, { color: t.textMuted }]}>Chơi offline · không quảng cáo</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  banner: { padding: 8, marginBottom: 8, elevation: 4 },
  bannerInner: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 22,
    alignItems: 'center',
  },
  bannerTitle: { fontFamily: SERIF, fontSize: 34, fontWeight: '700', letterSpacing: 1 },
  ornament: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 8 },
  ornamentLine: { width: 56, height: 1.5, opacity: 0.8 },
  ornamentDot: { width: 9, height: 9, borderWidth: 1.5, transform: [{ rotate: '45deg' }] },
  bannerSub: { fontFamily: SERIF, fontSize: 16, opacity: 0.95 },
  section: { fontFamily: SERIF, fontSize: 16, fontWeight: '700', marginTop: 4 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    gap: 14,
    elevation: 2,
  },
  icon: { width: 68, height: 68, alignItems: 'center', justifyContent: 'center' },
  iconDisc: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: { flex: 1 },
  cardTitle: { fontFamily: SERIF, fontSize: 20, fontWeight: '700' },
  cardSub: { fontSize: 14, marginTop: 3 },
  chevron: { fontSize: 32, fontWeight: '300' },
  soon: {
    fontSize: 12,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  footer: { textAlign: 'center', fontSize: 13, marginTop: 12 },
});
