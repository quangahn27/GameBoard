import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/useTheme';

/** Khung màn hình: nền, chừa vùng tai thỏ / thanh điều hướng. `header` nằm trên cùng. */
export function Screen({ header, children, padBottom = true }: { header?: ReactNode; children: ReactNode; padBottom?: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { backgroundColor: t.bg, paddingTop: insets.top, paddingBottom: padBottom ? insets.bottom : 0 }]}>
      {header}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
