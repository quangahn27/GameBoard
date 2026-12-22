import { type ReactNode, useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { SERIF, useTheme } from './theme';

/** Tấm gỗ: nền chuyển màu và vân gỗ vẽ bằng SVG, nội dung nằm phía trên. */
export function WoodPanel({
  children,
  style,
  radius = 14,
}: {
  children?: ReactNode;
  style?: ViewStyle | ViewStyle[];
  radius?: number;
}) {
  const t = useTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });
  return (
    <View
      style={[{ borderRadius: radius, overflow: 'hidden', backgroundColor: t.wood }, style]}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {size.w > 0 ? (
        <Svg style={StyleSheet.absoluteFill} width={size.w} height={size.h} pointerEvents="none">
          <Defs>
            <LinearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={t.woodLight} />
              <Stop offset="1" stopColor={t.wood} />
            </LinearGradient>
          </Defs>
          <Rect width={size.w} height={size.h} fill="url(#wood)" />
          {grainPaths(size.w, size.h).map((d, i) => (
            <Path
              key={i}
              d={d}
              stroke={t.woodGrain}
              strokeOpacity={i % 3 === 0 ? 0.28 : 0.16}
              strokeWidth={i % 4 === 0 ? 1.6 : 1}
              fill="none"
            />
          ))}
        </Svg>
      ) : null}
      {children}
    </View>
  );
}

/** Các đường vân gỗ nằm ngang, uốn nhẹ; cố định theo kích thước để không nhấp nháy khi vẽ lại. */
function grainPaths(w: number, h: number): string[] {
  const n = Math.max(3, Math.round(h / 9));
  const paths: string[] = [];
  for (let i = 0; i < n; i++) {
    const y = ((i + 0.5) * h) / n;
    const a = 3 + ((i * 7) % 5);
    const dir = i % 2 ? 1 : -1;
    const y1 = y + dir * a;
    const y2 = y - dir * a * 0.7;
    paths.push(`M0 ${y.toFixed(1)} C${(w * 0.3).toFixed(1)} ${y1.toFixed(1)} ${(w * 0.6).toFixed(1)} ${y2.toFixed(1)} ${w} ${(y + dir).toFixed(1)}`);
  }
  return paths;
}

/** Độ dày khung gỗ quanh bàn cờ (mỗi cạnh, tính cả viền trong). Trừ 2 lần giá trị này khi tính cỡ bàn. */
export const BOARD_FRAME = 12;

/** Khung gỗ bao quanh bàn cờ. */
export function BoardFrame({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <WoodPanel radius={10} style={styles.frame}>
      <View style={[styles.frameInner, { borderColor: t.woodGrain }]}>{children}</View>
    </WoodPanel>
  );
}

/** Dòng trạng thái ván (lượt đi, kết quả) trong khung nhỏ; `sub` là dòng phụ bên dưới. */
export function StatusPlate({ text, sub, highlight }: { text: string; sub?: string | null; highlight?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.status,
        { backgroundColor: t.surface, borderColor: highlight ? t.primary : t.border },
        highlight && { borderWidth: 2 },
      ]}
    >
      <Text
        style={[styles.statusText, { color: highlight ? t.primary : t.text }, highlight && { fontWeight: '700' }]}
        numberOfLines={2}
        accessibilityLiveRegion="polite"
      >
        {text}
      </Text>
      {sub ? <Text style={[styles.statusSub, { color: t.textMuted }]}>{sub}</Text> : null}
    </View>
  );
}

/** Khung chú thích luật chơi trên màn hình thiết lập ván. */
export function RulesNote({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.rules, { backgroundColor: t.surface, borderColor: t.border, borderLeftColor: t.wood }]}>
      <Text style={[styles.rulesTitle, { color: t.text }]}>Luật chơi</Text>
      <Text style={[styles.rulesText, { color: t.textMuted }]}>{children}</Text>
    </View>
  );
}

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
        active && styles.playerActive,
      ]}
    >
      <View style={[styles.playerIcon, { backgroundColor: t.surfaceAlt }]}>{icon}</View>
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
  title?: string;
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
      {title !== undefined ? (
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
      ) : null}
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
        variant === 'primary' && styles.buttonPrimary,
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.7 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, { color: fg }, variant === 'primary' && styles.buttonPrimaryText]}>
        {label}
      </Text>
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
      <View style={[styles.segment, { backgroundColor: t.surfaceAlt, borderColor: t.border }]}>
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
                active && { backgroundColor: t.primary, borderColor: t.primary },
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: active ? t.primaryText : t.textMuted },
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
  title: { fontSize: 23, fontWeight: '700', flex: 1, fontFamily: SERIF },
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
  buttonPrimary: { minHeight: 52, elevation: 3 },
  buttonPrimaryText: { fontSize: 17, fontFamily: SERIF, fontWeight: '700', letterSpacing: 0.5 },
  segmentBlock: { marginBottom: 20 },
  segmentLabel: { fontSize: 15, marginBottom: 8, fontFamily: SERIF, fontWeight: '700' },
  segment: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4, borderWidth: 1 },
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
  rules: { borderRadius: 12, borderWidth: 1, borderLeftWidth: 4, padding: 14, marginBottom: 20 },
  rulesTitle: { fontSize: 15, fontFamily: SERIF, fontWeight: '700', marginBottom: 4 },
  rulesText: { fontSize: 14, lineHeight: 21 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8 },
  player: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 8,
    height: 58,
  },
  playerActive: { borderWidth: 2.5, elevation: 3 },
  playerIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  playerName: { flex: 1, fontSize: 17, fontWeight: '700', fontFamily: SERIF },
  playerWins: { fontSize: 24, fontWeight: '700', fontFamily: SERIF, fontVariant: ['tabular-nums'] },
  draws: { alignItems: 'center', minWidth: 36 },
  drawsNum: { fontSize: 19, fontWeight: '700', fontFamily: SERIF },
  drawsLabel: { fontSize: 12, fontFamily: SERIF },
  frame: { padding: BOARD_FRAME - 1.5, elevation: 6 },
  frameInner: { borderWidth: 1.5 },
  status: {
    alignSelf: 'center',
    marginTop: 12,
    marginHorizontal: 16,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: '60%',
  },
  statusText: { fontSize: 17, fontFamily: SERIF, textAlign: 'center' },
  statusSub: { fontSize: 13, marginTop: 2, textAlign: 'center' },
});
