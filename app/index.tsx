import { router } from 'expo-router';

import { HomeScreen } from '@/components/home/HomeScreen';

export default function Home() {
  return <HomeScreen onOpen={(id) => router.push({ pathname: '/[game]', params: { game: id } })} />;
}
