import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FONT, RADIUS, TOUCH, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

/** Nhóm lựa chọn nằm ngang (chọn 1), kiểu công tắc nhiều nấc. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
  /** Tên nhóm cho trình đọc màn hình. */
  label?: string;
}) {
  const t = useTheme();
  return (
    <View style={[styles.segment, { backgroundColor: t.surfaceAlt }]} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            style={[styles.item, active && [{ backgroundColor: t.surface }, cardShadow(t, 1)]]}
          >
            <Text style={[styles.text, { color: active ? t.primary : t.textMuted }, active && styles.textActive]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', borderRadius: RADIUS.md, padding: 4, gap: 4 },
  item: { flex: 1, minHeight: TOUCH - 4, borderRadius: RADIUS.sm + 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  text: { fontSize: FONT.body, fontWeight: '500' },
  textActive: { fontWeight: '700' },
});
