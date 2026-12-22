// Danh sách game trong menu. Thêm game mới: viết module trong src/games/<tên>/ rồi thêm 1 mục vào đây.
import type { ComponentType } from 'react';
import { Text, View } from 'react-native';
import Svg from 'react-native-svg';

import { CaroGame } from './caro/CaroGame';
import { ChessGame } from './chess/ChessGame';
import { PieceIcon } from './chess/ChessBoard';
import { OMark, XMark } from './caro/pieces';
import { useTheme } from '../ui/theme';

export interface GameProps {
  /** Quay về menu. */
  onExit: () => void;
}

export interface GameDefinition {
  id: string;
  title: string;
  subtitle: string;
  Icon: ComponentType<{ size: number }>;
  /** Chưa có thì menu hiện "Sắp có". */
  Component?: ComponentType<GameProps>;
}

function CaroIcon({ size }: { size: number }) {
  const t = useTheme();
  const h = size / 2;
  return (
    <Svg width={size} height={size}>
      <XMark x={0} y={0} size={h} color={t.x} />
      <OMark x={h} y={0} size={h} color={t.o} />
      <OMark x={0} y={h} size={h} color={t.o} />
      <XMark x={h} y={h} size={h} color={t.x} />
    </Svg>
  );
}

function GlyphIcon({ size, glyph, color }: { size: number; glyph: string; color: string }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.72, color, lineHeight: size }}>{glyph}</Text>
    </View>
  );
}

export const GAMES: GameDefinition[] = [
  {
    id: 'caro',
    title: 'Cờ caro',
    subtitle: 'Bàn 15×15 (5 quân) hoặc X O 3×3',
    Icon: CaroIcon,
    Component: CaroGame,
  },
  {
    id: 'chess',
    title: 'Cờ vua',
    subtitle: 'Luật FIDE, chơi với máy hoặc 2 người',
    Icon: ({ size }) => <PieceIcon code="wN" size={size} />,
    Component: ChessGame,
  },
  {
    id: 'xiangqi',
    title: 'Cờ tướng',
    subtitle: 'Bàn 9×10, Đỏ đi trước',
    Icon: ({ size }) => <GlyphIcon size={size} glyph="帥" color={useTheme().o} />,
  },
];
