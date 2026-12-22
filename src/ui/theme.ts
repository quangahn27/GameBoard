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
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
