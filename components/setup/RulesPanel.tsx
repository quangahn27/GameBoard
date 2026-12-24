// Thẻ "Luật chơi" thu gọn: bấm để mở / đóng phần luật tóm tắt.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import { FONT, RADIUS, SPACE, TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export function RulesPanel({ text }: { text: string }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.panel, { backgroundColor: t.surface, borderColor: t.border }]}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        style={({ pressed }) => [styles.head, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel="Luật chơi"
      >
        <Icon name="book" size={20} color={t.primary} />
        <Text style={[styles.title, { color: t.text }]}>Luật chơi</Text>
        <View style={open && styles.flip}>
          <Icon name="expand" size={20} color={t.textMuted} />
        </View>
      </Pressable>
      {open ? <Text style={[styles.text, { color: t.textMuted }]}>{text}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: SPACE.lg },
  head: { minHeight: TOUCH + 4, flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  title: { flex: 1, fontSize: FONT.bodyLg, fontWeight: '700' },
  flip: { transform: [{ rotate: '180deg' }] },
  text: { fontSize: FONT.body, lineHeight: 22, paddingBottom: SPACE.lg },
});
