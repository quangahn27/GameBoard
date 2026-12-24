import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FONT, SPACE, TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { Icon } from './Icon';

/** Thanh tiêu đề: nút quay lại, tiêu đề (và dòng phụ), phần bên phải. */
export function Header({ title, subtitle, onBack, right }: { title: string; subtitle?: string; onBack?: () => void; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          hitSlop={8}
          style={({ pressed }) => [styles.side, pressed && { opacity: 0.5 }]}
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
        >
          <Icon name="back" size={26} color={t.text} />
        </Pressable>
      ) : (
        <View style={styles.gap} />
      )}
      <View style={styles.center}>
        <Text style={[styles.title, { color: t.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: t.textMuted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACE.sm },
  side: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  gap: { width: SPACE.sm },
  center: { flex: 1, paddingHorizontal: SPACE.xs },
  title: { fontSize: FONT.title + 2, fontWeight: '700' },
  subtitle: { fontSize: FONT.small, marginTop: 1 },
  right: { minWidth: TOUCH, alignItems: 'flex-end', justifyContent: 'center', paddingRight: SPACE.sm },
});
