import { type ReactNode, useEffect } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from './theme';

/** Bắt nút Back của Android. `handler` trả về true nghĩa là đã xử lý. Nên bọc trong useCallback. */
export function useBackHandler(handler: () => boolean) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', handler);
    return () => sub.remove();
  }, [handler]);
}

/** Thẻ người chơi: biểu tượng quân, tên, số ván thắng; viền màu khi tới lượt. */
export function PlayerCard({
  name,
  icon,
  wins,
  active,
  accent,
}: {
  name: string;
  icon: ReactNode;
  wins: number;
  active: boolean;
  accent: string;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.player,
        { backgroundColor: t.surface, borderColor: active ? accent : t.border },
        active && { borderWidth: 2 },
      ]}
    >
      {icon}
      <Text style={[styles.playerName, { color: t.text }]} numberOfLines={1}>
        {name}
      </Text>
      <Text style={[styles.playerWins, { color: t.text }]}>{wins}</Text>
    </View>
  );
}

/** Hàng tỉ số: hai thẻ người chơi, số ván hòa ở giữa. */
export function ScoreRow({ left, right, draws }: { left: ReactNode; right: ReactNode; draws: number }) {
  const t = useTheme();
  return (
    <View style={styles.scoreRow}>
      {left}
      <View style={styles.draws}>
        <Text style={[styles.drawsNum, { color: t.textMuted }]}>{draws}</Text>
        <Text style={[styles.drawsLabel, { color: t.textMuted }]}>hòa</Text>
      </View>
      {right}
    </View>
  );
}

/** Khung màn hình: nền, chừa vùng tai thỏ/thanh điều hướng, thanh tiêu đề có nút quay lại. */
export function Screen({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack?: () => void;
  children: ReactNode;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: t.bg, paddingTop: insets.top, paddingBottom: insets.bottom + 8 },
      ]}
    >
      <View style={styles.header}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={12}
            style={({ pressed }) => [styles.back, pressed && { opacity: 0.5 }]}
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
          >
            <Text style={[styles.backText, { color: t.primary }]}>‹</Text>
          </Pressable>
        ) : null}
        <Text style={[styles.title, { color: t.text }]} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'secondary',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  style?: object;
}) {
  const t = useTheme();
  const bg = variant === 'primary' ? t.primary : t.surface;
  const fg = variant === 'primary' ? t.primaryText : variant === 'danger' ? t.danger : t.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: variant === 'primary' ? bg : t.border },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.7 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Nhóm lựa chọn dạng nút bấm nằm ngang (chọn 1). */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <View style={styles.segmentBlock}>
      <Text style={[styles.segmentLabel, { color: t.textMuted }]}>{label}</Text>
      <View style={[styles.segment, { backgroundColor: t.surfaceAlt }]}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.segmentItem,
                active && { backgroundColor: t.surface, borderColor: t.border },
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: active ? t.text : t.textMuted },
                  active && { fontWeight: '600' },
                ]}
              >
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  back: { width: 36, height: 40, justifyContent: 'center' },
  backText: { fontSize: 36, lineHeight: 40, fontWeight: '300' },
  title: { fontSize: 22, fontWeight: '700', flex: 1 },
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
  segmentBlock: { marginBottom: 20 },
  segmentLabel: { fontSize: 14, marginBottom: 8 },
  segment: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  segmentItem: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  segmentText: { fontSize: 15 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8 },
  player: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    height: 52,
  },
  playerName: { flex: 1, fontSize: 16, fontWeight: '600' },
  playerWins: { fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  draws: { alignItems: 'center', minWidth: 36 },
  drawsNum: { fontSize: 18, fontWeight: '600' },
  drawsLabel: { fontSize: 12 },
});
