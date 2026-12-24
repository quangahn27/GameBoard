import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { SetupScreen } from '@/components/setup/SetupScreen';
import { gameInfo } from '@/constants/games';
import { useGameSettings, useSettingsStore } from '@/store';
import type { GameId } from '@/types';

export default function GameSetupRoute() {
  const { game } = useLocalSearchParams<{ game: string }>();
  const info = gameInfo(game);
  const id = (info?.id ?? 'chess') as GameId;
  const settings = useGameSettings(id);
  const setSettings = useSettingsStore((s) => s.setSettings);
  if (!info) return <Redirect href="/" />;
  return (
    <SetupScreen
      game={info}
      settings={settings}
      onChange={(s) => setSettings(id, s)}
      onStart={() => router.push({ pathname: '/[game]/play', params: { game: id } })}
      onBack={() => router.back()}
    />
  );
}
