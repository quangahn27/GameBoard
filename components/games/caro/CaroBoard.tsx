import { memo } from 'react';
import { Pressable, View, type GestureResponderEvent } from 'react-native';
import Svg, { G, Line, Rect } from 'react-native-svg';

import type { CaroState } from '@/libs/engines/caro/engine';
import { OMark, XMark } from './pieces';
import { useTheme } from '@/hooks/useTheme';

interface Props {
  state: CaroState;
  /** Cạnh bàn cờ (dp). */
  width: number;
  disabled: boolean;
  /** Ô đang chọn, chờ chạm lần nữa để đặt quân: vẽ quân mờ của bên tới lượt. */
  pending?: number | null;
  /** Ô gợi ý (docs/goi-y.md): tô màu gợi ý và vẽ quân mờ. */
  hint?: number | null;
  onPressCell: (index: number) => void;
}

export const CaroBoard = memo(function CaroBoard({
  state,
  width,
  disabled,
  pending = null,
  hint = null,
  onPressCell,
}: Props) {
  const t = useTheme();
  const n = state.config.size;
  const cell = Math.floor(width / n);
  const side = cell * n;
  const last = state.moves.length ? state.moves[state.moves.length - 1] : -1;
  const winLine = state.result?.kind === 'win' ? state.result.line : [];
  const big = n > 3;
  const lineWidth = big ? 1 : 3;

  const handlePress = (e: GestureResponderEvent) => {
    if (disabled) return;
    const { locationX, locationY } = e.nativeEvent;
    const c = Math.floor(locationX / cell);
    const r = Math.floor(locationY / cell);
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    onPressCell(r * n + c);
  };

  const center = (i: number) => ({
    x: (i % n) * cell + cell / 2,
    y: Math.floor(i / n) * cell + cell / 2,
  });

  /** Ô tô màu kèm quân mờ của bên tới lượt (ô đang chọn, ô gợi ý). */
  const ghost = (i: number, fill: string) => {
    const x = (i % n) * cell;
    const y = Math.floor(i / n) * cell;
    return (
      <G>
        <Rect x={x} y={y} width={cell} height={cell} fill={fill} />
        <G opacity={0.5}>
          {state.turn === 'X' ? (
            <XMark x={x} y={y} size={cell} color={t.x} />
          ) : (
            <OMark x={x} y={y} size={cell} color={t.o} />
          )}
        </G>
      </G>
    );
  };

  const lines = [];
  for (let k = 1; k < n; k++) {
    lines.push(
      <Line key={`h${k}`} x1={0} y1={k * cell} x2={side} y2={k * cell} stroke={t.boardLine} strokeWidth={lineWidth} />,
      <Line key={`v${k}`} x1={k * cell} y1={0} x2={k * cell} y2={side} stroke={t.boardLine} strokeWidth={lineWidth} />,
    );
  }

  return (
    <View style={{ width: side, height: side }}>
      <Svg width={side} height={side}>
        <Rect x={0} y={0} width={side} height={side} fill={t.board} />
        {last >= 0 && state.result?.kind !== 'win' ? (
          <Rect
            x={(last % n) * cell}
            y={Math.floor(last / n) * cell}
            width={cell}
            height={cell}
            fill={t.lastMove}
          />
        ) : null}
        {winLine.map((i) => (
          <Rect
            key={`w${i}`}
            x={(i % n) * cell}
            y={Math.floor(i / n) * cell}
            width={cell}
            height={cell}
            fill={t.winCell}
          />
        ))}
        {lines}
        <Rect
          x={lineWidth / 2}
          y={lineWidth / 2}
          width={side - lineWidth}
          height={side - lineWidth}
          fill="none"
          stroke={t.boardLine}
          strokeWidth={lineWidth}
        />
        {state.board.map((p, i) => {
          if (!p) return null;
          const x = (i % n) * cell;
          const y = Math.floor(i / n) * cell;
          return p === 'X' ? (
            <XMark key={i} x={x} y={y} size={cell} color={t.x} />
          ) : (
            <OMark key={i} x={x} y={y} size={cell} color={t.o} />
          );
        })}
        {hint !== null && hint !== pending ? ghost(hint, t.sqHint) : null}
        {pending !== null ? ghost(pending, t.sqSelected) : null}
        {winLine.length ? (
          <Line
            x1={center(winLine[0]).x}
            y1={center(winLine[0]).y}
            x2={center(winLine[winLine.length - 1]).x}
            y2={center(winLine[winLine.length - 1]).y}
            stroke={t.text}
            strokeOpacity={0.55}
            strokeWidth={big ? 3 : 8}
            strokeLinecap="round"
          />
        ) : null}
      </Svg>
      {/* Lớp bắt chạm phủ lên bàn: tọa độ chạm tính theo lớp này. */}
      <Pressable
        onPress={handlePress}
        style={{ position: 'absolute', left: 0, top: 0, width: side, height: side }}
        accessibilityLabel="Bàn cờ caro"
      />
    </View>
  );
});
