import { useColorScheme } from 'react-native';

export interface Theme {
  dark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  danger: string;
  board: string;
  boardLine: string;
  lastMove: string;
  winCell: string;
  x: string;
  o: string;
  sqLight: string;
  sqDark: string;
  /** Lớp phủ (có độ trong) cho ô đang chọn / nước vừa đi / Vua bị chiếu / chấm nước đi. */
  sqSelected: string;
  sqLastMove: string;
  sqCheck: string;
  moveHint: string;
  /** Nước gợi ý (docs/goi-y.md): ô tô sáng và mũi tên. */
  sqHint: string;
  hintArrow: string;
  xqBoard: string;
  xqLine: string;
  /** Gỗ cho banner và ô biểu tượng: màu chính, màu sáng (đầu dải chuyển màu), màu vân. */
  wood: string;
  woodLight: string;
  woodGrain: string;
  /** Chữ đặt trên nền gỗ. */
  onWood: string;
}

/** Font có chân cho tiêu đề (Noto Serif trên Android, có đủ dấu tiếng Việt). */
export const SERIF = 'serif';

const light: Theme = {
  dark: false,
  bg: '#F1E6CF',
  surface: '#FBF5E8',
  surfaceAlt: '#E8D9BA',
  border: '#CDB48C',
  text: '#2B1D12',
  textMuted: '#7A6248',
  primary: '#7A3E1D',
  primaryText: '#FFF6E5',
  danger: '#A3261B',
  board: '#FBF3E2',
  boardLine: '#C9AE85',
  lastMove: '#F3E3A6',
  winCell: '#BFE3C6',
  x: '#1E5BD8',
  o: '#D7263D',
  sqLight: '#EEE2C8',
  sqDark: '#B08B5E',
  sqSelected: 'rgba(47, 93, 80, 0.45)',
  sqLastMove: 'rgba(230, 200, 60, 0.45)',
  sqCheck: 'rgba(215, 38, 61, 0.65)',
  moveHint: 'rgba(31, 27, 22, 0.28)',
  sqHint: 'rgba(52, 120, 220, 0.42)',
  hintArrow: 'rgba(30, 90, 200, 0.8)',
  xqBoard: '#E9C98F',
  xqLine: '#6B4421',
  wood: '#9A6434',
  woodLight: '#C4915B',
  woodGrain: '#5E3A1A',
  onWood: '#FFF3DC',
};

const dark: Theme = {
  dark: true,
  bg: '#1A130C',
  surface: '#2A1F15',
  surfaceAlt: '#35281B',
  border: '#4F3B26',
  text: '#F3E6CF',
  textMuted: '#B59E80',
  primary: '#D9A55B',
  primaryText: '#1A130C',
  danger: '#F2B8B5',
  board: '#2C2219',
  boardLine: '#544130',
  lastMove: '#5A4E22',
  winCell: '#2D5A38',
  x: '#79A6FF',
  o: '#FF7A88',
  sqLight: '#D9C7A3',
  sqDark: '#8A6A45',
  sqSelected: 'rgba(127, 195, 174, 0.55)',
  sqLastMove: 'rgba(230, 200, 60, 0.4)',
  sqCheck: 'rgba(255, 90, 100, 0.7)',
  moveHint: 'rgba(15, 12, 8, 0.35)',
  sqHint: 'rgba(110, 165, 255, 0.5)',
  hintArrow: 'rgba(80, 140, 255, 0.85)',
  xqBoard: '#B8935C',
  xqLine: '#3E2710',
  wood: '#5E3D22',
  woodLight: '#7E5532',
  woodGrain: '#2E1C0D',
  onWood: '#F6E7CC',
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
