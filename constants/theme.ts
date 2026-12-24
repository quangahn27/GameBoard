// Màu, cỡ chữ, khoảng cách dùng chung (docs/giao-dien.md). Giao diện sáng hiện đại, một màu chính
// (đỏ son); bàn cờ giữ chất liệu gỗ. Có bản tối theo cài đặt hệ thống (hooks/useTheme.ts).

export interface Theme {
  dark: boolean;
  /** Nền màn hình, nền thẻ, nền phụ (ô chọn, chip), viền mảnh. */
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  /** Màu chính (nút chính, mục đang chọn) và chữ trên nền màu chính. */
  primary: string;
  primaryText: string;
  /** Nền nhạt của màu chính (biểu tượng game, thẻ đang tới lượt). */
  primarySoft: string;
  /** Màu nhấn phụ (vàng đồng): huy hiệu, điểm nhấn nhỏ. */
  accent: string;
  danger: string;
  success: string;
  /** Màu bóng đổ (iOS) / elevation dùng chung. */
  shadow: string;

  // ── Bàn cờ ──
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
  /** Gỗ cho khung bàn cờ: màu chính, màu sáng (đầu dải chuyển màu), màu vân. */
  wood: string;
  woodLight: string;
  woodGrain: string;
  onWood: string;
}

/** Font có chân, chỉ dùng cho tên app (Noto Serif trên Android, đủ dấu tiếng Việt). */
export const SERIF = 'serif';

/** Khoảng cách chuẩn (bội số 4). */
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
/** Bo góc chuẩn. */
export const RADIUS = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;
/** Cỡ chữ chuẩn. */
export const FONT = { caption: 12, small: 13, body: 15, bodyLg: 16, title: 18, h2: 22, h1: 28 } as const;
/** Vùng chạm tối thiểu (Material: 48dp). */
export const TOUCH = 48;

const boardLight = {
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

export const LIGHT: Theme = {
  dark: false,
  bg: '#F6F4F1',
  surface: '#FFFFFF',
  surfaceAlt: '#F1EDE7',
  border: '#E7E1D8',
  text: '#1D1A17',
  textMuted: '#6F675E',
  primary: '#B3312A',
  primaryText: '#FFFFFF',
  primarySoft: '#FBEDEA',
  accent: '#C4952B',
  danger: '#B3261E',
  success: '#2E7D4F',
  shadow: '#3A2A1A',
  ...boardLight,
};

export const DARK: Theme = {
  dark: true,
  bg: '#141210',
  surface: '#1F1C19',
  surfaceAlt: '#2A2622',
  border: '#36312B',
  text: '#F3EFE9',
  textMuted: '#A9A097',
  primary: '#E8695E',
  primaryText: '#1A0F0D',
  primarySoft: '#3A211E',
  accent: '#E2B451',
  danger: '#F2B8B5',
  success: '#7FCB9B',
  shadow: '#000000',
  ...boardLight,
  board: '#2C2219',
  boardLine: '#7A5F44',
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

/** Bóng đổ của thẻ (Android dùng elevation). */
export const cardShadow = (t: Theme, level: 1 | 2 | 3 = 1) => ({
  shadowColor: t.shadow,
  shadowOpacity: t.dark ? 0.4 : 0.08 + level * 0.03,
  shadowRadius: 4 + level * 3,
  shadowOffset: { width: 0, height: level },
  elevation: level * 2,
});
