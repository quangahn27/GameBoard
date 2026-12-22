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
  xqBoard: string;
  xqLine: string;
}

const light: Theme = {
  dark: false,
  bg: '#F4F1EA',
  surface: '#FFFFFF',
  surfaceAlt: '#EAE5DA',
  border: '#D9D2C3',
  text: '#1F1B16',
  textMuted: '#6E665B',
  primary: '#2F5D50',
  primaryText: '#FFFFFF',
  danger: '#B3261E',
  board: '#FBF7EE',
  boardLine: '#CBBFA6',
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
  xqBoard: '#E9C98F',
  xqLine: '#6B4421',
};

const dark: Theme = {
  dark: true,
  bg: '#15130F',
  surface: '#221F1A',
  surfaceAlt: '#2E2A23',
  border: '#3D372E',
  text: '#F2EDE4',
  textMuted: '#A59C8E',
  primary: '#7FC3AE',
  primaryText: '#0F1F1A',
  danger: '#F2B8B5',
  board: '#2A261F',
  boardLine: '#4A4337',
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
  xqBoard: '#B8935C',
  xqLine: '#3E2710',
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
