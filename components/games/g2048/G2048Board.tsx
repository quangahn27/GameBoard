// Bàn 2048 và hoạt ảnh một nước (docs/luat-2048.md mục 6): các ô trượt tới chỗ mới, ô ghép và ô
// được nâng theo cấp phồng nhẹ, ô mới hiện dần.
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';

import { HintArrow } from '@/components/match/HintArrow';
import { useFlipAnim } from '@/hooks/useFlipAnim';
import { useTheme } from '@/hooks/useTheme';
import type { Dir, MoveResult } from '@/libs/engines/g2048/engine';
import { formatTile } from '@/libs/format';

const SLIDE_MS = 100;
/** Cả nước: trượt xong ở nửa đầu, ô ghép và ô mới hiện ở nửa sau. */
export const MOVE_MS = 2 * SLIDE_MS;

/** Cỡ chữ theo cạnh ô, nhỏ dần khi số có nhiều chữ số (dài nhất là 524288, sau đó viết gọn). */
const FONT_RATIO = [0.5, 0.5, 0.48, 0.4, 0.32, 0.27, 0.23];

/** Hướng của mũi tên gợi ý: [ngang, dọc]. */
const AIM: Record<Dir, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

function useTileColor() {
  const t = useTheme();
  return (value: number) => t.tiles[(Math.log2(value) - 1) % t.tiles.length];
}

function TileFace({ value, size }: { value: number; size: number }) {
  const [bg, fg] = useTileColor()(value);
  const label = formatTile(value);
  return (
    <View style={[styles.face, { width: size, height: size, borderRadius: size * 0.1, backgroundColor: bg }]}>
      <Text
        style={[styles.text, { color: fg, fontSize: size * FONT_RATIO[label.length] }]}
        allowFontScaling={false}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

export function G2048Board({
  size,
  width,
  cells,
  last,
  moveNo,
  hint,
}: {
  size: number;
  width: number;
  cells: number[];
  /** Nước vừa đi, để chạy hoạt ảnh; null (ván mới, đi lại, mở ván dở) thì vẽ ngay thế hiện tại. */
  last: MoveResult | null;
  /** Đổi mỗi khi bàn đổi. Nước mới tới khi hoạt ảnh cũ chưa xong thì bỏ hoạt ảnh cũ, chạy hoạt ảnh mới. */
  moveNo: number;
  /** Hướng gợi ý, vẽ bằng mũi tên giữa bàn. */
  hint: Dir | null;
}) {
  const t = useTheme();
  const gap = Math.round(width * 0.025);
  const tile = (width - gap * (size + 1)) / size;
  const at = (cell: number) => ({ left: gap + (cell % size) * (tile + gap), top: gap + Math.floor(cell / size) * (tile + gap) });

  const key = last ? moveNo : null;
  const slide = useFlipAnim(key, 1, SLIDE_MS, Easing.out(Easing.quad));
  const pop = useFlipAnim(key, 1, MOVE_MS);
  const appear = pop.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [0, 0, 1, 1] });

  // Các ô đổi giá trị trong nước này. Hai ô ghép vào cùng một chỗ thì chỉ tính một lần.
  const changed = last ? [...new Set([...last.slides.filter((s) => s.merged).map((s) => s.to), ...last.raised])] : [];

  const rows = Array.from({ length: size }, (_, r) => cells.slice(r * size, (r + 1) * size).map((v) => (v ? formatTile(v) : 'trống')).join(', '));
  // pointerEvents="none": các ô được tạo lại sau mỗi nước. Nếu ngón tay đặt trên một ô vừa bị thay thì sự kiện nhấc
  // tay bị mất, và lần vuốt sau không được nhận. Để khung bên ngoài (không bao giờ bị thay) nhận chạm.
  return (
    <View
      pointerEvents="none"
      style={{ width, height: width, backgroundColor: t.tileBoard }}
      accessible
      accessibilityLabel={`Bàn 2048. ${rows.map((r, i) => `Hàng ${i + 1}: ${r}`).join('. ')}`}
    >
      {cells.map((_, i) => (
        <View key={i} style={[styles.cell, at(i), { width: tile, height: tile, borderRadius: tile * 0.1, backgroundColor: t.tileEmpty }]} />
      ))}
      {last === null
        ? cells.map((v, i) => (v ? <View key={`t${i}`} style={[styles.cell, at(i)]}><TileFace value={v} size={tile} /></View> : null))
        : last.slides.map((s) => {
            const a = at(s.from);
            const b = at(s.to);
            const from = (d: number) => slide.interpolate({ inputRange: [0, 1], outputRange: [d, 0] });
            return (
              <Animated.View
                key={`${moveNo}:${s.from}`}
                style={[styles.cell, b, { transform: [{ translateX: from(a.left - b.left) }, { translateY: from(a.top - b.top) }] }]}
              >
                <TileFace value={s.value} size={tile} />
              </Animated.View>
            );
          })}
      {changed.map((to) => (
        <Animated.View
          key={`${moveNo}:m${to}`}
          style={[
            styles.cell,
            at(to),
            { opacity: appear, transform: [{ scale: pop.interpolate({ inputRange: [0, 0.5, 0.75, 1], outputRange: [1, 1, 1.12, 1] }) }] },
          ]}
        >
          <TileFace value={cells[to]} size={tile} />
        </Animated.View>
      ))}
      {last ? (
        <Animated.View
          key={`${moveNo}:n`}
          style={[
            styles.cell,
            at(last.spawn.cell),
            { opacity: appear, transform: [{ scale: pop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.3, 0.3, 1] }) }] },
          ]}
        >
          <TileFace value={last.spawn.value} size={tile} />
        </Animated.View>
      ) : null}
      {hint ? (
        <Svg width={width} height={width} style={styles.cell}>
          <HintArrow
            x1={(width / 2) * (1 - 0.6 * AIM[hint][0])}
            y1={(width / 2) * (1 - 0.6 * AIM[hint][1])}
            x2={(width / 2) * (1 + 0.7 * AIM[hint][0])}
            y2={(width / 2) * (1 + 0.7 * AIM[hint][1])}
            cell={width / 4}
            color={t.hintArrow}
          />
        </Svg>
      ) : null}
    </View>
  );
}

/** Biểu tượng: bốn ô ghép thành số 2048. */
export function G2048Icon({ size }: { size: number }) {
  const color = useTileColor();
  const s = size * 0.47;
  const tiles: Array<[text: string, value: number, x: number, y: number]> = [
    ['2', 2, 0, 0],
    ['0', 8, size - s, 0],
    ['4', 64, 0, size - s],
    ['8', 2048, size - s, size - s],
  ];
  return (
    <Svg width={size} height={size}>
      {tiles.map(([text, value, x, y]) => {
        const [bg, fg] = color(value);
        return [
          <Rect key={`r${text}`} x={x} y={y} width={s} height={s} rx={s * 0.16} fill={bg} />,
          <SvgText key={`t${text}`} x={x + s / 2} y={y + s * 0.73} fontSize={s * 0.64} fontWeight="800" textAnchor="middle" fill={fg}>
            {text}
          </SvgText>,
        ];
      })}
    </Svg>
  );
}

const styles = StyleSheet.create({
  cell: { position: 'absolute' },
  face: { alignItems: 'center', justifyContent: 'center' },
  text: { fontWeight: '800', includeFontPadding: false, textAlign: 'center' },
});
