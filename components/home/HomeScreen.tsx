// Màn hình chính: thẻ "Chơi nhanh", rồi các game chia theo nhóm (cờ quốc tế, trò chơi dân gian).
import { ScrollView, StyleSheet, Text } from 'react-native';

import { Screen } from '@/components/ui';
import { GAMES, GROUPS, gameInfo } from '@/constants/games';
import { FONT, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useGameSettings, useSettingsStore } from '@/store';
import type { GameId } from '@/types';

import { GameSection } from './GameSection';
import { HomeHeader } from './HomeHeader';
import { QuickPlay } from './QuickPlay';

export function HomeScreen({ onOpen, onPlay }: { onOpen: (id: GameId) => void; onPlay: (id: GameId) => void }) {
  const t = useTheme();
  const last = useSettingsStore((s) => s.lastGame);
  const lastSettings = useGameSettings(last);
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <HomeHeader count={GAMES.length} />
        <QuickPlay game={gameInfo(last)!} settings={lastSettings} onPlay={() => onPlay(last)} onSetup={() => onOpen(last)} />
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
