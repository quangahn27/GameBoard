// Bàn cờ đam 10×10 hoặc 8×8 (docs/luat-co-dam.md mục 5): ô sáng / ô tối, quân chỉ ở ô tối.
import { type ReactElement, memo } from 'react';
import { Pressable, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Defs, G, RadialGradient, Rect, Stop } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';

import { type Move, BLACK, WHITE, colorOfPiece, isKing } from '@/libs/engines/codam/engine';
import { DAM_SVGS } from './pieceSvgs';
import { HintArrow } from '@/components/match/HintArrow';
import { useTheme } from '@/hooks/useTheme';

/** Quân cờ đam theo giá trị ô (xem engine): trắng / đen, quân thường / Vua. */
export const DamPiece = memo(function DamPiece({ piece, size }: { piece: number; size: number }) {
  const code = (colorOfPiece(piece) === WHITE ? 'w' : 'b') + (isKing(piece) ? 'K' : 'M');
  // `key`: đổi quân thì vẽ lại từ đầu. Dùng lại hình cũ thì nét không khai màu riêng bị dính màu của quân vừa bị ăn.
  return <SvgXml key={code} xml={DAM_SVGS[code]} width={size} height={size} />;
});

interface Props {
  n: number;
  cells: ArrayLike<number>;
  /** Màu quân ở phía dưới màn hình (WHITE / BLACK). */
  bottom: number;
  width: number;
  /** Ô xuất phát của quân đang chọn. */
  selected: number | null;
  /** Ô quân đang chọn đang đứng (khác `selected` khi đang chạm dở một chuỗi ăn). */
  current: number | null;
  /** Các ô có thể chạm tiếp (ô đến, hoặc ô đáp kế tiếp của chuỗi ăn); `capture`: đó là nước ăn. */
  targets: number[];
  capture: boolean;
  /** Các quân đã bị nhảy qua trong chuỗi đang chạm dở (vẽ mờ, chưa nhấc ra). */
  jumped: number[];
  /** Quân của bên đang đi không được đi khi đang bắt buộc ăn (vẽ mờ). */
  dimmed: number[];
  lastMove: Move | null;
  hint?: Move | null;
  disabled: boolean;
  onSquare: (s: number) => void;
}

export const CoDamBoard = memo(function CoDamBoard(props: Props) {
  const { n, cells, bottom, width, selected, current, targets, capture, jumped, dimmed, lastMove, hint = null, disabled, onSquare } =
    props;
  const t = useTheme();
  const cell = Math.floor(width / n);
  const w = cell * n;
  const flip = bottom === BLACK;

  const colRow = (s: number) => {
    const x = s % n;
    const y = Math.floor(s / n);
    return flip ? { col: n - 1 - x, row: y } : { col: x, row: n - 1 - y };
  };
  const center = (s: number) => {
    const { col, row } = colRow(s);
    return { cx: (col + 0.5) * cell, cy: (row + 0.5) * cell };
  };

  const handlePress = (e: GestureResponderEvent) => {
    if (disabled) return;
    const col = Math.floor(e.nativeEvent.locationX / cell);
    const row = Math.floor(e.nativeEvent.locationY / cell);
    if (col < 0 || col >= n || row < 0 || row >= n) return;
    const x = flip ? n - 1 - col : col;
    const y = flip ? row : n - 1 - row;
    onSquare(y * n + x);
  };

  const squares: ReactElement[] = [];
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      // Ô (0,0) của mỗi bên là ô tối: ô tối có (x + y) chẵn, cũng là (col + row) lẻ trên màn hình.
      const dark = (col + row) % 2 === 1;
      squares.push(
        <Rect key={`${row}-${col}`} x={col * cell} y={row * cell} width={cell} height={cell} fill={dark ? t.sqDark : t.sqLight} />,
      );
    }
  }

  const marks: ReactElement[] = [];
  const mark = (key: string, s: number, fill: string) => {
    const { col, row } = colRow(s);
    marks.push(<Rect key={key} x={col * cell} y={row * cell} width={cell} height={cell} fill={fill} />);
  };
  if (lastMove) {
    mark('lf', lastMove.from, t.sqLastMove);
    lastMove.path.forEach((s, i) => mark(`lp${i}`, s, t.sqLastMove));
  }
  if (hint) {
    mark('hf', hint.from, t.sqHint);
    mark('ht', hint.to, t.sqHint);
  }
  if (current !== null) mark('sel', current, t.sqSelected);

  const dots = targets.map((s) => {
    const { cx, cy } = center(s);
    return capture ? (
      <Circle key={s} cx={cx} cy={cy} r={cell * 0.4} stroke={t.moveHint} strokeWidth={cell * 0.08} fill="none" />
    ) : (
      <Circle key={s} cx={cx} cy={cy} r={cell * 0.15} fill={t.moveHint} />
    );
  });

  const size = Math.round(cell * 0.86);
  const faded = new Set([...jumped, ...dimmed]);
  const pieces: ReactElement[] = [];
  for (let s = 0; s < n * n; s++) {
    const v = cells[s];
    if (!v) continue;
    // Quân đang chạm dở chuỗi ăn: vẽ ở ô đang đứng thay cho ô xuất phát.
    if (s === selected && current !== null && current !== selected) continue;
    const { cx, cy } = center(s);
    pieces.push(
      <View
        key={s}
        pointerEvents="none"
        style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2, width: size, height: size, opacity: faded.has(s) ? 0.4 : 1 }}
      >
        <DamPiece piece={v} size={size} />
      </View>,
    );
  }
  if (selected !== null && current !== null && current !== selected) {
    const { cx, cy } = center(current);
    pieces.push(
      <View key="moving" pointerEvents="none" style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2, width: size, height: size }}>
        <DamPiece piece={cells[selected]} size={size} />
      </View>,
    );
  }

  const arrows: ReactElement[] = [];
  if (hint) {
    let a = hint.from;
    hint.path.forEach((s, i) => {
      const p = center(a);
      const q = center(s);
      arrows.push(<HintArrow key={i} x1={p.cx} y1={p.cy} x2={q.cx} y2={q.cy} cell={cell} color={t.hintArrow} />);
      a = s;
    });
  }

  return (
    <View style={{ width: w, height: w, borderRadius: 4, overflow: 'hidden' }}>
      <Svg width={w} height={w} style={{ position: 'absolute' }}>
        {squares}
        {marks}
      </Svg>
      {pieces}
      <Svg width={w} height={w} style={{ position: 'absolute' }} pointerEvents="none">
        {dots}
        <G>{arrows}</G>
      </Svg>
      <Pressable
        onPress={handlePress}
        style={{ position: 'absolute', left: 0, top: 0, width: w, height: w }}
        accessibilityLabel="Bàn cờ đam"
      />
    </View>
  );
});

/** Biểu tượng trong menu: góc bàn cờ đam với một quân trắng và một Vua đen. */
export function CoDamIcon({ size }: { size: number }) {
  const t = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="damW" cx="38%" cy="32%" r="80%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.6" stopColor="#F1E7D2" />
          <Stop offset="1" stopColor="#C9B896" />
        </RadialGradient>
        <RadialGradient id="damB" cx="38%" cy="32%" r="80%">
          <Stop offset="0" stopColor="#6A4A3A" />
          <Stop offset="0.6" stopColor="#3A2418" />
          <Stop offset="1" stopColor="#1A0E08" />
        </RadialGradient>
      </Defs>
      <Rect x={6} y={6} width={44} height={44} fill={t.sqLight} />
      <Rect x={50} y={6} width={44} height={44} fill={t.sqDark} />
      <Rect x={6} y={50} width={44} height={44} fill={t.sqDark} />
      <Rect x={50} y={50} width={44} height={44} fill={t.sqLight} />
      <Circle cx={28} cy={72} r={19} fill="url(#damW)" stroke="#6B5A3A" strokeWidth={2.5} />
      <Circle cx={28} cy={72} r={12} fill="none" stroke="#6B5A3A" strokeWidth={1.5} opacity={0.5} />
      <Circle cx={72} cy={28} r={19} fill="url(#damB)" stroke="#000000" strokeWidth={2.5} />
      <Circle cx={72} cy={28} r={12} fill="none" stroke="#D9A55B" strokeWidth={2} />
    </Svg>
  );
}
