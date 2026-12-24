// Một mục trong bảng thiết lập: nhãn nhỏ viết hoa, nội dung, dòng ghi chú (nếu có).
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FONT, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export function Field({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: t.textMuted }]}>{label.toUpperCase()}</Text>
      {children}
      {note ? <Text style={[styles.note, { color: t.textMuted }]}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: SPACE.sm },
  label: { fontSize: FONT.caption, fontWeight: '700', letterSpacing: 1 },
  note: { fontSize: FONT.small, lineHeight: 18 },
});
