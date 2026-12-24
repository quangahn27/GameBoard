import { useCallback, useMemo, useReducer, useRef, useState } from 'react';

import {
  type Difficulty,
  type Side,
  KING,
  positionFromFen,
  START_FEN,
  boardResult,
  chooseMove,
  colorOf,
  evaluateForSideToMove,
  moveFrom,
  moveTo,
  notation,
  otherSide,
  positionFromMoves,
  sideOf,
  thinkTimeLimit,
} from './engine';
import { XiangqiBoard, XiangqiPiece } from './XiangqiBoard';
import type { GameProps } from '../registry';
import { runInBackground } from '../shared/aiWorker';
import { GameFlow, GameSetup } from '../shared/GameSetup';
import { PlayLayout } from '../shared/PlayLayout';
import type { MatchSettings } from '../shared/session';
import { useMatch } from '../shared/useMatch';

/** Hai người chơi thì Người 1 cầm Đỏ ở ván đầu. */
type Settings = MatchSettings<Side>;

const DEFAULT_SETTINGS: Settings = { opponent: 'ai', difficulty: 'medium', firstSide: 'r', clock: null };
const SIDE_NAME: Record<Side, string> = { r: 'Đỏ', b: 'Đen' };

const RULES =
  'Hết nước đi là thua, kể cả khi không bị chiếu. Chiếu mãi bị xử thua; các kiểu lặp nước khác xử hòa. Tự động hòa khi cả hai bên hết Xe, Mã, Pháo, Tốt, hoặc 50 nước mỗi bên không ăn quân. Hai bên đổi màu quân sau mỗi ván.';

// Các hàm chạy ở luồng AI (xem shared/aiWorker.ts). Thế cờ được dựng lại từ danh sách nước đi.
function aiChooseWorklet(moves: number[], difficulty: Difficulty, timeMs: number | undefined) {
  'worklet';
  return chooseMove(positionFromMoves(moves), difficulty, Math.random, timeMs);
}
/** Gợi ý: AI mức Khó, không nhiễu, trong `timeMs` (docs/goi-y.md). */
function aiHintWorklet(moves: number[], timeMs: number) {
  'worklet';
  return chooseMove(positionFromMoves(moves), 'hard', Math.random, timeMs);
}
function aiEvaluateWorklet(moves: number[]) {
  'worklet';
  return evaluateForSideToMove(positionFromMoves(moves));
}

export function XiangqiGame({ onExit }: GameProps) {
  return (
    <GameFlow
      defaults={DEFAULT_SETTINGS}
      onExit={onExit}
      setup={(p) => (
        <GameSetup
          {...p}
          title="Cờ tướng"
          sideOptions={[
            { value: 'r', label: 'Đỏ (đi trước)' },
            { value: 'b', label: 'Đen' },
          ]}
          rules={RULES}
        />
      )}
      play={(settings, onBack) => <XiangqiPlay settings={settings} onBack={onBack} />}
    />
  );
}

function XiangqiPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  // Thế cờ thay đổi tại chỗ; `version` tăng mỗi lần đi để vẽ lại.
  const posRef = useRef(positionFromFen(START_FEN));
  const pos = posRef.current;
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  /** Các nước đã đi và ký hiệu của chúng (để đi lại và hiển thị). */
  const movesRef = useRef<Array<{ move: number; text: string }>>([]);
  const [selected, setSelected] = useState<number | null>(null);

  const moves = movesRef.current;
  const legal = useMemo(() => pos.legalMoves(), [pos, version]);
  const boardRes = useMemo(() => boardResult(pos), [pos, version]);
  const cells = useMemo(() => pos.b.slice(), [pos, version]);

  const doMove = useCallback(
    (mv: number) => {
      const text = notation(pos, mv);
      pos.make(mv);
      movesRef.current.push({ move: mv, text });
      setSelected(null);
      bump();
    },
    [pos],
  );

  const m = useMatch({
    settings,
    firstMover: 'r' as Side,
    other: otherSide,
    sideName: (s) => SIDE_NAME[s],
    turn: sideOf(pos.side),
    moveCount: moves.length,
    // Nước thứ i (đếm từ 0) do Đỏ đi nếu i chẵn.
    moverOf: (i) => (i % 2 === 0 ? 'r' : 'b'),
    boardResult: boardRes,
    undo: (n) => {
      for (let i = 0; i < n; i++) {
        posRef.current.unmake();
        movesRef.current.pop();
      }
      setSelected(null);
      bump();
    },
    reset: () => {
      posRef.current = positionFromFen(START_FEN);
      movesRef.current = [];
      setSelected(null);
      bump();
    },
    aiMove: async (isCancelled, timeMs) => {
      const mv = await runInBackground(aiChooseWorklet, moves.map((x) => x.move), settings.difficulty, timeMs);
      if (mv >= 0 && !isCancelled()) doMove(mv);
    },
    aiDelayMs: 120,
    aiTimeLimitMs: thinkTimeLimit(settings.difficulty),
    // Hết giờ nhưng bên kia không còn quân tấn công (Xe, Mã, Pháo, Tốt): hòa.
    drawOnTimeout: (winner) => !pos.hasAttackers(colorOf(winner)),
    aiEvaluate: () => runInBackground(aiEvaluateWorklet, moves.map((x) => x.move)),
    minMovesForDraw: 2,
    aiHint: async (timeMs) => {
      const mv = await runInBackground(aiHintWorklet, moves.map((x) => x.move), timeMs);
      return mv >= 0 ? { from: moveFrom(mv), to: moveTo(mv) } : null;
    },
    hintTimeLimitMs: thinkTimeLimit('hard'),
    onBack,
  });
  const { result, thinking, turn, canMove } = m;
  // Quân đang chọn chỉ hiện khi người chơi đang được đi (xin thua, hết giờ, hòa thì bỏ chọn).
  const sel = canMove ? selected : null;

  const targets = useMemo(() => {
    const map = new Map<number, boolean>();
    if (sel !== null) {
      for (const mv of legal) if (moveFrom(mv) === sel) map.set(moveTo(mv), pos.b[moveTo(mv)] !== 0);
    }
    return map;
  }, [legal, sel, pos, version]);

  const onSquare = useCallback(
    (i: number) => {
      if (!canMove) return;
      const pc = pos.b[i];
      const mine = pc !== 0 && sideOf(pc & 8) === turn;
      if (sel !== null) {
        const mv = legal.find((x) => moveFrom(x) === sel && moveTo(x) === i);
        if (mv !== undefined) {
          doMove(mv);
          return;
        }
        setSelected(mine && i !== sel ? i : null);
        return;
      }
      if (mine) setSelected(i);
    },
    [canMove, pos, turn, sel, legal, doMove],
  );

  const who = m.who;
  const inCheck = pos.inCheck();
  let status: string;
  if (!result) {
    if (thinking) status = 'Máy đang nghĩ…';
    else status = m.vsAI ? `Lượt của bạn (${SIDE_NAME[turn]})` : `Lượt ${who(turn)}`;
    if (inCheck && !thinking) status += ' · Chiếu tướng!';
  } else if (result.kind === 'checkmate') status = `Chiếu hết! ${who(result.winner)} thắng`;
  else if (result.kind === 'stalemate') status = `${who(otherSide(result.winner))} hết nước đi. ${who(result.winner)} thắng`;
  else if (result.kind === 'perpetual') status = `${who(otherSide(result.winner))} chiếu mãi bị xử thua`;
  else if (result.kind === 'resign') status = `${who(otherSide(result.winner))} xin thua. ${who(result.winner)} thắng`;
  else if (result.kind === 'timeout') status = `${who(otherSide(result.winner))} hết giờ. ${who(result.winner)} thắng`;
  else {
    status = {
      repetition: 'Hòa: lặp nước',
      'no-attackers': 'Hòa: hai bên hết quân tấn công',
      fifty: 'Hòa: 50 nước không ăn quân',
      agreed: 'Hòa (thỏa thuận)',
      timeout: 'Hòa: hết giờ, nhưng đối phương không còn quân tấn công',
    }[result.reason];
  }

  const last = moves.length ? moves[moves.length - 1] : null;
  const lastBy: Side = moves.length % 2 === 1 ? 'r' : 'b';
  const orientation: Side = m.vsAI ? m.sideOfA : 'r';
  const kingSquare = pos.kings[pos.side ? 1 : 0];

  return (
    <PlayLayout
      title="Cờ tướng"
      match={m}
      renderIcon={(s) => <XiangqiPiece code={`${s}K`} size={32} />}
      status={status}
      statusSub={last ? `Nước vừa đi: ${SIDE_NAME[lastBy]} ${last.text}` : ' '}
      // Bàn cao 10 ô, rộng 9 ô.
      boardRatio={10 / 9}
      boardPaddingVertical={6}
      renderBoard={(width) => (
        <XiangqiBoard
          cells={cells}
          orientation={orientation}
          width={width}
          selected={sel}
          targets={targets}
          lastMove={last ? { from: moveFrom(last.move), to: moveTo(last.move) } : null}
          checkSquare={inCheck && (pos.b[kingSquare] & 7) === KING ? kingSquare : null}
          hintMove={m.hint}
          disabled={!canMove}
          onSquare={onSquare}
        />
      )}
    />
  );
}
