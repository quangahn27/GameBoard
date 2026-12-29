import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DialogHost } from '@/components/ui';
import { useTheme } from '@/hooks/useTheme';

export default function RootLayout() {
  const t = useTheme();
  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="[game]/index" />
        <Stack.Screen name="stats" />
        {/* Thoát ván phải qua nút quay lại (hỏi trước nếu đang chơi dở), không vuốt. */}
        <Stack.Screen name="[game]/play" options={{ gestureEnabled: false }} />
      </Stack>
      <DialogHost />
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}
