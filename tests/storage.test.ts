// Test phần lưu ván dở và kỷ lục (libs/storage/store.ts), chạy trên SQLite có sẵn của Node.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { type GameResult, type SqlDb, createStore } from '../libs/storage/store.ts';

const adapt = (db: DatabaseSync): SqlDb => ({
  execSync: (sql) => db.exec(sql),
  runSync: (sql, params) => db.prepare(sql).run(...params),
  getFirstSync: <T>(sql: string, params: Array<string | number | null>) => (db.prepare(sql).get(...params) as T) ?? null,
});
const open = () => {
  const db = new DatabaseSync(':memory:');
  return { db, store: createStore(adapt(db)) };
};
const result = (id: string, score: number, over: Partial<GameResult> = {}): GameResult => ({
  id,
  game: 'g2048',
  board: '4x4',
  won: false,
  score,
  bestTile: 64,
  ...over,
});

test('ván dở: ghi, đọc, ghi đè, xóa; mỗi ô lưu riêng', () => {
  const { store } = open();
  assert.equal(store.loadSave('g2048', 1), null);
  store.writeSave('g2048', 1, { summary: 'một', data: { a: [1, 2] } });
  store.writeSave('sudoku', 1, { summary: 'khác', data: 5 });
  store.writeSave('g2048', 1, { summary: "hai 'nháy'", data: { a: [3] } });
  assert.deepEqual(store.loadSave('g2048', 1), { summary: "hai 'nháy'", data: { a: [3] } });
  store.clearSave('g2048');
  assert.equal(store.loadSave('g2048', 1), null);
  assert.deepEqual(store.loadSave('sudoku', 1), { summary: 'khác', data: 5 });
});

test('ván dở của phiên bản khác hoặc dữ liệu hỏng: coi như không có', () => {
  const { db, store } = open();
  store.writeSave('g2048', 1, { summary: '', data: {} });
  assert.equal(store.loadSave('g2048', 2), null);
  db.exec("UPDATE saves SET data = '{hỏng'");
  assert.equal(store.loadSave('g2048', 1), null);
});

test('kỷ lục: lớn nhất theo từng cỡ bàn, bỏ qua ván đang chơi', () => {
  const { store } = open();
  assert.equal(store.bestScore('g2048', '4x4'), null);
  store.clearSave('g2048', result('a', 100, { bestTile: 128 }));
  store.clearSave('g2048', result('b', 300));
  store.clearSave('g2048', result('c', 9000, { board: '5x5' }));
  assert.deepEqual(store.bestScore('g2048', '4x4'), { score: 300, bestTile: 128 });
  assert.deepEqual(store.bestScore('g2048', '4x4', 'b'), { score: 100, bestTile: 128 });
  assert.deepEqual(store.bestScore('g2048', '5x5'), { score: 9000, bestTile: 64 });
  assert.equal(store.bestScore('sudoku', '4x4'), null);
});

test('một ván ghi nhiều lần chỉ có một dòng, theo điểm mới nhất (kể cả giảm do đi lại)', () => {
  const { db, store } = open();
  store.writeSave('g2048', 1, { summary: '', data: 1 }, result('a', 100));
  store.writeSave('g2048', 1, { summary: '', data: 2 }, result('a', 400));
  store.writeSave('g2048', 1, { summary: '', data: 3 }, result('a', 380));
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM results').get() as { n: number }).n, 1);
  assert.equal(store.bestScore('g2048', '4x4')?.score, 380);
});

test('ghi lỗi giữa chừng thì không đổi gì, lần ghi sau vẫn được', () => {
  const { store } = open();
  store.writeSave('g2048', 1, { summary: 'cũ', data: 1 }, result('a', 10));
  const broken = { ...result('a', 20), board: null as unknown as string };
  assert.throws(() => store.writeSave('g2048', 1, { summary: 'mới', data: 2 }, broken));
  assert.deepEqual(store.loadSave('g2048', 1), { summary: 'cũ', data: 1 });
  store.writeSave('g2048', 1, { summary: 'mới', data: 2 }, result('a', 20));
  assert.equal(store.loadSave('g2048', 1)?.summary, 'mới');
});

test('đóng app mở lại: dữ liệu còn nguyên, tạo bảng lần hai không mất gì', () => {
  const dir = mkdtempSync(join(tmpdir(), 'gameboard-'));
  try {
    const file = join(dir, 'a.db');
    const first = new DatabaseSync(file);
    createStore(adapt(first)).writeSave('g2048', 1, { summary: 's', data: { x: 1 } }, result('a', 77));
    first.close();
    const second = new DatabaseSync(file);
    const store = createStore(adapt(second));
    assert.deepEqual(store.loadSave('g2048', 1), { summary: 's', data: { x: 1 } });
    assert.equal(store.bestScore('g2048', '4x4')?.score, 77);
    second.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('kỷ lục thời gian: nhanh nhất trong các ván thắng không dùng trợ giúp, theo từng kiểu bàn', () => {
  const { store } = open();
  const mine = (id: string, timeMs: number, over: Partial<GameResult> = {}): GameResult => ({
    id,
    game: 'domin',
    board: 'easy:safe',
    won: true,
    timeMs,
    clean: true,
    ...over,
  });
  assert.equal(store.bestTime('domin', 'easy:safe'), null);
  store.clearSave('domin', mine('a', 50000.7));
  store.clearSave('domin', mine('b', 42000));
  store.clearSave('domin', mine('thua', 1000, { won: false }));
  store.clearSave('domin', mine('gợi ý', 2000, { clean: false }));
  store.clearSave('domin', mine('khó', 3000, { board: 'hard:safe' }));
  assert.equal(store.bestTime('domin', 'easy:safe'), 42000);
  assert.equal(store.bestTime('domin', 'easy:safe', 'b'), 50001);
  assert.equal(store.bestTime('domin', 'hard:safe'), 3000);
  // Ván dò mìn không có điểm thì không lẫn vào kỷ lục điểm.
  assert.equal(store.bestScore('domin', 'easy:safe'), null);
});

test('nâng cấp từ phiên bản 1 (bản app chỉ có 2048): ván dở và kỷ lục còn nguyên', () => {
  const db = new DatabaseSync(':memory:');
  // Đúng lược đồ mà bản đầu tiên đã tạo trên máy người chơi.
  db.exec(`
    CREATE TABLE saves (slot TEXT PRIMARY KEY NOT NULL, version INTEGER NOT NULL, summary TEXT NOT NULL, data TEXT NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE results (id TEXT PRIMARY KEY NOT NULL, game TEXT NOT NULL, board TEXT NOT NULL, won INTEGER NOT NULL, score INTEGER NOT NULL, best_tile INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE INDEX results_by_game ON results (game, board);
    INSERT INTO saves VALUES ('g2048', 1, '4×4 · 976 điểm', '{"id":"x"}', 5);
    INSERT INTO results VALUES ('x', 'g2048', '4x4', 0, 976, 128, 5);
    PRAGMA user_version = 1;
  `);
  const store = createStore(adapt(db));
  assert.deepEqual(store.loadSave('g2048', 1), { summary: '4×4 · 976 điểm', data: { id: 'x' } });
  assert.deepEqual(store.bestScore('g2048', '4x4'), { score: 976, bestTile: 128 });
  store.clearSave('domin', { id: 'm', game: 'domin', board: 'easy:safe', won: true, timeMs: 9000, clean: true });
  assert.equal(store.bestTime('domin', 'easy:safe'), 9000);
  assert.equal((db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version, 2);
  // Mở lần nữa: không nâng cấp lại.
  assert.equal(createStore(adapt(db)).bestScore('g2048', '4x4')?.score, 976);
});
