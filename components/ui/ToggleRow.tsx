// Một dòng cài đặt bật / tắt: nhãn, ghi chú và công tắc. Chạm cả dòng đều được.
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { FONT, SPACE, TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export function ToggleRow({ label, note, value, onChange }: { label: string; note?: string; value: boolean; onChange: (on: boolean) => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={note ? `${label}. ${note}` : label}
      accessibilityState={{ checked: value }}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.text}>
        <Text style={[styles.label, { color: t.text }]}>{label}</Text>
        {note ? <Text style={[styles.note, { color: t.textMuted }]}>{note}</Text> : null}
      </View>
      {/* Công tắc chỉ để nhìn: cả dòng nhận chạm và được đọc như một công tắc. */}
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Switch
          value={value}
          trackColor={{ true: t.primary, false: t.outline }}
          thumbColor={value ? t.primaryText : t.surface}
          ios_backgroundColor={t.outline}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  text: { flex: 1, gap: 2 },
  label: { fontSize: FONT.bodyLg, fontWeight: '600' },
  note: { fontSize: FONT.small, lineHeight: 18 },
});
