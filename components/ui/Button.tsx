import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { FONT, RADIUS, SPACE, TOUCH, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'danger' | 'destructive';

/**
 * Nút bấm. `layout="stack"`: biểu tượng trên, chữ dưới (hàng nút trong ván);
 * mặc định biểu tượng và chữ nằm ngang. `danger`: chữ đỏ (Xin thua); `destructive`: nền đỏ, chỉ dùng trong hộp thoại.
 */
export function Button({
  label,
  onPress,
  variant = 'secondary',
  icon,
  layout = 'row',
  disabled,
  selected,
  left,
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
  /** Số lượt còn lại, hiện thành huy hiệu cạnh biểu tượng (chỉ với `layout="stack"`). */
  left?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = { primary: t.primary, secondary: t.surfaceAlt, danger: t.surfaceAlt, destructive: t.dangerFill }[variant];
  const fg = { primary: t.primaryText, secondary: t.text, danger: t.danger, destructive: t.onDangerFill }[variant];
  const filled = variant === 'primary' || variant === 'destructive';
  const stack = layout === 'stack';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={left === undefined ? label : `${label}, còn ${left} lần`}
      accessibilityState={{ disabled: !!disabled, selected }}
      style={({ pressed }) => [
        styles.button,
        stack && styles.stack,
        { backgroundColor: bg, borderColor: filled ? bg : t.border },
        variant === 'primary' && !disabled && cardShadow(t, 2),
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <View style={[styles.content, stack && styles.contentStack]}>
        {icon ? (
          <View>
            <Icon name={icon} size={stack ? 22 : 20} color={fg} />
            {left !== undefined ? (
              <View style={[styles.badge, { backgroundColor: left ? t.primary : t.border }]}>
                <Text style={[styles.badgeText, { color: left ? t.primaryText : t.textMuted }]} allowFontScaling={false}>
                  {left}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
        <Text
          style={[stack ? styles.labelStack : styles.label, { color: fg }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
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
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.38 },
  content: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  contentStack: { flexDirection: 'column', gap: 3 },
  label: { flexShrink: 1, fontSize: FONT.bodyLg, fontWeight: '700' },
  labelStack: { fontSize: FONT.small, fontWeight: '600' },
  badge: { position: 'absolute', left: 16, top: -6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: FONT.caption, lineHeight: 16, fontWeight: '800', includeFontPadding: false },
});
