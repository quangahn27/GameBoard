// Phần chung của màn hình chơi mọi game: điểm, đổi quân sau mỗi ván, lượt máy, đi lại,
// xin thua, đề nghị hòa, hỏi trước khi thoát ván. Mỗi game chỉ mô tả ván của mình qua MatchConfig.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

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
   */
  aiMove: (isCancelled: () => boolean) => void | Promise<void>;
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
  /** Kết quả ván: từ bàn cờ, hoặc xin thua / thỏa thuận hòa. */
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

  const sideOfB = other(sideOfA);
  const result = manualResult ?? cfg.boardResult;
  const aiSide = vsAI ? sideOfB : null;
  const thinking = !result && turn === aiSide;
  const inProgress = moveCount > 0 && !result;
  const score = addResult(committed, result, sideOfA);
  const nameOf = (s: Side) => (s === sideOfA ? nameA : nameB);
  const who = (s: Side) => (vsAI ? nameOf(s) : `${nameOf(s)} (${sideName(s)})`);

  // Máy đi. Hàm aiMove mới nhất được gọi qua ref, nên game không cần bọc nó trong useCallback.
  const aiMoveRef = useRef(cfg.aiMove);
  aiMoveRef.current = cfg.aiMove;
  useEffect(() => {
    if (!thinking) return;
    let cancelled = false;
    const id = setTimeout(() => {
      Promise.resolve(aiMoveRef.current(() => cancelled)).catch((e: Error) =>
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

  const undoCount = undoCountFor({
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
    showDraw && !result && !thinking && !evaluatingDraw && moveCount >= Math.max(1, cfg.minMovesForDraw);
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
  };
}
