// Bàn cờ lật 8×8 (docs/luat-co-lat.md mục 4): nền gỗ kẻ ô, quân hai mặt đen / trắng.
import { type ReactElement, memo } from 'react';
import { Animated, Pressable, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Defs, Line, RadialGradient, Rect, Stop } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';

import { BLACK, SQUARES, colOf, rowOf, sq } from '@/libs/engines/colat/engine';
import { LAT_SVGS } from './pieceSvgs';
import { useFlipAnim } from '@/hooks/useFlipAnim';
import { useTheme } from '@/hooks/useTheme';

export const LatPiece = memo(function LatPiece({ color, size }: { color: number; size: number }) {
  return <SvgXml xml={LAT_SVGS[color === BLACK ? 'black' : 'white']} width={size} height={size} />;
});

/** Hoạt ảnh lật (mục 4): mỗi quân lật trong FLIP_MS, quân xa hơn 1 ô thì bắt đầu chậm hơn STAGGER_MS. */
const FLIP_MS = 250;
const STAGGER_MS = 70;

/** Khoảng cách (theo số ô) từ ô vừa đặt tới quân bị lật. */
const distance = (a: number, b: number) => Math.max(Math.abs(rowOf(a) - rowOf(b)), Math.abs(colOf(a) - colOf(b)));

/** Thời gian chạy hết hoạt ảnh lật của một nước (ms). */
export function flipDuration(move: number, flips: number[]): number {
  if (!flips.length) return 0;
  const far = Math.max(...flips.map((s) => distance(move, s)));
  return (far - 1) * STAGGER_MS + FLIP_MS;
}

interface Props {
  /** Bàn 10×10 có viền (xem engine). */
  cells: ArrayLike<number>;
  width: number;
  /** Các ô đặt được của bên đang đi (chấm nhỏ); rỗng khi không phải lượt người chơi. */
  targets: number[];
  last: { move: number; flips: number[] } | null;
  /** Đổi giá trị thì chạy hoạt ảnh lật các quân của nước `last`; null thì vẽ ngay. */
  flipKey: number | null;
  /** Ô gợi ý (docs/goi-y.md mục 5): tô sáng và hiện quân mờ màu `hintColor` (bên tới lượt). */
  hint?: number | null;
  hintColor: number;
  disabled: boolean;
  onSquare: (s: number) => void;
}

export const CoLatBoard = memo(function CoLatBoard(props: Props) {
  const { cells, width, targets, last, flipKey, hint = null, hintColor, disabled, onSquare } = props;
  const t = useTheme();
  const cell = Math.floor(width / 8);
  const w = cell * 8;

  // Giá trị hoạt ảnh tính bằng ms kể từ lúc đặt quân; quân xa hơn bắt đầu lật muộn hơn.
  const total = last ? Math.max(1, flipDuration(last.move, last.flips)) : 1;
  const anim = useFlipAnim(flipKey, total, total);

  const left = (s: number) => colOf(s) * cell;
  const top = (s: number) => rowOf(s) * cell;

  const handlePress = (e: GestureResponderEvent) => {
    if (disabled) return;
    const col = Math.floor(e.nativeEvent.locationX / cell);
    const row = Math.floor(e.nativeEvent.locationY / cell);
    if (col < 0 || col > 7 || row < 0 || row > 7) return;
    onSquare(sq(row, col));
  };

  const grid: ReactElement[] = [];
  for (let k = 0; k <= 8; k++) {
    const v = k * cell;
    grid.push(<Line key={`h${k}`} x1={0} y1={v} x2={w} y2={v} stroke={t.xqLine} strokeWidth={k % 8 === 0 ? 2 : 1} />);
    grid.push(<Line key={`v${k}`} x1={v} y1={0} x2={v} y2={w} stroke={t.xqLine} strokeWidth={k % 8 === 0 ? 2 : 1} />);
  }
  for (const [r, c] of [
    [2, 2],
    [2, 6],
    [6, 2],
    [6, 6],
  ]) {
    grid.push(<Circle key={`s${r}${c}`} cx={c * cell} cy={r * cell} r={cell * 0.07} fill={t.xqLine} />);
  }

  const marks: ReactElement[] = [];
  const square = (key: string, s: number, fill: string) =>
    marks.push(<Rect key={key} x={left(s)} y={top(s)} width={cell} height={cell} fill={fill} />);
  if (last) square('last', last.move, t.sqLastMove);
  if (hint !== null) square('hint', hint, t.sqHint);

  const dots = targets
    .filter((s) => s !== hint)
    .map((s) => <Circle key={s} cx={left(s) + cell / 2} cy={top(s) + cell / 2} r={cell * 0.12} fill={t.moveHint} />);

  const size = Math.round(cell * 0.84);
  const pad = (cell - size) / 2;
  const flipping = new Map<number, number>();
  if (last && flipKey !== null) for (const s of last.flips) flipping.set(s, (distance(last.move, s) - 1) * STAGGER_MS);
  const pieces: ReactElement[] = [];
  for (const s of SQUARES) {
    const c = cells[s];
    if (c !== 1 && c !== 2) continue;
    const box = { position: 'absolute' as const, left: left(s) + pad, top: top(s) + pad, width: size, height: size };
    const start = flipping.get(s);
    if (start === undefined) {
      pieces.push(
        <View key={s} pointerEvents="none" style={box}>
          <LatPiece color={c} size={size} />
        </View>,
      );
      continue;
    }
    // Thu bề ngang về 0 với màu cũ, rồi mở ra với màu mới.
    const mid = start + FLIP_MS / 2;
    const scaleX = anim.interpolate({
      inputRange: [0, start, mid, start + FLIP_MS, start + FLIP_MS + 1],
      outputRange: [1, 1, 0.05, 1, 1],
      extrapolate: 'clamp',
    });
    const oldOpacity = anim.interpolate({
      inputRange: [0, mid, mid + 0.01, mid + 1],
      outputRange: [1, 1, 0, 0],
      extrapolate: 'clamp',
    });
    pieces.push(
      <Animated.View key={`f${s}`} pointerEvents="none" style={[box, { transform: [{ scaleX }] }]}>
        <LatPiece color={c} size={size} />
        <Animated.View style={{ position: 'absolute', left: 0, top: 0, opacity: oldOpacity }}>
          <LatPiece color={3 - c} size={size} />
        </Animated.View>
      </Animated.View>,
    );
  }
  if (hint !== null) {
    pieces.push(
      <View
        key="hint"
        pointerEvents="none"
        style={{ position: 'absolute', left: left(hint) + pad, top: top(hint) + pad, width: size, height: size, opacity: 0.5 }}
      >
        <LatPiece color={hintColor} size={size} />
      </View>,
    );
  }

  return (
    <View style={{ width: w, height: w, borderRadius: 6, overflow: 'hidden' }}>
      <Svg width={w} height={w} style={{ position: 'absolute' }}>
        <Rect x={0} y={0} width={w} height={w} fill={t.xqBoard} />
        {marks}
        {grid}
      </Svg>
      {pieces}
      <Svg width={w} height={w} style={{ position: 'absolute' }} pointerEvents="none">
        {dots}
      </Svg>
      <Pressable
        onPress={handlePress}
        style={{ position: 'absolute', left: 0, top: 0, width: w, height: w }}
        accessibilityLabel="Bàn cờ lật"
      />
    </View>
  );
});

/** Biểu tượng trong menu: 4 quân giữa bàn. */
export function CoLatIcon({ size }: { size: number }) {
  const t = useTheme();
  const disc = (cx: number, cy: number, black: boolean) => (
    <Circle
      key={`${cx}${cy}`}
      cx={cx}
      cy={cy}
      r={20}
      fill={black ? 'url(#latB)' : 'url(#latW)'}
      stroke={black ? '#000000' : '#6B6B6B'}
      strokeWidth={2.5}
    />
  );
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="latB" cx="38%" cy="32%" r="80%">
          <Stop offset="0" stopColor="#5A5A5A" />
          <Stop offset="0.6" stopColor="#1C1C1C" />
          <Stop offset="1" stopColor="#000000" />
        </RadialGradient>
        <RadialGradient id="latW" cx="38%" cy="32%" r="80%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.6" stopColor="#ECECEC" />
          <Stop offset="1" stopColor="#BDBDBD" />
        </RadialGradient>
      </Defs>
      <Line x1={50} y1={4} x2={50} y2={96} stroke={t.xqLine} strokeWidth={2.5} />
      <Line x1={4} y1={50} x2={96} y2={50} stroke={t.xqLine} strokeWidth={2.5} />
      {disc(27, 27, false)}
      {disc(73, 27, true)}
      {disc(27, 73, true)}
      {disc(73, 73, false)}
    </Svg>
  );
}
