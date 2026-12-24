import { useCallback, useEffect, useState } from 'react';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { GAME_UI } from '@/components/games';
import { gameInfo } from '@/constants/games';
import { useGameSettings, useSettingsStore } from '@/store';
import type { GameId } from '@/types';

export default function PlayRoute() {
  const { game } = useLocalSearchParams<{ game: string }>();
  const info = gameInfo(game);
  const id = (info?.id ?? 'chess') as GameId;
  const current = useGameSettings(id);
  // Thiết lập chốt lúc vào ván: đổi thiết lập ở màn hình trước không ảnh hưởng ván đang chơi.
  const [settings] = useState(current);
  const setLastGame = useSettingsStore((s) => s.setLastGame);
  // Game vừa vào chơi thành game của thẻ "Chơi nhanh" ở màn hình chính.
  useEffect(() => {
    if (info) setLastGame(info.id);
  }, [info, setLastGame]);
  const onBack = useCallback(() => router.back(), []);
  if (!info) return <Redirect href="/" />;
  const { Play } = GAME_UI[id];
  return <Play settings={settings} onBack={onBack} />;
}
