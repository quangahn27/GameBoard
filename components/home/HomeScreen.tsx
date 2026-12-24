// Màn hình chính: các game chia theo nhóm (cờ quốc tế, trò chơi dân gian).
import { ScrollView, StyleSheet, Text } from 'react-native';

import { Screen } from '@/components/ui';
import { GAMES, GROUPS } from '@/constants/games';
import { FONT, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { GameId } from '@/types';

import { GameSection } from './GameSection';
import { HomeHeader } from './HomeHeader';

export function HomeScreen({ onOpen }: { onOpen: (id: GameId) => void }) {
  const t = useTheme();
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <HomeHeader count={GAMES.length} />
        {GROUPS.map((g) => (
          <GameSection
            key={g.id}
            title={g.title}
            subtitle={g.subtitle}
            games={GAMES.filter((x) => x.group === g.id)}
            onOpen={onOpen}
          />
        ))}
        <Text style={[styles.footer, { color: t.textMuted }]}>Chơi offline · không quảng cáo · không lưu dữ liệu</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: SPACE.lg, gap: SPACE.xl, paddingBottom: SPACE.xxl },
  footer: { fontSize: FONT.small, textAlign: 'center' },
});
