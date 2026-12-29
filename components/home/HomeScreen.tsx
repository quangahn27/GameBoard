// Màn hình chính: thẻ "Chơi nhanh", thẻ "Thử thách hôm nay", rồi các game chia theo nhóm (cờ quốc tế, trò chơi dân gian, giải đố).
import { ScrollView, StyleSheet } from 'react-native';

import { Screen } from '@/components/ui';
import { GAMES, GROUPS, gameInfo } from '@/constants/games';
import { CONTENT_MAX, SPACE } from '@/constants/theme';
import { useSavedGames, useSoloInfo } from '@/hooks/useSoloInfo';
import { useGameSettings, useSettingsStore } from '@/store';
import type { DailyGame } from '@/libs/daily';
import type { GameId } from '@/types';

import { DailyCard } from './DailyCard';
import { GameSection } from './GameSection';
import { HomeHeader } from './HomeHeader';
import { QuickPlay } from './QuickPlay';

export function HomeScreen({
  onOpen,
  onPlay,
  onDaily,
  onStats,
}: {
  onOpen: (id: GameId) => void;
  onPlay: (id: GameId) => void;
  /** Chơi đề thử thách hôm nay của game `id`. */
  onDaily: (id: DailyGame) => void;
  onStats: () => void;
}) {
  const last = useSettingsStore((s) => s.lastGame);
  const lastSettings = useGameSettings(last);
  const lastGame = gameInfo(last)!;
  const { saved } = useSoloInfo(lastGame);
  const savedGames = useSavedGames();
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <HomeHeader count={GAMES.length} onStats={onStats} />
        <QuickPlay game={lastGame} settings={lastSettings} saved={saved?.summary} onPlay={() => onPlay(last)} onSetup={() => onOpen(last)} />
        <DailyCard onPlay={onDaily} />
        {GROUPS.map((g) => (
          <GameSection
            key={g.id}
            title={g.title}
            games={GAMES.filter((x) => x.group === g.id)}
            saved={savedGames}
            onOpen={onOpen}
          />
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', padding: SPACE.lg, gap: SPACE.xl, paddingBottom: SPACE.xxl },
});
