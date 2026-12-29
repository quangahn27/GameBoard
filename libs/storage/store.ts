// Lưu ván dở và kết quả của game giải đố (docs/giai-do.md mục 4). Chỉ phụ thuộc vào vài hàm SQLite đồng bộ, nên
// test được bằng SQLite có sẵn của Node; phần mở cơ sở dữ liệu trên điện thoại ở index.ts.

type SqlValue = string | number | null;

/** Phần của `SQLiteDatabase` (expo-sqlite) được dùng tới. */
export interface SqlDb {
  execSync(sql: string): void;
  runSync(sql: string, params: SqlValue[]): unknown;
  getFirstSync<T>(sql: string, params: SqlValue[]): T | null;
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
  score: number;
  bestTile: number;
}

export interface BestScore {
  score: number;
  bestTile: number;
}

const SCHEMA_VERSION = 1;

export interface Store {
  /** null khi không có ván dở, hoặc ván do bản app có `version` khác lưu. */
  loadSave(slot: string, version: number): SavedGame | null;
  /** Ghi ván dở, và kết quả tạm của chính ván đó nếu có, trong cùng một lần ghi. */
  writeSave(slot: string, version: number, save: SavedGame, result?: GameResult): void;
  /** Xóa ván dở, và ghi kết quả cuối nếu có. */
  clearSave(slot: string, result?: GameResult): void;
  /** Điểm cao nhất và ô lớn nhất, bỏ qua ván `exceptId`. null khi chưa có ván nào có điểm. */
  bestScore(game: string, board: string, exceptId?: string): BestScore | null;
}

export function createStore(db: SqlDb, now: () => number = Date.now): Store {
  // WAL + NORMAL: ghi sau mỗi nước mà không phải chờ đĩa. Mất điện đột ngột thì mất nhiều nhất vài nước cuối.
  db.execSync('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');
  const current = db.getFirstSync<{ user_version: number }>('PRAGMA user_version', [])?.user_version ?? 0;
  if (current < SCHEMA_VERSION) {
    db.execSync(`
      BEGIN;
      CREATE TABLE IF NOT EXISTS saves (
        slot TEXT PRIMARY KEY NOT NULL,
        version INTEGER NOT NULL,
        summary TEXT NOT NULL,
        data TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS results (
        id TEXT PRIMARY KEY NOT NULL,
        game TEXT NOT NULL,
        board TEXT NOT NULL,
        won INTEGER NOT NULL,
        score INTEGER NOT NULL,
        best_tile INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS results_by_game ON results (game, board);
      PRAGMA user_version = ${SCHEMA_VERSION};
      COMMIT;
    `);
  }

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
  const putResult = (r: GameResult) =>
    db.runSync(
      'INSERT OR REPLACE INTO results (id, game, board, won, score, best_tile, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [r.id, r.game, r.board, r.won ? 1 : 0, r.score, r.bestTile, now()],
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
  };
}
