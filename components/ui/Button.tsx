import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { FONT, RADIUS, SPACE, TOUCH, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

/**
 * Nút bấm. `layout="stack"`: biểu tượng trên, chữ dưới (hàng nút trong ván);
 * mặc định biểu tượng và chữ nằm ngang.
 */
export function Button({
  label,
  onPress,
  variant = 'secondary',
  icon,
  layout = 'row',
  disabled,
  selected,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  layout?: 'row' | 'stack';
  disabled?: boolean;
  /** Nút bật / tắt: đang bật (cho trình đọc màn hình; màu thì chọn qua `variant`). */
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = variant === 'primary' ? t.primary : variant === 'ghost' ? 'transparent' : t.surface;
  const fg = variant === 'primary' ? t.primaryText : variant === 'danger' ? t.danger : t.text;
  const stack = layout === 'stack';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, selected }}
      style={({ pressed }) => [
        styles.button,
        stack && styles.stack,
        { backgroundColor: bg, borderColor: variant === 'secondary' || variant === 'danger' ? t.border : bg },
        variant === 'primary' && !disabled && cardShadow(t, 2),
        pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
        disabled && { opacity: 0.38 },
        style,
      ]}
    >
      <View style={[styles.content, stack && styles.contentStack]}>
        {icon ? <Icon name={icon} size={stack ? 22 : 20} color={fg} /> : null}
        <Text style={[stack ? styles.labelStack : styles.label, { color: fg }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TOUCH + 4,
    paddingHorizontal: SPACE.lg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stack: { minHeight: 60, paddingHorizontal: SPACE.xs, paddingVertical: SPACE.sm },
  content: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  contentStack: { flexDirection: 'column', gap: 3 },
  label: { fontSize: FONT.bodyLg, fontWeight: '700' },
  labelStack: { fontSize: FONT.small, fontWeight: '600' },
});
