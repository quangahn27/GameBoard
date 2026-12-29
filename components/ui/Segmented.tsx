import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FONT, RADIUS, SPACE, TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { Icon, type IconName } from './Icon';

/** Nhóm lựa chọn nằm ngang (chọn 1), kiểu công tắc nhiều nấc. Mỗi lựa chọn có thể kèm biểu tượng. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  layout = 'row',
}: {
  options: Array<{ value: T; label: string; icon?: IconName }>;
  value: T;
  onChange: (v: T) => void;
  /** Tên nhóm cho trình đọc màn hình. */
  label?: string;
  /** `stack`: biểu tượng trên, chữ dưới, cao bằng nút `stack` (hàng nút trong ván). */
  layout?: 'row' | 'stack';
}) {
  const t = useTheme();
  const stack = layout === 'stack';
  return (
    <View style={[styles.segment, { backgroundColor: t.surfaceAlt }]} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active, checked: active }}
            style={({ pressed }) => [
              styles.item,
              stack && styles.itemStack,
              active && { backgroundColor: t.primarySoft, borderColor: t.primary },
              pressed && !active && { backgroundColor: t.border },
            ]}
          >
            {o.icon ? <Icon name={o.icon} size={18} color={active ? t.primary : t.textMuted} /> : null}
            <Text
              style={[styles.text, stack && styles.textStack, { color: active ? t.primary : t.textMuted }, active && styles.textActive]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', borderRadius: RADIUS.md, padding: 3, gap: 3 },
  item: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    minHeight: TOUCH,
    borderRadius: RADIUS.sm + 2,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACE.xs,
  },
  itemStack: { flexDirection: 'column', gap: 2, minHeight: 54 },
  text: { flexShrink: 1, fontSize: FONT.body, fontWeight: '500' },
  textStack: { fontSize: FONT.small },
  textActive: { fontWeight: '700' },
});
