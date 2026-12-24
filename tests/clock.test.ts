// Test đồng hồ bấm giờ (src/games/shared/clock.ts), theo docs/dong-ho.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  TIME_PRESETS,
  addTime,
  aiThinkTime,
  clampTc,
  formatClock,
  hintThinkTime,
  newClock,
  startClock,
  stopClock,
  tcLabel,
  timeLeft,
} from '../src/games/shared/clock.ts';

test('các mức có sẵn đúng như đặc tả', () => {
  assert.deepEqual(TIME_PRESETS.map(tcLabel), ['3+2', '5+0', '10+0', '10+5', '15+10', '30+0']);
});

test('đồng hồ mới: hai bên cùng thời gian, chưa chạy', () => {
  const c = newClock({ minutes: 5, incrementSec: 3 }, ['w', 'b']);
  assert.equal(c.running, null);
  assert.equal(timeLeft(c, 'w', 1e6), 300_000);
  assert.equal(timeLeft(c, 'b', 1e6), 300_000);
});

test('chỉ bên đang chạy bị trừ giờ, tính theo now − since (không đếm tick)', () => {
  let c = newClock({ minutes: 1, incrementSec: 0 }, ['X', 'O']);
  c = startClock(c, 'O', 1000);
  assert.equal(timeLeft(c, 'O', 4500), 60_000 - 3500);
  assert.equal(timeLeft(c, 'X', 4500), 60_000);
  // Chuyển lượt: chốt giờ bên O, đồng hồ X chạy.
  c = startClock(c, 'X', 5000);
  assert.equal(c.remaining.O, 56_000);
  assert.equal(timeLeft(c, 'X', 7000), 58_000);
});

test('dừng đồng hồ thì giữ nguyên thời gian còn lại', () => {
  let c = startClock(newClock({ minutes: 1, incrementSec: 0 }, ['r', 'b']), 'r', 0);
  c = stopClock(c, 10_000);
  assert.equal(c.running, null);
  assert.equal(timeLeft(c, 'r', 999_999), 50_000);
  assert.equal(stopClock(c, 20_000), c, 'dừng khi đã dừng thì không đổi');
});

test('cộng giờ kiểu Fischer', () => {
  const c = addTime(newClock({ minutes: 3, incrementSec: 2 }, ['w', 'b']), 'w', 2000);
  assert.equal(c.remaining.w, 182_000);
  assert.equal(c.remaining.b, 180_000);
});

test('hiển thị: phút:giây, dưới 10 giây thêm phần mười, âm hiện 0', () => {
  assert.equal(formatClock(180 * 60_000), '180:00');
  assert.equal(formatClock(65_000), '1:05');
  assert.equal(formatClock(10_000), '0:10');
  assert.equal(formatClock(9_999), '0:09.9');
  assert.equal(formatClock(3_250), '0:03.2');
  assert.equal(formatClock(-500), '0:00.0');
});

test('tùy chỉnh được đưa về giới hạn 1–180 phút, 0–60 giây', () => {
  assert.deepEqual(clampTc({ minutes: 0, incrementSec: -3 }), { minutes: 1, incrementSec: 0 });
  assert.deepEqual(clampTc({ minutes: 999, incrementSec: 99 }), { minutes: 180, incrementSec: 60 });
  assert.deepEqual(clampTc({ minutes: NaN, incrementSec: 7.6 }), { minutes: 1, incrementSec: 8 });
});

test('thời gian máy nghĩ: min(còn lại / 30 + 0,8 × cộng thêm, giới hạn độ khó)', () => {
  assert.equal(aiThinkTime(60_000, 0, 1500), 1500);
  assert.equal(aiThinkTime(15_000, 0, 1500), 500);
  assert.equal(aiThinkTime(15_000, 1, 1500), 1300);
  assert.ok(aiThinkTime(0, 0, 1500) > 0, 'luôn có chút thời gian để chọn nước');
});

test('gợi ý: không bấm giờ thì dùng nguyên giới hạn mức Khó', () => {
  assert.equal(hintThinkTime(null, 1500), 1500);
});

test('gợi ý: lấy min(giới hạn, còn lại / 20), tối thiểu 0,1 giây', () => {
  assert.equal(hintThinkTime(600_000, 1500), 1500); // 10 phút: 30 giây > giới hạn
  assert.equal(hintThinkTime(20_000, 1500), 1000); // 20 giây còn lại → 1 giây
  assert.equal(hintThinkTime(1_000, 1500), 100); // gần hết giờ: tối thiểu 0,1 giây
  assert.equal(hintThinkTime(-50, 1500), 100);
});
