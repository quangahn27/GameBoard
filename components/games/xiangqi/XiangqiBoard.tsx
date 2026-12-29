import React, { memo } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';

import { type Side, HIDDEN, PIECE_NAME, fileOf, rankOf } from '@/libs/engines/xiangqi/engine';
import { XIANGQI_SVGS } from './pieceSvgs';
import { UP_SVGS } from '@/components/games/coup/pieceSvgs';
import { HintArrow } from '@/components/match/HintArrow';
import { useFlipAnim } from '@/hooks/useFlipAnim';
import { useTheme } from '@/hooks/useTheme';

/** Mã hình quân: r/b + loại; quân úp (cờ úp) là rBack/bBack. */
export function pieceCode(pc: number): string {
  const color = pc & 8 ? 'b' : 'r';
  return pc & HIDDEN ? `${color}Back` : color + ' KABNRCP'[pc & 7];
}

export const XiangqiPiece = memo(function XiangqiPiece({ code, size }: { code: string; size: number }) {
  // `key`: đổi quân thì vẽ lại từ đầu. Dùng lại hình cũ thì nét không khai màu riêng bị dính màu của quân vừa bị ăn.
  return <SvgXml key={code} xml={XIANGQI_SVGS[code] ?? UP_SVGS[code]} width={size} height={size} />;
});

/** Cờ úp: thời gian hoạt ảnh lật quân (docs/luat-co-up.md mục 7). */
const FLIP_MS = 300;

interface Props {
  /** 90 ô, ô i ở (x = i % 9, y = floor(i / 9)); y = 0 là hàng đáy của Đỏ. */
  cells: ArrayLike<number>;
  /** Bên nằm ở phía dưới màn hình. */
  orientation: Side;
  width: number;
  selected: number | null;
  /** Ô đích của quân đang chọn; true nếu nước đó ăn quân. */
  targets: Map<number, boolean>;
  lastMove: { from: number; to: number } | null;
  checkSquare: number | null;
  /** Nước gợi ý (docs/goi-y.md). */
  hintMove?: { from: number; to: number } | null;
  /** Cờ úp: quân vừa lật ở ô `square`; đổi `key` thì chạy hoạt ảnh lật từ mặt lưng sang mặt quân. */
  flip?: { square: number; key: number } | null;
  disabled: boolean;
  onSquare: (index: number) => void;
}

export const XiangqiBoard = memo(function XiangqiBoard(props: Props) {
  const { cells, orientation, width, selected, targets, lastMove, checkSquare, hintMove = null, flip = null } = props;
  const { disabled, onSquare } = props;
  const t = useTheme();
  const cell = Math.floor(width / 9);
  const w = cell * 9;
  const h = cell * 10;
  const rotated = orientation === 'b';

  // Lật quân: thu bề ngang về 0 (vẫn mặt lưng) rồi mở ra mặt quân.
  const anim = useFlipAnim(flip ? flip.key : null, 1, FLIP_MS, Easing.inOut(Easing.quad));
  const scaleX = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.05, 1] });
  const backOpacity = anim.interpolate({ inputRange: [0, 0.5, 0.5001, 1], outputRange: [1, 1, 0, 0] });

  /** Ô (x, y) → cột/hàng trên màn hình (hàng 0 ở trên cùng). */
  const toScreen = (i: number) => {
    const x = fileOf(i);
    const y = rankOf(i);
    return rotated ? { col: 8 - x, row: y } : { col: x, row: 9 - y };
  };
  const px = (col: number) => (col + 0.5) * cell;
  const py = (row: number) => (row + 0.5) * cell;
  const center = (i: number) => {
    const { col, row } = toScreen(i);
    return { cx: px(col), cy: py(row) };
  };

  const handlePress = (e: GestureResponderEvent) => {
    if (disabled) return;
    const col = Math.floor(e.nativeEvent.locationX / cell);
    const row = Math.floor(e.nativeEvent.locationY / cell);
    if (col < 0 || col > 8 || row < 0 || row > 9) return;
    const x = rotated ? 8 - col : col;
    const y = rotated ? row : 9 - row;
    onSquare(y * 9 + x);
  };

  const stroke = t.xqLine;
  const lines: React.ReactElement[] = [];
  for (let r = 0; r < 10; r++) {
    lines.push(<Line key={`h${r}`} x1={px(0)} y1={py(r)} x2={px(8)} y2={py(r)} stroke={stroke} strokeWidth={1.2} />);
  }
  for (let c = 0; c < 9; c++) {
    if (c === 0 || c === 8) {
      lines.push(<Line key={`v${c}`} x1={px(c)} y1={py(0)} x2={px(c)} y2={py(9)} stroke={stroke} strokeWidth={1.2} />);
    } else {
      // Các đường dọc bên trong bị sông cắt ngang.
      lines.push(
        <Line key={`vt${c}`} x1={px(c)} y1={py(0)} x2={px(c)} y2={py(4)} stroke={stroke} strokeWidth={1.2} />,
        <Line key={`vb${c}`} x1={px(c)} y1={py(5)} x2={px(c)} y2={py(9)} stroke={stroke} strokeWidth={1.2} />,
      );
    }
  }
  // Đường chéo trong hai cung.
  for (const [r0, r1] of [
    [0, 2],
    [7, 9],
  ]) {
    lines.push(
      <Line key={`p${r0}a`} x1={px(3)} y1={py(r0)} x2={px(5)} y2={py(r1)} stroke={stroke} strokeWidth={1.2} />,
      <Line key={`p${r0}b`} x1={px(5)} y1={py(r0)} x2={px(3)} y2={py(r1)} stroke={stroke} strokeWidth={1.2} />,
    );
  }

  const marks: React.ReactElement[] = [];
  if (lastMove) {
    for (const [k, i] of [
      ['lf', lastMove.from],
      ['lt', lastMove.to],
    ] as const) {
      const { cx, cy } = center(i);
      marks.push(<Circle key={k} cx={cx} cy={cy} r={cell * 0.48} fill={t.sqLastMove} />);
    }
  }
  if (hintMove) {
    for (const [k, i] of [
      ['hf', hintMove.from],
      ['ht', hintMove.to],
    ] as const) {
      const { cx, cy } = center(i);
      marks.push(<Circle key={k} cx={cx} cy={cy} r={cell * 0.48} fill={t.sqHint} />);
    }
  }
  if (selected !== null) {
    const { cx, cy } = center(selected);
    marks.push(<Circle key="sel" cx={cx} cy={cy} r={cell * 0.5} fill={t.sqSelected} />);
  }
  if (checkSquare !== null) {
    const { cx, cy } = center(checkSquare);
    marks.push(<Circle key="chk" cx={cx} cy={cy} r={cell * 0.52} fill={t.sqCheck} />);
  }

  const hints = [...targets].map(([i, capture]) => {
    const { cx, cy } = center(i);
    return capture ? (
      <Circle key={i} cx={cx} cy={cy} r={cell * 0.47} stroke={t.moveHint} strokeWidth={cell * 0.08} fill="none" />
    ) : (
      <Circle key={i} cx={cx} cy={cy} r={cell * 0.14} fill={t.moveHint} />
    );
  });

  const size = Math.round(cell * 0.92);
  const pieces: React.ReactElement[] = [];
  for (let i = 0; i < 90; i++) {
    const pc = cells[i];
    if (!pc) continue;
    const { cx, cy } = center(i);
    const box = { position: 'absolute' as const, left: cx - size / 2, top: cy - size / 2, width: size, height: size };
    if (flip && flip.square === i && !(pc & HIDDEN)) {
      pieces.push(
        <Animated.View key={`f${i}`} pointerEvents="none" style={[box, { transform: [{ scaleX }] }]}>
          <XiangqiPiece code={pieceCode(pc)} size={size} />
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, opacity: backOpacity }}>
            <XiangqiPiece code={pieceCode(pc | HIDDEN)} size={size} />
          </Animated.View>
        </Animated.View>,
      );
      continue;
    }
    pieces.push(
      <View key={i} pointerEvents="none" style={box}>
        <XiangqiPiece code={pieceCode(pc)} size={size} />
        {/* Cờ úp: quân úp ghi mờ tên quân ở vị trí xuất phát, là cách nó đi (docs/luat-co-up.md mục 2). */}
        {pc & HIDDEN ? (
          <Text style={[styles.role, { fontSize: Math.round(size * 0.27), lineHeight: size, width: size }]}>
            {PIECE_NAME[pc & 7]}
          </Text>
        ) : null}
      </View>,
    );
  }

  const riverStyle = {
    position: 'absolute' as const,
    top: py(4),
    height: cell,
    width: w / 2,
    textAlign: 'center' as const,
    textAlignVertical: 'center' as const,
    lineHeight: cell,
    fontSize: Math.round(cell * 0.38),
    fontWeight: '600' as const,
    color: stroke,
    opacity: 0.75,
  };

  return (
    <View style={{ width: w, height: h, borderRadius: 6, overflow: 'hidden' }}>
      <Svg width={w} height={h} style={{ position: 'absolute' }}>
        <Rect x={0} y={0} width={w} height={h} fill={t.xqBoard} />
        {lines}
        {marks}
      </Svg>
      <Text style={[riverStyle, { left: 0 }]}>Sở hà</Text>
      <Text style={[riverStyle, { left: w / 2 }]}>Hán giới</Text>
      {pieces}
      <Svg width={w} height={h} style={{ position: 'absolute' }} pointerEvents="none">
        {hints}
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
        style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}
        accessibilityLabel="Bàn cờ tướng"
      />
    </View>
  );
});

const styles = StyleSheet.create({
  role: {
    position: 'absolute',
    left: 0,
    top: 0,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontWeight: '800',
    color: '#FFF3DC',
    opacity: 0.9,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 2,
    textShadowOffset: { width: 0, height: 1 },
  },
});
