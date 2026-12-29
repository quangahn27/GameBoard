import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

export interface SoloClock {
  /** Thời gian đã chơi (ms) để hiện lên màn hình, cập nhật mỗi giây. */
  shown: number;
  paused: boolean;
  pause: () => void;
  resume: () => void;
  /** Thời gian đã chơi (ms) đúng lúc gọi. */
  read: () => number;
}

/**
 * Đồng hồ đếm lên của game một người (docs/giai-do.md). Chạy khi `active` và không tạm dừng; app xuống nền thì tự
 * tạm dừng. `gameId` đổi (ván mới) thì về 0. `initialMs`: thời gian đã chơi của ván dở, chỉ dùng lúc mở màn hình.
 */
export function useSoloClock(gameId: string, active: boolean, initialMs: number): SoloClock {
  // Thời gian của các quãng đã xong, và lúc bắt đầu quãng đang chạy (null khi đang dừng).
  const done = useRef(initialMs);
  const since = useRef<number | null>(null);
  const [shown, setShown] = useState(initialMs);
  const [paused, setPaused] = useState(false);
  const running = active && !paused;
  const read = useCallback(() => done.current + (since.current === null ? 0 : performance.now() - since.current), []);

  const lastId = useRef(gameId);
  useEffect(() => {
    if (lastId.current === gameId) return;
    lastId.current = gameId;
    done.current = 0;
    setShown(0);
    setPaused(false);
  }, [gameId]);

  useEffect(() => {
    if (!running) return;
    since.current = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const ms = read();
      setShown(ms);
      timer = setTimeout(tick, 1000 - (ms % 1000));
    };
    tick();
    return () => {
      clearTimeout(timer);
      done.current = read();
      since.current = null;
      setShown(done.current);
    };
  }, [running, gameId, read]);

  useEffect(() => {
    if (!active) return;
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') setPaused(true);
    });
    return () => sub.remove();
  }, [active]);

  return { shown, paused: active && paused, pause: useCallback(() => setPaused(true), []), resume: useCallback(() => setPaused(false), []), read };
}
