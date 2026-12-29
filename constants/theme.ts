// Màu, cỡ chữ, khoảng cách dùng chung (docs/giao-dien.md). Một bảng màu tối cố định kiểu "phòng chơi":
// nền than ấm, màu chính vàng đồng, màu nhấn đỏ son; bàn cờ giữ chất liệu gỗ.

export interface Theme {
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
  /** Màu nhấn phụ (đỏ son): logo, điểm nhấn nhỏ. */
  accent: string;
  danger: string;
  success: string;
  /** Nền nút phá bỏ trong hộp thoại (Thoát, Xin thua) và chữ trên đó. */
  dangerFill: string;
  onDangerFill: string;
  /** Viền ô nhập: rõ hơn `border`, đủ 3:1 với nền. */
  outline: string;
  /** Lớp tối phủ sau hộp thoại. */
  scrim: string;
  /** Trên ảnh bìa game: chữ, chữ phụ, nền nhãn, và màu lớp tối lót dưới chữ. */
  onArt: string;
  onArtMuted: string;
  artTag: string;
  artScrim: string;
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

  // ── Game giải đố ──
  /** Lớp phủ lên bàn khi thắng / hết nước. */
  cover: string;
  /**
   * 2048: nền bàn, ô trống, và [nền, chữ] của ô 2, 4, 8… Hết 16 màu thì quay lại màu đầu: ô nhỏ được nâng theo
   * cấp nên trên bàn không có hai ô chênh nhau tới 16 bậc.
   */
  tileBoard: string;
  tileEmpty: string;
  tiles: ReadonlyArray<readonly [bg: string, fg: string]>;
  /** Dò mìn: ô đóng (nền, cạnh sáng, cạnh tối), ô đã mở, đường kẻ, ô mìn vừa trúng, và màu số 1 đến 8. */
  mineClosed: string;
  mineClosedLight: string;
  mineClosedDark: string;
  mineOpen: string;
  mineLine: string;
  mineHit: string;
  mineNumbers: readonly string[];
  /** Sudoku: bàn màu giấy. Nền ô thường, ô cùng hàng cột khối, ô cùng số, ô đang chọn, ô trùng số, ô sai. */
  paper: string;
  paperPeer: string;
  paperSame: string;
  paperSelected: string;
  paperConflict: string;
  paperWrong: string;
  /** Sudoku: đường kẻ mảnh, đường kẻ khối, số cho sẵn, số tự điền, ghi chú, chữ trên ô sai. */
  paperLine: string;
  paperBlockLine: string;
  paperGiven: string;
  paperOwn: string;
  paperNote: string;
  onPaperWrong: string;
  /** Sudoku, phần chỉ dẫn của gợi ý: ô điền được, viền ô làm căn cứ, số bị loại. */
  paperHint: string;
  paperBase: string;
  paperRemoved: string;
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
/** Bề rộng tối đa của nội dung cuộn, để máy bảng không kéo giãn thẻ và chữ. */
export const CONTENT_MAX = 600;

/** Bảng màu duy nhất của app: "phòng chơi" tối ấm, màu chính vàng đồng, bàn cờ giữ chất liệu gỗ. */
export const THEME: Theme = {
  bg: '#161412',
  surface: '#221E1A',
  surfaceAlt: '#2D2823',
  border: '#3A332C',
  text: '#F4EFE8',
  textMuted: '#A69C90',
  primary: '#E8A93A',
  primaryText: '#1C1306',
  primarySoft: '#3B2E18',
  accent: '#D9483B',
  danger: '#F08A80',
  success: '#7FCB9B',
  dangerFill: '#B4382C',
  onDangerFill: '#FFFFFF',
  outline: '#8C7E6D',
  scrim: 'rgba(8, 6, 4, 0.72)',
  onArt: '#FFFFFF',
  onArtMuted: 'rgba(255, 255, 255, 0.86)',
  artTag: 'rgba(0, 0, 0, 0.45)',
  artScrim: '#0E0B08',
  shadow: '#000000',

  board: '#2C2219',
  boardLine: '#7A5F44',
  lastMove: '#5A4E22',
  winCell: '#2D5A38',
  x: '#79A6FF',
  o: '#FF7A88',
  sqLight: '#E6D5B3',
  sqDark: '#A27B4F',
  sqSelected: 'rgba(127, 195, 174, 0.55)',
  sqLastMove: 'rgba(230, 200, 60, 0.45)',
  sqCheck: 'rgba(255, 90, 100, 0.7)',
  moveHint: 'rgba(15, 12, 8, 0.35)',
  sqHint: 'rgba(110, 165, 255, 0.5)',
  hintArrow: 'rgba(80, 140, 255, 0.85)',
  xqBoard: '#D9B47A',
  xqLine: '#4A2E12',
  wood: '#6B4426',
  woodLight: '#93643A',
  woodGrain: '#2E1C0D',
  onWood: '#F6E7CC',

  cover: 'rgba(22, 20, 18, 0.84)',
  tileBoard: '#2C2219',
  tileEmpty: '#3D3126',
  tiles: [
    ['#EADFCB', '#3A2A18'],
    ['#E3CB9C', '#3A2A18'],
    ['#E9AE6E', '#321B08'],
    ['#E08D4E', '#2A1405'],
    ['#D2673F', '#210C04'],
    ['#B8452B', '#FFFFFF'],
    ['#DDBD62', '#2F2206'],
    ['#D2A738', '#2B1E04'],
    ['#8E6A17', '#FFFFFF'],
    ['#5E7F3A', '#FFFFFF'],
    ['#FFCB45', '#2B1C02'],
    ['#2F7D6B', '#FFFFFF'],
    ['#33699A', '#FFFFFF'],
    ['#6A54A8', '#FFFFFF'],
    ['#93407F', '#FFFFFF'],
    ['#5B3350', '#FFFFFF'],
  ],
  mineClosed: '#A88458',
  mineClosedLight: '#CBA877',
  mineClosedDark: '#77593A',
  mineOpen: '#2A211A',
  mineLine: '#43372B',
  mineHit: '#B3261E',
  mineNumbers: ['#79A6FF', '#7FCB9B', '#FF7A88', '#C0A2FF', '#FFB45E', '#5FD0D6', '#F4EFE8', '#A69C90'],
  paper: '#F0E6D0',
  paperPeer: '#E0D0AC',
  paperSame: '#C9BE86',
  paperSelected: '#F0BE4C',
  paperConflict: '#EFAE9E',
  paperWrong: '#B3261E',
  paperLine: '#C2AF8B',
  paperBlockLine: '#5A3F22',
  paperGiven: '#2A1C10',
  paperOwn: '#1F4C9A',
  paperNote: '#5E4C39',
  onPaperWrong: '#FFFFFF',
  paperHint: '#8CC79A',
  paperBase: '#1D7A4C',
  paperRemoved: '#C62A20',
};

/** Bóng đổ của thẻ (Android dùng elevation). */
export const cardShadow = (t: Theme, level: 1 | 2 | 3 = 1) => ({
  shadowColor: t.shadow,
  shadowOpacity: 0.35,
  shadowRadius: 4 + level * 3,
  shadowOffset: { width: 0, height: level },
  elevation: level * 2,
});
