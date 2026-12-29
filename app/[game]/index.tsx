import { Alert } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { SetupScreen } from '@/components/setup/SetupScreen';
import { GAMES, gameInfo } from '@/constants/games';
import { useSoloInfo } from '@/hooks/useSoloInfo';
import { clearSave } from '@/libs/storage';
import { useGameSettings, useSettingsStore } from '@/store';
import type { GameId } from '@/types';

export default function GameSetupRoute() {
  const { game } = useLocalSearchParams<{ game: string }>();
  const info = gameInfo(game);
  const id = (info?.id ?? 'chess') as GameId;
  const settings = useGameSettings(id);
  const setSettings = useSettingsStore((s) => s.setSettings);
  const { saved, best } = useSoloInfo(info ?? GAMES[0], settings.mode);
  if (!info) return <Redirect href="/" />;

  const play = () => router.push({ pathname: '/[game]/play', params: { game: id } });
  // Màn hình chơi của game một người luôn mở ván dở nếu có, nên muốn chơi ván mới thì xóa ván dở trước.
  const start = () => {
    if (!saved) return play();
    Alert.alert('Bỏ ván đang chơi dở?', `${saved.summary}. Ván này sẽ được thay bằng ván mới.`, [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Ván mới',
        style: 'destructive',
        onPress: () => {
          clearSave(id);
          play();
        },
      },
    ]);
  };
  return (
    <SetupScreen
      game={info}
      settings={settings}
      saved={saved}
      best={best}
      onChange={(s) => setSettings(id, s)}
      onStart={start}
      onResume={play}
      onBack={() => router.back()}
    />
  );
}
