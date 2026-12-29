// Hàng phím số 1–9 của Sudoku (docs/luat-sudoku.md mục 5.3): mỗi phím ghi số lượng còn thiếu.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FONT, RADIUS, SPACE, TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export function NumberPad({
  missing,
  noting,
  disabled,
  onPress,
}: {
  /** Số lượng còn thiếu của số 1 đến 9. */
  missing: number[];
  /** Nút Ghi chú đang bật: phím đổi màu viền, vì số bấm vào thành ghi chú. */
  noting: boolean;
  disabled: boolean;
  onPress: (digit: number) => void;
}) {
  const t = useTheme();
  return (
    <View style={styles.row}>
      {missing.map((n, k) => (
        <Pressable
          key={k}
          onPress={() => onPress(k + 1)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`${noting ? 'Ghi chú số' : 'Số'} ${k + 1}, còn thiếu ${n}`}
          accessibilityState={{ disabled }}
          hitSlop={{ top: 4, bottom: 4, left: GAP / 2, right: GAP / 2 }}
          style={({ pressed }) => [
            styles.key,
            { backgroundColor: pressed ? t.primarySoft : t.surface, borderColor: noting ? t.primary : t.border },
            // Đủ 9 số thì mờ đi nhưng vẫn bấm được, để xóa hoặc thay số.
            (disabled || n === 0) && { opacity: 0.38 },
          ]}
        >
          <Text style={[noting ? styles.digitSmall : styles.digit, { color: noting ? t.primary : t.text }]} allowFontScaling={false}>
            {k + 1}
          </Text>
          <Text style={[styles.missing, { color: t.textMuted }]} allowFontScaling={false}>
            {n}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const GAP = 4;
const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: GAP, paddingHorizontal: SPACE.md },
  key: { flex: 1, height: TOUCH + 8, borderRadius: RADIUS.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: FONT.h2 + 2, lineHeight: 30, fontWeight: '700', includeFontPadding: false },
  digitSmall: { fontSize: FONT.title, lineHeight: 30, fontWeight: '700', includeFontPadding: false },
  missing: { fontSize: FONT.caption, lineHeight: 14, includeFontPadding: false },
});
