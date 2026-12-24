import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { FONT, RADIUS, SPACE, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { Icon, type IconName } from './Icon';

/** Thẻ nền trắng bo góc. `title`: tiêu đề nhỏ trong thẻ (kèm biểu tượng). */
export function Card({
  title,
  icon,
  right,
  children,
  style,
}: {
  title?: string;
  icon?: IconName;
  right?: ReactNode;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }, cardShadow(t, 1), style]}>
      {title ? (
        <View style={styles.head}>
          {icon ? <Icon name={icon} size={18} color={t.primary} /> : null}
          <Text style={[styles.title, { color: t.text }]}>{title}</Text>
          <View style={styles.right}>{right}</View>
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth, padding: SPACE.lg, gap: SPACE.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, minHeight: 24 },
  title: { fontSize: FONT.bodyLg, fontWeight: '700' },
  right: { flex: 1, alignItems: 'flex-end' },
});
