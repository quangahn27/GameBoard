import type { Difficulty, MatchSettings } from '@/libs/match/session';
import type { BestScore, BoardStats } from '@/libs/storage/store';

export type GameId = 'caro' | 'chess' | 'xiangqi' | 'codam' | 'colat' | 'oanquan' | 'coganh' | 'coup' | 'g2048' | 'domin' | 'sudoku';

/** Nhóm ở màn hình chính: cờ quốc tế, trò chơi dân gian, giải đố. */
export type GameGroup = 'intl' | 'folk' | 'puzzle';

/** Một lựa chọn trong nhóm nút (giá trị và nhãn hiển thị). */
export interface Option<T extends string = string> {
  value: T;
  label: string;
}

/**
 * Thiết lập ván của mọi game: phần chung, cộng các lựa chọn riêng của từng game. Game một người (`solo`) bỏ qua
 * đối thủ, quân cầm ở ván đầu và bấm giờ.
 */
export interface GameSettings extends MatchSettings<string> {
  /** Kiểu bàn (`GameInfo.modes`). */
  mode?: string;
  /** Biến thể luật, và có chấm sẵn các ô đặt được không (`GameInfo.choices`). */
  variant?: string;
  showMoves?: string;
}

/** Một lựa chọn riêng của game trên màn hình thiết lập, ngoài kiểu bàn. Lưu ở `settings[key]`. */
export interface Choice {
  key: 'variant' | 'showMoves';
  label: string;
  /** `note`: ghi chú khi đang chọn mục này. `tag`: chữ ghi thêm ở tóm tắt thiết lập (thẻ "Chơi nhanh"). */
  options: Array<Option & { note?: string; tag?: string }>;
}

interface GameInfoBase {
  id: GameId;
  title: string;
  /** Mô tả ngắn một dòng ở màn hình thiết lập; ở màn hình chính chỉ trình đọc màn hình đọc. */
  subtitle: string;
  group: GameGroup;
  defaults: GameSettings;
  /** Kiểu bàn (caro 15×15 / 3×3, cờ đam 10×10 / 8×8, cờ lật 8×8 / 10×10 / 12×12), lưu ở `settings.mode`. */
  modes?: { label: string; options: Option[] };
  /** Lựa chọn riêng khác của game (cờ lật: cách đặt quân, hiện / ẩn chấm). */
  choices?: Choice[];
  /** Luật tóm tắt, theo thiết lập đang chọn. */
  rules: (s: GameSettings) => string;
}

/** Game hai bên: chơi với máy hoặc hai người, dùng useMatch và PlayLayout. */
export interface MatchGameInfo extends GameInfoBase {
  kind: 'match';
  /** Lựa chọn "Ván đầu bạn cầm" (chơi với máy). */
  sides: Option[];
}

/** Game một người (docs/giai-do.md): lưu ván dở và kỷ lục, dùng SoloLayout. */
export interface SoloGameInfo extends GameInfoBase {
  kind: 'solo';
  /** Phiên bản dữ liệu ván dở. Tăng khi đổi dạng dữ liệu: ván do bản app cũ lưu sẽ bị bỏ. */
  saveVersion: number;
  /** Các mức khó, nếu game có. `note`: ghi chú khi đang chọn mức đó. */
  difficulties?: Array<Option<Difficulty> & { note: string }>;
  /** Kỷ lục là điểm cao nhất (kèm cách viết thành chữ) hay thời gian thắng nhanh nhất. */
  record: { by: 'score'; label: (b: BestScore) => string } | { by: 'time' };
  /** Các cột của game này ở màn hình thống kê. */
  stats: Array<{ label: string; value: (s: BoardStats) => string }>;
  /** Kỷ lục tính riêng cho từng giá trị này (cỡ bàn, độ khó…). Đã dùng để lưu nên không đổi cách viết. */
  boardKey: (s: GameSettings) => string;
}

/** Thông tin một game (dữ liệu thuần, không có component): menu và màn hình thiết lập dùng. */
export type GameInfo = MatchGameInfo | SoloGameInfo;

/** Props của màn hình chơi mỗi game. */
export interface PlayProps<S extends GameSettings = GameSettings> {
  settings: S;
  /** Chơi đề thử thách của ngày này ("2026-12-29", docs/giai-do.md mục 3) thay cho ván theo `settings`. */
  daily?: string;
  /** Rời ván, về màn hình thiết lập. */
  onBack: () => void;
}
