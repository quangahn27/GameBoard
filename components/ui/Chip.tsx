import { Pressable, StyleSheet, Text } from 'react-native';

import { FONT, RADIUS, TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

/** Nút chọn nhỏ dạng viên thuốc (chọn thể thức giờ…). */
export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: active ? t.primary : t.border, backgroundColor: active ? t.primarySoft : t.surface },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.text, { color: active ? t.primary : t.text }, active && { fontWeight: '700' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: TOUCH - 4, minWidth: 64, paddingHorizontal: 14, borderRadius: RADIUS.pill, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: FONT.body, fontVariant: ['tabular-nums'] },
});
