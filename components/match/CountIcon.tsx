// Biểu tượng quân kèm số quân của bên đó đang có trên bàn, cho thẻ người chơi (cờ gánh, cờ lật, cờ đam).
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

export function CountIcon({
  piece,
  count,
  size = 34,
  textColor,
}: {
  /** Hình quân, vẽ đúng cỡ `size`. */
  piece: ReactNode;
  count: number;
  size?: number;
  /** Màu số, tương phản với màu quân. */
  textColor: string;
}) {
  const fontSize = Math.round(size * (count >= 100 ? 0.33 : count >= 10 ? 0.4 : 0.48));
  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={`${count} quân`}>
      {piece}
      <View style={styles.center} pointerEvents="none">
        <Text style={[styles.count, { color: textColor, fontSize, lineHeight: Math.round(fontSize * 1.2) }]}>{count}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  count: { fontWeight: '800', fontVariant: ['tabular-nums'], includeFontPadding: false, textAlign: 'center' },
});
