import { router } from 'expo-router';

import { StatsScreen } from '@/components/stats/StatsScreen';

export default function StatsRoute() {
  return <StatsScreen onOpen={(id) => router.push({ pathname: '/[game]', params: { game: id } })} onBack={() => router.back()} />;
}
