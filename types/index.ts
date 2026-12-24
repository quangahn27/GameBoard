import type { MatchSettings } from '@/libs/match/session';

export type GameId = 'caro' | 'chess' | 'xiangqi' | 'codam' | 'colat' | 'oanquan' | 'coganh' | 'coup';

/** Nhóm ở màn hình chính: cờ quốc tế hoặc trò chơi dân gian. */
export type GameGroup = 'intl' | 'folk';

/** Một lựa chọn trong nhóm nút (giá trị và nhãn hiển thị). */
export interface Option<T extends string = string> {
  value: T;
  label: string;
}

/** Thiết lập ván của mọi game: phần chung, cộng `mode` (cỡ bàn) cho game có nhiều kiểu bàn. */
export interface GameSettings extends MatchSettings<string> {
  mode?: string;
}

/** Thông tin một game (dữ liệu thuần, không có component): menu và màn hình thiết lập dùng. */
export interface GameInfo {
  id: GameId;
  title: string;
  /** Mô tả ngắn một dòng trên thẻ ở màn hình chính. */
  subtitle: string;
  group: GameGroup;
  defaults: GameSettings;
  /** Lựa chọn "Ván đầu bạn cầm" (chơi với máy). */
  sides: Option[];
  /** Kiểu bàn (caro 15×15 / 3×3, cờ đam 10×10 / 8×8), lưu ở `settings.mode`. */
  modes?: { label: string; options: Option[] };
  /** Luật tóm tắt, theo thiết lập đang chọn. */
  rules: (s: GameSettings) => string;
}

/** Props của màn hình chơi mỗi game. */
export interface PlayProps<S extends GameSettings = GameSettings> {
  settings: S;
  /** Rời ván, về màn hình thiết lập. */
  onBack: () => void;
}
