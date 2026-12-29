import React, { memo } from 'react';
import { Pressable, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';
import type { Square } from 'chess.js';

import { PIECE_SVGS } from './pieceSvgs';
import type { Color } from '@/libs/engines/chess/rules';
import { HintArrow } from '@/components/match/HintArrow';
import { useTheme } from '@/hooks/useTheme';

export interface BoardPiece {
  type: string;
  color: Color;
}

interface Props {
  /** chess.board(): hàng 0 là hàng 8. */
  board: (BoardPiece | null)[][];
  /** Bên nằm ở phía dưới màn hình. */
  orientation: Color;
  width: number;
  selected: Square | null;
  /** Ô đích của quân đang chọn; true nếu nước đó ăn quân. */
  targets: Map<Square, boolean>;
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  /** Nước gợi ý (docs/goi-y.md). */
  hintMove?: { from: Square; to: Square } | null;
  disabled: boolean;
  onSquare: (sq: Square) => void;
}

const FILES = 'abcdefgh';

export const PieceIcon = memo(function PieceIcon({ code, size }: { code: string; size: number }) {
  // `key`: đổi quân thì vẽ lại từ đầu. Dùng lại hình cũ thì nét không khai màu riêng bị dính màu của quân vừa bị ăn.
  return <SvgXml key={code} xml={PIECE_SVGS[code]} width={size} height={size} />;
});

export const ChessBoard = memo(function ChessBoard(props: Props) {
  const { board, orientation, width, selected, targets, lastMove, checkSquare, hintMove = null, disabled, onSquare } = props;
  const t = useTheme();
  const cell = Math.floor(width / 8);
  const side = cell * 8;
  const flip = orientation === 'b';

  /** Ô → tọa độ trên màn hình (cột, hàng tính từ trên xuống). */
  const pos = (sq: string) => {
    const file = sq.charCodeAt(0) - 97;
    const rank = sq.charCodeAt(1) - 49;
    return flip ? { col: 7 - file, row: rank } : { col: file, row: 7 - rank };
  };
  const squareAt = (col: number, row: number) =>
    (flip ? FILES[7 - col] + String(row + 1) : FILES[col] + String(8 - row)) as Square;

  const handlePress = (e: GestureResponderEvent) => {
    if (disabled) return;
    const col = Math.floor(e.nativeEvent.locationX / cell);
    const row = Math.floor(e.nativeEvent.locationY / cell);
    if (col < 0 || col > 7 || row < 0 || row > 7) return;
    onSquare(squareAt(col, row));
  };

  const overlays: React.ReactElement[] = [];
  const overlay = (sq: string, color: string, key: string) => {
    const { col, row } = pos(sq);
    overlays.push(<Rect key={key} x={col * cell} y={row * cell} width={cell} height={cell} fill={color} />);
  };
  if (lastMove) {
    overlay(lastMove.from, t.sqLastMove, 'lf');
    overlay(lastMove.to, t.sqLastMove, 'lt');
  }
  if (hintMove) {
    overlay(hintMove.from, t.sqHint, 'hf');
    overlay(hintMove.to, t.sqHint, 'ht');
  }
  if (selected) overlay(selected, t.sqSelected, 'sel');
  if (checkSquare) overlay(checkSquare, t.sqCheck, 'chk');

  const hints = [...targets].map(([sq, capture]) => {
    const { col, row } = pos(sq);
    const cx = col * cell + cell / 2;
    const cy = row * cell + cell / 2;
    return capture ? (
      <Circle key={sq} cx={cx} cy={cy} r={cell * 0.44} stroke={t.moveHint} strokeWidth={cell * 0.08} fill="none" />
    ) : (
      <Circle key={sq} cx={cx} cy={cy} r={cell * 0.16} fill={t.moveHint} />
    );
  });

  const squares = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      squares.push(
        <Rect
          key={`${row}${col}`}
          x={col * cell}
          y={row * cell}
          width={cell}
          height={cell}
          fill={(row + col) % 2 === 0 ? t.sqLight : t.sqDark}
        />,
      );
    }
  }

  const pieces = [];
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (!p) continue;
      const sq = FILES[f] + String(8 - r);
      const { col, row } = pos(sq);
      pieces.push(
        <View
          key={sq}
          pointerEvents="none"
          style={{ position: 'absolute', left: col * cell, top: row * cell, width: cell, height: cell }}
        >
          <PieceIcon code={p.color + p.type.toUpperCase()} size={cell} />
        </View>,
      );
    }
  }

  // Tọa độ: chữ cột ở hàng dưới cùng, số hàng ở cột trái.
  const labelSize = Math.max(9, Math.round(cell * 0.2));
  const labels = [];
  for (let i = 0; i < 8; i++) {
    const fileSq = squareAt(i, 7);
    const rankSq = squareAt(0, i);
    labels.push(
      <Text
        key={`f${i}`}
        style={{
          position: 'absolute',
          left: i * cell + cell - labelSize * 0.8,
          top: side - labelSize * 1.35,
          fontSize: labelSize,
          fontWeight: '600',
          color: (i + 7) % 2 === 0 ? t.sqDark : t.sqLight,
        }}
      >
        {fileSq[0]}
      </Text>,
      <Text
        key={`r${i}`}
        style={{
          position: 'absolute',
          left: 3,
          top: i * cell + 2,
          fontSize: labelSize,
          fontWeight: '600',
          color: i % 2 === 0 ? t.sqDark : t.sqLight,
        }}
      >
        {rankSq[1]}
      </Text>,
    );
  }

  return (
    <View style={{ width: side, height: side, borderRadius: 4, overflow: 'hidden' }}>
      <Svg width={side} height={side} style={{ position: 'absolute' }}>
        {squares}
        {overlays}
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', width: side, height: side }}>
        {labels}
      </View>
      {pieces}
      <Svg width={side} height={side} style={{ position: 'absolute' }} pointerEvents="none">
        {hints}
        {hintMove ? (
          <HintArrow
            x1={(pos(hintMove.from).col + 0.5) * cell}
            y1={(pos(hintMove.from).row + 0.5) * cell}
            x2={(pos(hintMove.to).col + 0.5) * cell}
            y2={(pos(hintMove.to).row + 0.5) * cell}
            cell={cell}
            color={t.hintArrow}
          />
        ) : null}
      </Svg>
      <Pressable
        onPress={handlePress}
        style={{ position: 'absolute', left: 0, top: 0, width: side, height: side }}
        accessibilityLabel="Bàn cờ vua"
      />
    </View>
  );
});
