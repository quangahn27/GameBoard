import { useColorScheme } from 'react-native';

import { DARK, LIGHT, type Theme } from '@/constants/theme';

/** Bảng màu theo chế độ sáng / tối của hệ thống. */
export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? DARK : LIGHT;
}
