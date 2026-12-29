// Cài đặt "Xóa ảnh động" của máy: bật thì app bỏ hoạt ảnh trang trí (lật quân, trượt ô, hiện dần) và vẽ ngay thế cuối.
import { AccessibilityInfo } from 'react-native';

let reduced = false;
AccessibilityInfo.isReduceMotionEnabled()
  .then((on) => {
    reduced = on;
  })
  .catch(() => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => {
  reduced = on;
});

/** Đang bật "Xóa ảnh động". Đọc lúc bắt đầu một hoạt ảnh, nên đổi cài đặt giữa ván vẫn có tác dụng ở nước sau. */
export const reduceMotion = (): boolean => reduced;
