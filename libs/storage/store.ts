// Lưu ván dở và kết quả của game giải đố (docs/giai-do.md mục 4). Chỉ phụ thuộc vào vài hàm SQLite đồng bộ, nên
// test được bằng SQLite có sẵn của Node; phần mở cơ sở dữ liệu trên điện thoại ở index.ts.
import { DAILY_BOARD } from '../daily.ts';

type SqlValue = string | number | null;

/** Phần của `SQLiteDatabase` (expo-sqlite) được dùng tới. */
export interface SqlDb {
  execSync(sql: string): void;
  runSync(sql: string, params: SqlValue[]): unknown;
  getFirstSync<T>(sql: string, params: SqlValue[]): T | null;
  getAllSync<T>(sql: string, params: SqlValue[]): T[];
}

/** Ván đang chơi dở. `summary`: mô tả ngắn để hiện ở menu, không cần hiểu `data` của từng game. */
export interface SavedGame {
  summary: string;
  data: unknown;
}

/** Kết quả một ván. Cùng `id` thì ghi đè, nên một ván chỉ có một dòng dù được ghi nhiều lần. */
export interface GameResult {
  id: string;
  game: string;
  board: string;
  won: boolean;
  /** 2048: điểm và ô lớn nhất. */
  score?: number;
  bestTile?: number;
  /** Dò mìn, Sudoku: thời gian chơi, và ván có được tính kỷ lục không (không dùng trợ giúp). */
  timeMs?: number;
  clean?: boolean;
}

export interface BestScore {
  score: number;
  bestTile: number;
}

/** Số liệu của một kiểu bàn (cỡ bàn, độ khó), không gồm ván thử thách hằng ngày. */
export interface BoardStats {
  board: string;
  games: number;
  wins: number;
  bestScore: number;
  avgScore: number;
  /** Của các ván được tính kỷ lục (thắng, không dùng trợ giúp); null khi chưa có. */
  bestMs: number | null;
  avgMs: number | null;
}

/** Một đề thử thách đã hoàn thành. */
export interface DailyWin {
  game: string;
  day: string;
  timeMs: number;
}

/**
 * Các bước nâng cấp cơ sở dữ liệu, bước thứ i đưa từ phiên bản i lên i + 1 (`PRAGMA user_version`). Chỉ thêm bước
 * mới ở cuối, không sửa bước cũ: máy đã cài app chỉ chạy các bước còn thiếu, dữ liệu đã lưu giữ nguyên.
 */
const MIGRATIONS = [
  `CREATE TABLE saves (
    slot TEXT PRIMARY KEY NOT NULL,
    version INTEGER NOT NULL,
    summary TEXT NOT NULL,
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE results (
    id TEXT PRIMARY KEY NOT NULL,
    game TEXT NOT NULL,
    board TEXT NOT NULL,
    won INTEGER NOT NULL,
    score INTEGER NOT NULL,
    best_tile INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX results_by_game ON results (game, board);`,
  `ALTER TABLE results ADD COLUMN time_ms INTEGER;
  ALTER TABLE results ADD COLUMN clean INTEGER NOT NULL DEFAULT 1;`,
  `CREATE TABLE prefs (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);`,
];

export interface Store {
  /** null khi không có ván dở, hoặc ván do bản app có `version` khác lưu. */
  loadSave(slot: string, version: number): SavedGame | null;
  /** Ghi ván dở, và kết quả tạm của chính ván đó nếu có, trong cùng một lần ghi. */
  writeSave(slot: string, version: number, save: SavedGame, result?: GameResult): void;
  /** Xóa ván dở, và ghi kết quả cuối nếu có. */
  clearSave(slot: string, result?: GameResult): void;
  /** Điểm cao nhất và ô lớn nhất, bỏ qua ván `exceptId`. null khi chưa có ván nào có điểm. */
  bestScore(game: string, board: string, exceptId?: string): BestScore | null;
  /** Thời gian thắng nhanh nhất (ms) của các ván không dùng trợ giúp, bỏ qua ván `exceptId`. */
  bestTime(game: string, board: string, exceptId?: string): number | null;
  /** Số liệu từng kiểu bàn đã chơi của một game. */
  stats(game: string): BoardStats[];
  /** Các đề thử thách đã hoàn thành, cũ trước. */
  dailyWins(): DailyWin[];
  /** Cài đặt cần nhớ; null khi chưa đặt. */
  getPref(key: string): string | null;
  setPref(key: string, value: string): void;
}

export function createStore(db: SqlDb, now: () => number = Date.now): Store {
  // WAL + NORMAL: ghi sau mỗi nước mà không phải chờ đĩa. Mất điện đột ngột thì mất nhiều nhất vài nước cuối.
  db.execSync('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');
  const current = db.getFirstSync<{ user_version: number }>('PRAGMA user_version', [])?.user_version ?? 0;
  const transaction = (task: () => void) => {
    db.execSync('BEGIN');
    try {
      task();
      db.execSync('COMMIT');
    } catch (e) {
      db.execSync('ROLLBACK');
      throw e;
    }
  };
  for (let v = current; v < MIGRATIONS.length; v++) {
    transaction(() => db.execSync(`${MIGRATIONS[v]} PRAGMA user_version = ${v + 1};`));
  }

  const putResult = (r: GameResult) =>
    db.runSync(
      `INSERT OR REPLACE INTO results (id, game, board, won, score, best_tile, time_ms, clean, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        r.id,
        r.game,
        r.board,
        r.won ? 1 : 0,
        r.score ?? 0,
        r.bestTile ?? 0,
        r.timeMs === undefined ? null : Math.round(r.timeMs),
        r.clean === false ? 0 : 1,
        now(),
      ],
    );

  return {
    loadSave(slot, version) {
      const row = db.getFirstSync<{ version: number; summary: string; data: string }>(
        'SELECT version, summary, data FROM saves WHERE slot = ?',
        [slot],
      );
      if (!row || row.version !== version) return null;
      try {
        return { summary: row.summary, data: JSON.parse(row.data) };
      } catch {
        return null;
      }
    },
    writeSave(slot, version, save, result) {
      transaction(() => {
        db.runSync('INSERT OR REPLACE INTO saves (slot, version, summary, data, updated_at) VALUES (?, ?, ?, ?, ?)', [
          slot,
          version,
          save.summary,
          JSON.stringify(save.data),
          now(),
        ]);
        if (result) putResult(result);
      });
    },
    clearSave(slot, result) {
      transaction(() => {
        db.runSync('DELETE FROM saves WHERE slot = ?', [slot]);
        if (result) putResult(result);
      });
    },
    bestScore(game, board, exceptId = '') {
      const row = db.getFirstSync<{ score: number | null; tile: number | null }>(
        'SELECT MAX(score) AS score, MAX(best_tile) AS tile FROM results WHERE game = ? AND board = ? AND id <> ? AND score > 0',
        [game, board, exceptId],
      );
      return row && row.score !== null && row.tile !== null ? { score: row.score, bestTile: row.tile } : null;
    },
    bestTime(game, board, exceptId = '') {
      const row = db.getFirstSync<{ ms: number | null }>(
        'SELECT MIN(time_ms) AS ms FROM results WHERE game = ? AND board = ? AND id <> ? AND won = 1 AND clean = 1',
        [game, board, exceptId],
      );
      return row?.ms ?? null;
    },
    stats(game) {
      return db.getAllSync<BoardStats>(
        `SELECT board, COUNT(*) AS games, SUM(won) AS wins, MAX(score) AS bestScore, AVG(score) AS avgScore,
          MIN(CASE WHEN won = 1 AND clean = 1 THEN time_ms END) AS bestMs,
          AVG(CASE WHEN won = 1 AND clean = 1 THEN time_ms END) AS avgMs
         FROM results WHERE game = ? AND substr(board, 1, ?) <> ? GROUP BY board`,
        [game, DAILY_BOARD.length, DAILY_BOARD],
      );
    },
    dailyWins() {
      return db.getAllSync<DailyWin>(
        `SELECT game, substr(board, ?) AS day, MIN(time_ms) AS timeMs FROM results
         WHERE won = 1 AND substr(board, 1, ?) = ? GROUP BY game, board ORDER BY board, game`,
        [DAILY_BOARD.length + 1, DAILY_BOARD.length, DAILY_BOARD],
      );
    },
    getPref(key) {
      return db.getFirstSync<{ value: string }>('SELECT value FROM prefs WHERE key = ?', [key])?.value ?? null;
    },
    setPref(key, value) {
      db.runSync('INSERT OR REPLACE INTO prefs (key, value) VALUES (?, ?)', [key, value]);
    },
  };
}
