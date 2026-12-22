import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GAMES, type GameDefinition } from './games/registry';
import { Screen } from './ui/components';
import { useTheme } from './ui/theme';

export function MenuScreen({ onOpen }: { onOpen: (game: GameDefinition) => void }) {
  const t = useTheme();
  return (
    <Screen title="GameBoard">
      <ScrollView contentContainerStyle={styles.list}>
        <Text style={[styles.hint, { color: t.textMuted }]}>Chọn một trò chơi</Text>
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
                pressed && { opacity: 0.7 },
                !ready && { opacity: 0.55 },
              ]}
            >
              <View style={[styles.icon, { backgroundColor: t.surfaceAlt }]}>
                <g.Icon size={40} />
              </View>
              <View style={styles.cardText}>
                <Text style={[styles.cardTitle, { color: t.text }]}>{g.title}</Text>
                <Text style={[styles.cardSub, { color: t.textMuted }]}>{g.subtitle}</Text>
              </View>
              {ready ? (
                <Text style={[styles.chevron, { color: t.textMuted }]}>›</Text>
              ) : (
                <Text style={[styles.soon, { color: t.textMuted, borderColor: t.border }]}>
                  Sắp có
                </Text>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingTop: 4, gap: 12 },
  hint: { fontSize: 15, marginBottom: 4 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  icon: {
    width: 60,
    height: 60,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: '700' },
  cardSub: { fontSize: 14, marginTop: 2 },
  chevron: { fontSize: 28, fontWeight: '300' },
  soon: {
    fontSize: 12,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
});
