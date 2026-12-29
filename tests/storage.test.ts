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
  const broken = { ...result('a', 20), score: null as unknown as number };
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
