// Bàn cờ gánh: 5×5 giao điểm, đường chéo qua các điểm (x + y) chẵn (docs/luat-co-ganh.md mục 1, 6).
import { type ReactElement, memo, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Defs, Line, RadialGradient, Rect, Stop } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';

import { A, POINTS, hasDiagonals, pt, xOf, yOf } from './engine';
import { GANH_SVGS } from './pieceSvgs';
import { HintArrow } from '../shared/HintArrow';
import { useTheme } from '../../ui/theme';

/** Quân cờ gánh: `color` là A (đỏ) hoặc B (xanh). */
export const GanhPiece = memo(function GanhPiece({ color, size }: { color: number; size: number }) {
  return <SvgXml xml={GANH_SVGS[color === A ? 'a' : 'b']} width={size} height={size} />;
});

/** Thời gian hoạt ảnh lật quân đổi màu (mục 6). */
const FLIP_MS = 280;

interface Props {
  /** 25 điểm, điểm i ở (x = i % 5, y = floor(i / 5)); y = 0 là hàng dưới của A. */
  cells: ArrayLike<number>;
  /** Màu quân ở phía dưới màn hình (A hoặc B). */
  bottom: number;
  width: number;
  selected: number | null;
  /** Điểm đi tới được của quân đang chọn, kèm số quân sẽ gánh được (0 nếu không gánh). */
  targets: Map<number, number>;
  lastMove: { from: number; to: number } | null;
  /** Các điểm vừa đổi màu ở nước vừa đi. */
  flips: number[];
  /** Đổi giá trị thì chạy hoạt ảnh lật các quân trong `flips`; null thì vẽ ngay màu mới. */
  flipKey: number | null;
  hintMove?: { from: number; to: number } | null;
  disabled: boolean;
  onPoint: (i: number) => void;
}

export const CoGanhBoard = memo(function CoGanhBoard(props: Props) {
  const { cells, bottom, width, selected, targets, lastMove, flips, flipKey, hintMove = null, disabled, onPoint } = props;
  const t = useTheme();
  const cell = Math.floor(width / 5);
  const w = cell * 5;
  const flip = bottom !== A;

  // Lật quân: thu bề ngang về 0 (vẫn màu cũ) rồi mở ra với màu mới.
  const anim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (flipKey === null) {
      anim.setValue(1);
      return;
    }
    anim.setValue(0);
    const a = Animated.timing(anim, {
      toValue: 1,
      duration: FLIP_MS,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    });
    a.start();
    return () => a.stop();
  }, [flipKey, anim]);
  const scaleX = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.05, 1] });
  const oldOpacity = anim.interpolate({ inputRange: [0, 0.5, 0.5001, 1], outputRange: [1, 1, 0, 0] });

  /** Điểm → tâm trên màn hình. */
  const center = (i: number) => {
    const x = xOf(i);
    const y = yOf(i);
    const col = flip ? 4 - x : x;
    const row = flip ? y : 4 - y;
    return { cx: (col + 0.5) * cell, cy: (row + 0.5) * cell };
  };

  const handlePress = (e: GestureResponderEvent) => {
    if (disabled) return;
    const col = Math.floor(e.nativeEvent.locationX / cell);
    const row = Math.floor(e.nativeEvent.locationY / cell);
    if (col < 0 || col > 4 || row < 0 || row > 4) return;
    onPoint(flip ? pt(4 - col, row) : pt(col, 4 - row));
  };

  const stroke = t.xqLine;
  const lines: ReactElement[] = [];
  const seg = (key: string, a: number, b: number) => {
    const p = center(a);
    const q = center(b);
    lines.push(<Line key={key} x1={p.cx} y1={p.cy} x2={q.cx} y2={q.cy} stroke={stroke} strokeWidth={1.6} />);
  };
  for (let k = 0; k < 5; k++) {
    seg(`h${k}`, pt(0, k), pt(4, k));
    seg(`v${k}`, pt(k, 0), pt(k, 4));
  }
  for (let i = 0; i < POINTS; i++) {
    if (!hasDiagonals(i)) continue;
    const x = xOf(i);
    const y = yOf(i);
    if (x < 4 && y < 4) seg(`d${i}`, i, pt(x + 1, y + 1));
    if (x < 4 && y > 0) seg(`a${i}`, i, pt(x + 1, y - 1));
  }

  const marks: ReactElement[] = [];
  const mark = (key: string, i: number, r: number, fill: string) => {
    const { cx, cy } = center(i);
    marks.push(<Circle key={key} cx={cx} cy={cy} r={cell * r} fill={fill} />);
  };
  if (lastMove) {
    mark('lf', lastMove.from, 0.42, t.sqLastMove);
    mark('lt', lastMove.to, 0.46, t.sqLastMove);
  }
  if (hintMove) {
    mark('hf', hintMove.from, 0.46, t.sqHint);
    mark('ht', hintMove.to, 0.46, t.sqHint);
  }
  if (selected !== null) mark('sel', selected, 0.48, t.sqSelected);

  // Điểm đi được: chấm nhỏ; đi vào đó gánh được quân thì có thêm vòng viền đậm.
  const dots = [...targets].map(([i, gain]) => {
    const { cx, cy } = center(i);
    return gain > 0 ? (
      <Circle key={i} cx={cx} cy={cy} r={cell * 0.2} fill={t.moveHint} stroke={t.sqCheck} strokeWidth={cell * 0.07} />
    ) : (
      <Circle key={i} cx={cx} cy={cy} r={cell * 0.13} fill={t.moveHint} />
    );
  });

  const size = Math.round(cell * 0.8);
  const flipping = new Set(flipKey === null ? [] : flips);
  const pieces: ReactElement[] = [];
  for (let i = 0; i < POINTS; i++) {
    const c = cells[i];
    if (!c) continue;
    const { cx, cy } = center(i);
    const box = { position: 'absolute' as const, left: cx - size / 2, top: cy - size / 2, width: size, height: size };
    if (flipping.has(i)) {
      pieces.push(
        <Animated.View key={`f${i}`} pointerEvents="none" style={[box, { transform: [{ scaleX }] }]}>
          <GanhPiece color={c} size={size} />
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, opacity: oldOpacity }}>
            <GanhPiece color={3 - c} size={size} />
          </Animated.View>
        </Animated.View>,
      );
    } else {
      pieces.push(
        <View key={i} pointerEvents="none" style={box}>
          <GanhPiece color={c} size={size} />
        </View>,
      );
    }
  }

  return (
    <View style={{ width: w, height: w, borderRadius: 6, overflow: 'hidden' }}>
      <Svg width={w} height={w} style={{ position: 'absolute' }}>
        <Rect x={0} y={0} width={w} height={w} fill={t.xqBoard} />
        {lines}
        {marks}
      </Svg>
      {pieces}
      <Svg width={w} height={w} style={{ position: 'absolute' }} pointerEvents="none">
        {dots}
        {hintMove ? (
          <HintArrow
            x1={center(hintMove.from).cx}
            y1={center(hintMove.from).cy}
            x2={center(hintMove.to).cx}
            y2={center(hintMove.to).cy}
            cell={cell}
            color={t.hintArrow}
          />
        ) : null}
      </Svg>
      <Pressable
        onPress={handlePress}
        style={{ position: 'absolute', left: 0, top: 0, width: w, height: w }}
        accessibilityLabel="Bàn cờ gánh"
      />
    </View>
  );
});

/** Biểu tượng trong menu: góc bàn cờ gánh với một quân đỏ, một quân xanh. */
export function CoGanhIcon({ size }: { size: number }) {
  const t = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="ganhA" cx="38%" cy="32%" r="75%">
          <Stop offset="0" stopColor="#FF8A8A" />
          <Stop offset="0.6" stopColor="#D7263D" />
          <Stop offset="1" stopColor="#8E1022" />
        </RadialGradient>
        <RadialGradient id="ganhB" cx="38%" cy="32%" r="75%">
          <Stop offset="0" stopColor="#8FB4FF" />
          <Stop offset="0.6" stopColor="#1E5BD8" />
          <Stop offset="1" stopColor="#0F3389" />
        </RadialGradient>
      </Defs>
      {[14, 50, 86].map((v) => (
        <Line key={`h${v}`} x1={14} y1={v} x2={86} y2={v} stroke={t.xqLine} strokeWidth={3} />
      ))}
      {[14, 50, 86].map((v) => (
        <Line key={`v${v}`} x1={v} y1={14} x2={v} y2={86} stroke={t.xqLine} strokeWidth={3} />
      ))}
      <Line x1={14} y1={14} x2={86} y2={86} stroke={t.xqLine} strokeWidth={3} />
      <Line x1={86} y1={14} x2={14} y2={86} stroke={t.xqLine} strokeWidth={3} />
      <Circle cx={30} cy={70} r={22} fill="url(#ganhA)" stroke="#5E0A16" strokeWidth={3} />
      <Circle cx={70} cy={30} r={22} fill="url(#ganhB)" stroke="#0A2160" strokeWidth={3} />
    </Svg>
  );
}
