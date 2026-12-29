// Tạm dừng ván: nút tròn trên thanh tiêu đề, và lớp che kín bàn trong lúc dừng (để không ai được lợi thời gian suy
// nghĩ). Bàn vẫn giữ nguyên bên dưới, không dựng lại.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FONT, SPACE, TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { Button } from './Button';
import { Icon } from './Icon';

export function PauseButton({ onPress, disabled = false }: { onPress: () => void; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="Tạm dừng"
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: t.surface, borderColor: t.border },
        (pressed || disabled) && { opacity: disabled ? 0.35 : 0.6 },
      ]}
    >
      <Icon name="pause" size={20} color={t.text} />
    </Pressable>
  );
}

export function PauseCover({ sub, onResume }: { sub: string; onResume: () => void }) {
  const t = useTheme();
  return (
    <View style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: t.surface }]}>
      <Icon name="pause" size={40} color={t.textMuted} />
      <Text style={[styles.title, { color: t.text }]}>Đã tạm dừng</Text>
      <Text style={[styles.sub, { color: t.textMuted }]}>{sub}</Text>
      <Button label="Tiếp tục" icon="play" variant="primary" onPress={onResume} style={styles.resume} />
    </View>
  );
}

const styles = StyleSheet.create({
  button: { width: TOUCH - 4, height: TOUCH - 4, borderRadius: (TOUCH - 4) / 2, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cover: { alignItems: 'center', justifyContent: 'center', padding: SPACE.xl, gap: SPACE.sm },
  title: { fontSize: FONT.h2, fontWeight: '700' },
  sub: { fontSize: FONT.body, textAlign: 'center' },
  resume: { marginTop: SPACE.md, alignSelf: 'stretch' },
});
