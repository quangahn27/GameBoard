import { router } from 'expo-router';

import { StatsScreen } from '@/components/stats/StatsScreen';

export default function StatsRoute() {
  return <StatsScreen onBack={() => router.back()} />;
}
