// Chọn đối thủ: hai ô lớn "Chơi với máy" / "2 người".
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui';
import { FONT, RADIUS, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { Opponent } from '@/libs/match/session';

const OPTIONS: Array<{ value: Opponent; label: string; sub: string; icon: IconName }> = [
  { value: 'ai', label: 'Chơi với máy', sub: '3 mức độ khó', icon: 'cpu' },
  { value: 'human', label: '2 người', sub: 'Chung một máy', icon: 'users' },
];

export function OpponentPicker({ value, onChange }: { value: Opponent; onChange: (v: Opponent) => void }) {
  const t = useTheme();
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Đối thủ">
      {OPTIONS.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.label}
            style={({ pressed }) => [
              styles.tile,
              { borderColor: active ? t.primary : t.border, backgroundColor: active ? t.primarySoft : t.surface },
              pressed && { opacity: 0.75 },
            ]}
          >
            <View style={[styles.icon, { backgroundColor: active ? t.primary : t.surfaceAlt }]}>
              <Icon name={o.icon} size={22} color={active ? t.primaryText : t.textMuted} />
            </View>
            <Text style={[styles.label, { color: active ? t.primary : t.text }]}>{o.label}</Text>
            <Text style={[styles.sub, { color: t.textMuted }]}>{o.sub}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACE.md },
  tile: { flex: 1, borderWidth: 1.5, borderRadius: RADIUS.lg, padding: SPACE.md, gap: 2 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: SPACE.sm },
  label: { fontSize: FONT.bodyLg, fontWeight: '700' },
  sub: { fontSize: FONT.small },
});
