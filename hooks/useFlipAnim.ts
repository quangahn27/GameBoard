// Giá trị hoạt ảnh lật quân dùng chung cho các bàn cờ (cờ lật, cờ gánh, cờ úp).
import { useEffect, useMemo } from 'react';
import { Animated, Easing, type EasingFunction } from 'react-native';

import { reduceMotion } from './useReduceMotion';

/**
 * Mỗi lần `key` đổi, giá trị chạy từ 0 tới `to` trong `durationMs`; `key` null thì đứng ở `to` (trạng
 * thái cuối, vẽ ngay không lật). Máy bật "Xóa ảnh động" thì cũng vẽ ngay trạng thái cuối.
 *
 * Giá trị mới được tạo ngay trong lần vẽ có `key` mới, đã ở 0. Nếu dùng chung một giá trị rồi đặt lại
 * về 0 trong useEffect thì khung hình đầu tiên vẫn mang giá trị cuối của lần lật trước, nên quân vừa
 * lật nháy mặt mới một khung hình rồi mới bắt đầu lật.
 */
export function useFlipAnim(
  key: number | null,
  to: number,
  durationMs: number,
  easing: EasingFunction = Easing.linear,
): Animated.Value {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const anim = useMemo(() => new Animated.Value(key === null || reduceMotion() ? to : 0), [key]);
  useEffect(() => {
    if (key === null || reduceMotion()) return;
    const a = Animated.timing(anim, { toValue: to, duration: durationMs, easing, useNativeDriver: true });
    a.start();
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim]);
  return anim;
}
