import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { FONT, RADIUS, SPACE, TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

/** Ô nhập số: giá trị được chốt (và đưa về giới hạn) khi rời ô. */
export function NumberField({ label, value, onCommit }: { label: string; value: number; onCommit: (v: number) => void }) {
  const t = useTheme();
  const [text, setText] = useState(String(value));
  const [editing, setEditing] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: t.textMuted }]}>{label}</Text>
      <TextInput
        value={editing ? text : String(value)}
        onFocus={() => {
          setText(String(value));
          setEditing(true);
        }}
        onChangeText={(s) => setText(s.replace(/[^0-9]/g, ''))}
        onEndEditing={() => {
          setEditing(false);
          onCommit(Number(text));
        }}
        keyboardType="number-pad"
        maxLength={3}
        selectTextOnFocus
        style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.surfaceAlt }]}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flex: 1 },
  label: { fontSize: FONT.small, marginBottom: SPACE.xs },
  input: { minHeight: TOUCH - 4, borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: SPACE.md, fontSize: FONT.title },
});
