// Danh sách game trong menu. Thêm game mới: viết module trong src/games/<tên>/ rồi thêm 1 mục vào đây.
// Màn hình của game dựng từ phần chung trong src/games/shared/: GameFlow + GameSetup (thiết lập ván),
// useMatch (điểm, lượt máy, đi lại, xin thua, hòa, thoát) và PlayLayout (khung màn hình chơi).
// Game chỉ cần viết engine/AI, component bàn cờ, cách chọn quân và câu chữ trạng thái.
import type { ComponentType } from 'react';
import Svg from 'react-native-svg';

import { CaroGame } from './caro/CaroGame';
import { ChessGame } from './chess/ChessGame';
import { PieceIcon } from './chess/ChessBoard';
import { XiangqiGame } from './xiangqi/XiangqiGame';
import { XiangqiPiece } from './xiangqi/XiangqiBoard';
import { OMark, XMark } from './caro/pieces';
import { OAnQuanGame } from './oanquan/OAnQuanGame';
import { OAnQuanIcon } from './oanquan/OAnQuanBoard';
import { CoGanhGame } from './coganh/CoGanhGame';
import { CoGanhIcon } from './coganh/CoGanhBoard';
import { CoLatGame } from './colat/CoLatGame';
import { CoLatIcon } from './colat/CoLatBoard';
import { CoDamGame } from './codam/CoDamGame';
import { CoDamIcon } from './codam/CoDamBoard';
import { CoUpGame, CoUpIcon } from './coup/CoUpGame';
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
    subtitle: 'Chơi với máy hoặc 2 người',
    Icon: ({ size }) => <XiangqiPiece code="rK" size={size} />,
    Component: XiangqiGame,
  },
  {
    id: 'oanquan',
    title: 'Ô ăn quan',
    subtitle: 'Trò chơi dân gian: rải quân, ăn quan',
    Icon: OAnQuanIcon,
    Component: OAnQuanGame,
  },
  {
    id: 'coganh',
    title: 'Cờ gánh',
    subtitle: 'Cờ dân gian: gánh và vây quân',
    Icon: CoGanhIcon,
    Component: CoGanhGame,
  },
  {
    id: 'colat',
    title: 'Cờ lật',
    subtitle: 'Kẹp và lật quân trên bàn 8×8',
    Icon: CoLatIcon,
    Component: CoLatGame,
  },
  {
    id: 'codam',
    title: 'Cờ đam',
    subtitle: 'Luật quốc tế, bàn 10×10 hoặc 8×8',
    Icon: CoDamIcon,
    Component: CoDamGame,
  },
  {
    id: 'coup',
    title: 'Cờ úp',
    subtitle: 'Cờ tướng úp: lật quân khi đi',
    Icon: CoUpIcon,
    Component: CoUpGame,
  },
];
