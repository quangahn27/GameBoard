import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MenuScreen } from './src/MenuScreen';
import type { GameDefinition } from './src/games/registry';

export default function App() {
  const [game, setGame] = useState<GameDefinition | null>(null);
  const Game = game?.Component;

  return (
    <SafeAreaProvider>
      {Game ? <Game onExit={() => setGame(null)} /> : <MenuScreen onOpen={setGame} />}
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}
