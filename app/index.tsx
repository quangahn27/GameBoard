import { router } from 'expo-router';

import { HomeScreen } from '@/components/home/HomeScreen';

export default function Home() {
  return (
    <HomeScreen
      onOpen={(id) => router.push({ pathname: '/[game]', params: { game: id } })}
      onStats={() => router.push('/stats')}
      onDaily={(id) => router.push({ pathname: '/[game]/play', params: { game: id, daily: '1' } })}
      onPlay={(id) => router.push({ pathname: '/[game]/play', params: { game: id } })}
    />
  );
}
