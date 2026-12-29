import assert from 'node:assert/strict';
import { test } from 'node:test';

import { gridRows } from '../libs/gridRows.ts';

const shape = (n: number) => gridRows(Array.from({ length: n }, (_, i) => i)).map((r) => r.length);

test('hàng không hở: chỉ có hàng 2 ô và 3 ô (riêng danh sách 1 phần tử)', () => {
  assert.deepEqual(shape(0), []);
  assert.deepEqual(shape(1), [1]);
  assert.deepEqual(shape(2), [2]);
  assert.deepEqual(shape(3), [3]);
  assert.deepEqual(shape(4), [2, 2]);
  assert.deepEqual(shape(5), [2, 3]);
  assert.deepEqual(shape(7), [2, 2, 3]);
  assert.deepEqual(shape(8), [2, 3, 3]);
  for (let n = 2; n <= 40; n++) assert.ok(shape(n).every((k) => k === 2 || k === 3), `n = ${n}`);
});

test('giữ đủ phần tử và đúng thứ tự', () => {
  for (let n = 0; n <= 20; n++) {
    const items = Array.from({ length: n }, (_, i) => i);
    assert.deepEqual(gridRows(items).flat(), items);
  }
});
