// Phần chung của màn hình chơi mọi game: điểm, đổi quân sau mỗi ván, lượt máy, đi lại,
// xin thua, đề nghị hòa, hỏi trước khi thoát ván, đồng hồ bấm giờ (docs/dong-ho.md).
// Mỗi game chỉ mô tả ván của mình qua MatchConfig.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';

import { type ClockState, addTime, aiThinkTime, newClock, startClock, stopClock, timeLeft } from './clock';
import { useBackHandler } from '../../ui/components';
import {
  AI_ACCEPTS_DRAW_BELOW,
  EMPTY_SCORE,
  type ManualResult,
  type MatchSettings,
  type Score,
  addResult,
  undoCountFor,
} from './session';

export interface MatchConfig<Side extends string, R extends { kind: string }> {
  settings: MatchSettings<Side>;
  /** Bên đi trước. Chơi 2 người thì Người 1 cầm bên này ở ván đầu. */
  firstMover: Side;
  other: (s: Side) => Side;
  /** Tên bên, ví dụ "Trắng", "Đỏ", "X". */
  sideName: (s: Side) => string;

  /** Bên tới lượt ở thế hiện tại. */
  turn: Side;
  /** Số nước đã đi trong ván. */
  moveCount: number;
  /** Bên đã đi nước thứ i (đếm từ 0). */
  moverOf: (i: number) => Side;
  /** Kết quả do bàn cờ quyết định (chiếu hết, thắng 5 quân, hòa…), null nếu ván chưa xong. */
  boardResult: R | null;

  /** Lùi `n` nước. */
  undo: (n: number) => void;
  /** Bắt đầu ván mới từ thế ban đầu. */
  reset: () => void;
  /**
   * Cho máy đi một nước (gọi khi tới lượt máy). Có thể chạy bất đồng bộ (AI chạy ở luồng riêng):
   * khi có kết quả, kiểm tra `isCancelled()` trước khi đi; true nghĩa là ván đã bị rời / thay đổi.
   * `timeMs`: thời gian máy được nghĩ khi bật bấm giờ (đã tính theo đồng hồ của máy); không có thì
   * dùng mức mặc định của độ khó.
   */
  aiMove: (isCancelled: () => boolean, timeMs?: number) => void | Promise<void>;
  /** Thời gian nghĩ tối đa của máy ở độ khó đang chọn (ms), để tính `timeMs` khi bấm giờ. */
  aiTimeLimitMs?: number;
  /**
   * Hết giờ: bên thắng (`winner`, đối thủ của bên hết giờ) không thể thắng trên bàn thì xử hòa
   * (docs/dong-ho.md mục 4). Không có thì bên hết giờ luôn thua.
   */
  drawOnTimeout?: (winner: Side) => boolean;
  /** Thời gian chờ trước khi máy đi (ms), để giao diện kịp vẽ "Máy đang nghĩ…". */
  aiDelayMs: number;
  /**
   * Điểm thế cờ theo góc nhìn bên tới lượt, để máy quyết định nhận hòa.
   * Không có thì không đề nghị hòa được khi chơi với máy.
   */
  aiEvaluate?: () => number | Promise<number>;
  /** Số nước tối thiểu trước khi được đề nghị hòa (cờ vua: mỗi bên ít nhất 1 nước). */
  minMovesForDraw: number;

  /** Rời màn hình chơi. */
  onBack: () => void;
}

export interface Match<Side extends string, R extends { kind: string }> {
  vsAI: boolean;
  nameA: string;
  nameB: string;
  /** Quân bên A (Bạn/Người 1) và bên B ở ván hiện tại; đổi sau mỗi ván. */
  sideOfA: Side;
  sideOfB: Side;
  turn: Side;
  /** Kết quả ván: từ bàn cờ, hoặc xin thua / thỏa thuận hòa / hết giờ. */
  result: R | ManualResult<Side> | null;
  thinking: boolean;
  /** Ván đã có nước đi và chưa kết thúc. */
  inProgress: boolean;
  /** Điểm của phiên, tính cả ván đang hiển thị nếu đã kết thúc. */
  score: Score;
  nameOf: (s: Side) => string;
  /** Tên kèm bên khi chơi 2 người ("Người 1 (Trắng)"); chơi với máy chỉ có tên. */
  who: (s: Side) => string;

  undoCount: number;
  doUndo: () => void;
  /** Có nút "Hòa" không (2 người luôn có; với máy chỉ khi game có aiEvaluate). */
  showDraw: boolean;
  canOfferDraw: boolean;
  offerDraw: () => void | Promise<void>;
  confirmResign: () => void;
  nextGame: () => void;
  /** Quay lại (nút ‹ và nút Back của Android): hỏi trước nếu ván đang chơi dở. */
  leave: () => boolean;

  /** Đồng hồ (null khi không bấm giờ). Mặt đồng hồ tự tính thời gian còn lại bằng timeLeft(). */
  clock: ClockState | null;
  paused: boolean;
  canPause: boolean;
  pause: () => void;
  resume: () => void;
}

export function useMatch<Side extends string, R extends { kind: string }>(
  cfg: MatchConfig<Side, R>,
): Match<Side, R> {
  const { settings, other, sideName, turn, moveCount, onBack } = cfg;
  const vsAI = settings.opponent === 'ai';
  const nameA = vsAI ? 'Bạn' : 'Người 1';
  const nameB = vsAI ? 'Máy' : 'Người 2';

  const [sideOfA, setSideOfA] = useState<Side>(vsAI ? settings.firstSide : cfg.firstMover);
  const [committed, setCommitted] = useState<Score>(EMPTY_SCORE);
  const [manualResult, setManualResult] = useState<ManualResult<Side> | null>(null);
  /** Tăng mỗi ván, để lượt máy được kích hoạt lại khi ván mới bắt đầu bằng nước của máy. */
  const [gameNo, setGameNo] = useState(0);

  const tc = settings.clock;
  const makeClock = () => (tc ? newClock(tc, [cfg.firstMover, other(cfg.firstMover)]) : null);
  const [clock, setClock] = useState<ClockState | null>(makeClock);
  const [paused, setPaused] = useState(false);

  // Cấu hình và đồng hồ mới nhất, cho các hàm hẹn giờ / bất đồng bộ.
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const clockRef = useRef(clock);
  clockRef.current = clock;

  const sideOfB = other(sideOfA);
  const result = manualResult ?? cfg.boardResult;
  const aiSide = vsAI ? sideOfB : null;
  const thinking = !result && !paused && turn === aiSide;
  const inProgress = moveCount > 0 && !result;
  const score = addResult(committed, result, sideOfA);
  const nameOf = (s: Side) => (s === sideOfA ? nameA : nameB);
  const who = (s: Side) => (vsAI ? nameOf(s) : `${nameOf(s)} (${sideName(s)})`);

  // ── Đồng hồ ──
  /** Số nước ở lần đồng bộ đồng hồ trước, để biết vừa có nước đi (cộng giờ) hay vừa đi lại. */
  const prevMoveCount = useRef(moveCount);
  const hasResult = result !== null;

  const flag = (loser: Side) => {
    const winner = other(loser);
    const draw = cfgRef.current.drawOnTimeout?.(winner) ?? false;
    setManualResult(draw ? { kind: 'draw', reason: 'timeout' } : { kind: 'timeout', winner });
  };

  // Sau mỗi nước / đi lại / kết thúc / tạm dừng: chốt giờ bên vừa chạy, cộng giờ cho bên vừa đi,
  // rồi cho đồng hồ bên tới lượt chạy. Đồng hồ chỉ bắt đầu sau nước đầu tiên của ván.
  useEffect(() => {
    const c0 = clockRef.current;
    const prev = prevMoveCount.current;
    prevMoveCount.current = moveCount;
    if (!c0 || !tc) return;
    const now = performance.now();
    let c = stopClock(c0, now);
    if (moveCount === prev + 1 && c0.running !== null) {
      const mover = cfgRef.current.moverOf(moveCount - 1);
      if (c.remaining[mover] <= 0) {
        // Đã hết giờ trước khi đi xong nước này.
        setClock(c);
        flag(mover);
        return;
      }
      c = addTime(c, mover, tc.incrementSec * 1000);
    }
    if (moveCount > 0 && !hasResult && !paused) c = startClock(c, turn, now);
    setClock(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moveCount, turn, hasResult, paused, gameNo]);

  // Phát hiện hết giờ. Chỉ kiểm tra, không vẽ lại màn hình (mặt đồng hồ tự vẽ lại).
  useEffect(() => {
    if (!clock || clock.running === null) return;
    const side = clock.running as Side;
    const id = setInterval(() => {
      const c = clockRef.current;
      if (!c || c.running !== side) return;
      const now = performance.now();
      if (timeLeft(c, side, now) <= 0) {
        setClock(stopClock(c, now));
        flag(side);
      }
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock]);

  // App xuống chạy nền: tự tạm dừng (người chơi bấm "Tiếp tục" để chạy lại).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active' && clockRef.current?.running) setPaused(true);
    });
    return () => sub.remove();
  }, []);

  const canPause = !!tc && moveCount > 0 && !result && !paused;
  const pause = () => setPaused(true);
  const resume = () => setPaused(false);

  // Máy đi. Hàm aiMove mới nhất được gọi qua ref, nên game không cần bọc nó trong useCallback.
  useEffect(() => {
    if (!thinking) return;
    let cancelled = false;
    const id = setTimeout(() => {
      const c = clockRef.current;
      const limit = cfgRef.current.aiTimeLimitMs;
      const timeMs =
        tc && c && aiSide && limit !== undefined
          ? aiThinkTime(timeLeft(c, aiSide, performance.now()), tc.incrementSec, limit)
          : undefined;
      Promise.resolve(cfgRef.current.aiMove(() => cancelled, timeMs)).catch((e: Error) =>
        console.warn('[AI] Lỗi khi máy đi:', e?.message, e?.stack),
      );
    }, cfg.aiDelayMs);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [thinking, moveCount, gameNo, cfg.aiDelayMs]);

  // Số nước hiện tại, để bỏ kết quả đánh giá hòa nếu ván đã đổi trong lúc máy đang tính.
  const moveCountRef = useRef(moveCount);
  moveCountRef.current = moveCount;
  const [evaluatingDraw, setEvaluatingDraw] = useState(false);

  const undoCount = paused ? 0 : undoCountFor({
    moveCount,
    moverOf: cfg.moverOf,
    vsAI,
    humanSide: sideOfA,
    thinking,
    manualResult: manualResult !== null,
  });
  const doUndo = () => {
    if (undoCount > 0) cfg.undo(undoCount);
  };

  const nextGame = () => {
    setCommitted(score);
    setSideOfA(sideOfB);
    setManualResult(null);
    setGameNo((n) => n + 1);
    setPaused(false);
    prevMoveCount.current = 0;
    setClock(makeClock());
    cfg.reset();
  };

  const confirmResign = () => {
    const loser = vsAI ? sideOfA : turn;
    Alert.alert('Xin thua?', vsAI ? 'Bạn chịu thua ván này.' : `${who(loser)} chịu thua ván này.`, [
      { text: 'Không', style: 'cancel' },
      { text: 'Xin thua', style: 'destructive', onPress: () => setManualResult({ kind: 'resign', winner: other(loser) }) },
    ]);
  };

  const showDraw = !vsAI || cfg.aiEvaluate !== undefined;
  const canOfferDraw =
    showDraw && !result && !thinking && !paused && !evaluatingDraw && moveCount >= Math.max(1, cfg.minMovesForDraw);
  const offerDraw = async () => {
    if (vsAI) {
      if (!cfg.aiEvaluate) return;
      const at = moveCount;
      setEvaluatingDraw(true);
      let s: number;
      try {
        s = await cfg.aiEvaluate();
      } catch (e) {
        console.warn('[AI] Lỗi khi đánh giá thế cờ:', e);
        return;
      } finally {
        setEvaluatingDraw(false);
      }
      if (moveCountRef.current !== at) return;
      const aiScore = turn === aiSide ? s : -s;
      if (aiScore <= AI_ACCEPTS_DRAW_BELOW) {
        Alert.alert('Máy đồng ý hòa', undefined, [{ text: 'OK' }]);
        setManualResult({ kind: 'draw', reason: 'agreed' });
      } else {
        Alert.alert('Máy từ chối hòa', 'Máy thấy mình đang có lợi thế.', [{ text: 'OK' }]);
      }
      return;
    }
    const offerer = turn;
    Alert.alert('Đề nghị hòa', `${who(offerer)} đề nghị hòa. ${who(other(offerer))} có đồng ý không?`, [
      { text: 'Từ chối', style: 'cancel' },
      { text: 'Đồng ý', onPress: () => setManualResult({ kind: 'draw', reason: 'agreed' }) },
    ]);
  };

  const leave = useCallback(() => {
    if (!inProgress) {
      onBack();
      return true;
    }
    Alert.alert('Thoát ván đang chơi?', 'Ván này sẽ không được lưu.', [
      { text: 'Ở lại', style: 'cancel' },
      { text: 'Thoát', style: 'destructive', onPress: onBack },
    ]);
    return true;
  }, [inProgress, onBack]);
  useBackHandler(leave);

  return {
    vsAI,
    nameA,
    nameB,
    sideOfA,
    sideOfB,
    turn,
    result,
    thinking,
    inProgress,
    score,
    nameOf,
    who,
    undoCount,
    doUndo,
    showDraw,
    canOfferDraw,
    offerDraw,
    confirmResign,
    nextGame,
    leave,
    clock,
    paused,
    canPause,
    pause,
    resume,
  };
}
