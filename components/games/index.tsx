// Phần giao diện của từng game: biểu tượng (menu, màn hình thiết lập) và màn hình chơi.
// Dữ liệu game (tên, luật, thiết lập mặc định) ở constants/games.ts.
import type { ComponentType } from 'react';
import Svg from 'react-native-svg';

import { useTheme } from '@/hooks/useTheme';
import type { GameId, PlayProps } from '@/types';

import { CaroPlay } from './caro/CaroPlay';
import { OMark, XMark } from './caro/pieces';
import { PieceIcon } from './chess/ChessBoard';
import { ChessPlay } from './chess/ChessPlay';
import { CoDamIcon } from './codam/CoDamBoard';
import { CoDamPlay } from './codam/CoDamPlay';
import { CoGanhIcon } from './coganh/CoGanhBoard';
import { CoGanhPlay } from './coganh/CoGanhPlay';
import { CoLatIcon } from './colat/CoLatBoard';
import { CoLatPlay } from './colat/CoLatPlay';
import { CoUpIcon, CoUpPlay } from './coup/CoUpPlay';
import { DominIcon } from './domin/DominBoard';
import { DominPlay } from './domin/DominPlay';
import { G2048Icon } from './g2048/G2048Board';
import { G2048Play } from './g2048/G2048Play';
import { OAnQuanIcon } from './oanquan/OAnQuanBoard';
import { OAnQuanPlay } from './oanquan/OAnQuanPlay';
import { SudokuIcon } from './sudoku/SudokuBoard';
import { SudokuPlay } from './sudoku/SudokuPlay';
import { XiangqiPiece } from './xiangqi/XiangqiBoard';
import { XiangqiPlay } from './xiangqi/XiangqiPlay';

export interface GameUI {
  Icon: ComponentType<{ size: number }>;
  /** Hai màu chuyển của ảnh bìa game (GameArt): sáng → tối. */
  tint: [string, string];
  // Mỗi màn hình chơi nhận thiết lập đúng kiểu của game; danh mục chỉ biết kiểu chung GameSettings.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Play: ComponentType<PlayProps<any>>;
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

export const GAME_UI: Record<GameId, GameUI> = {
  caro: { Icon: CaroIcon, tint: ['#2F7A78', '#143433'], Play: CaroPlay },
  chess: { Icon: ({ size }) => <PieceIcon code="wN" size={size} />, tint: ['#4C6386', '#1F2838'], Play: ChessPlay },
  xiangqi: { Icon: ({ size }) => <XiangqiPiece code="rK" size={size} />, tint: ['#A3412F', '#451811'], Play: XiangqiPlay },
  codam: { Icon: CoDamIcon, tint: ['#8F5E34', '#3A2412'], Play: CoDamPlay },
  colat: { Icon: CoLatIcon, tint: ['#3F7D4C', '#18331E'], Play: CoLatPlay },
  oanquan: { Icon: OAnQuanIcon, tint: ['#A57B26', '#45320D'], Play: OAnQuanPlay },
  coganh: { Icon: CoGanhIcon, tint: ['#5C4D8F', '#241D40'], Play: CoGanhPlay },
  coup: { Icon: CoUpIcon, tint: ['#7E3554', '#331424'], Play: CoUpPlay },
  g2048: { Icon: G2048Icon, tint: ['#2B6C8F', '#0F2C3D'], Play: G2048Play },
  domin: { Icon: DominIcon, tint: ['#6B6459', '#292521'], Play: DominPlay },
  sudoku: { Icon: SudokuIcon, tint: ['#7A7434', '#2E2B12'], Play: SudokuPlay },
};
