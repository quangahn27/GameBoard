import { THEME, type Theme } from '@/constants/theme';

/** Bảng màu của app (một bảng tối cố định). Component lấy màu qua hook này, để sau này đổi bảng màu chỉ sửa một chỗ. */
export function useTheme(): Theme {
  return THEME;
}
