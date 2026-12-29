import { useCallback, useEffect, useState } from 'react';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { GAME_UI } from '@/components/games';
import { gameInfo } from '@/constants/games';
import { dayKey, isDailyGame } from '@/libs/daily';
import { useGameSettings, useSettingsStore } from '@/store';
import type { GameId } from '@/types';

export default function PlayRoute() {
  const { game, daily } = useLocalSearchParams<{ game: string; daily?: string }>();
  const info = gameInfo(game);
  const id = (info?.id ?? 'chess') as GameId;
  const current = useGameSettings(id);
  // Thiết lập chốt lúc vào ván: đổi thiết lập ở màn hình trước không ảnh hưởng ván đang chơi.
  const [settings] = useState(current);
  // Ngày của đề thử thách cũng chốt lúc vào ván: chơi qua nửa đêm thì vẫn là đề đang chơi.
  const [day] = useState(() => (daily && isDailyGame(id) ? dayKey(new Date()) : undefined));
  const setLastGame = useSettingsStore((s) => s.setLastGame);
  // Game vừa vào chơi thành game của thẻ "Chơi nhanh" ở màn hình chính. Đề thử thách có thẻ riêng nên không tính.
  useEffect(() => {
    if (info && !day) setLastGame(info.id);
  }, [info, day, setLastGame]);
  const onBack = useCallback(() => router.back(), []);
  if (!info) return <Redirect href="/" />;
  const { Play } = GAME_UI[id];
  return <Play settings={settings} daily={day} onBack={onBack} />;
}
